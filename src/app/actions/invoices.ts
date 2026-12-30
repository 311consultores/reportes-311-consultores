"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { InvoiceKind, PaymentAccount } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import {
  accountsFor, centsToDecimal, dateOnly, decimalToCents, formatCents, isValidIsoDate, parseMoney, todayMx, vatOf,
} from "@/lib/finance";
import { cleanBankAccounts, saveBankAccounts } from "@/lib/invoices";
import {
  computeDistribution, firstNegative, getBalances, getSplitConfig, writeEntries, type DistributionSnapshot,
} from "@/lib/ledger";

type State = { error?: string; ok?: boolean; id?: string } | undefined;

const log = (invoiceId: string, userId: string, action: string, details?: unknown) =>
  prisma.invoiceLog.create({ data: { invoiceId, userId, action, details: details ? JSON.stringify(details) : null } });

const common = {
  description: z.string().trim().min(3, "Escribe la descripción").max(500, "La descripción es demasiado larga"),
  subtotal: z.string(),
  dueDate: z.string().refine(isValidIsoDate, "Indica la fecha límite de pago"),
  number: z.string().trim().max(60, "El número es demasiado largo").optional(),
};

/** Registra una factura o un recibo simple que ya se envió al cliente. */
export async function createInvoice(_p: State, fd: FormData): Promise<State> {
  const user = await requireUser(["ADMIN", "EDITOR"]);
  const parsed = z
    .object({ kind: z.enum(["FACTURA", "RECIBO"]), clientId: z.string().uuid("Selecciona un cliente"), ...common })
    .safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  const subtotal = parseMoney(d.subtotal);
  if (subtotal === null) return { error: "El subtotal debe ser un monto mayor a cero (por ejemplo 12500.50)" };

  const client = await prisma.client.findUnique({ where: { id: d.clientId }, select: { id: true, rfc: true, companyName: true } });
  if (!client) return { error: "El cliente no existe" };
  if (d.kind === "FACTURA" && !client.rfc) {
    return { error: `«${client.companyName}» no tiene RFC capturado. Captúralo en Clientes y proyectos › Datos fiscales y de contacto y vuelve a registrar la factura.` };
  }

  const vat = d.kind === "FACTURA" ? vatOf(subtotal) : 0;
  const invoice = await prisma.invoice.create({
    data: {
      kind: d.kind,
      number: d.number || null,
      clientId: client.id,
      rfc: d.kind === "FACTURA" ? client.rfc : null,
      description: d.description.toUpperCase(),
      subtotal: centsToDecimal(subtotal),
      vat: centsToDecimal(vat),
      total: centsToDecimal(subtotal + vat),
      isSoftware: fd.get("isSoftware") === "on",
      dueDate: dateOnly(d.dueDate),
      createdById: user.id,
    },
  });
  await log(invoice.id, user.id, "CREATED", { kind: d.kind, total: subtotal + vat });
  revalidatePath("/facturas");
  return { ok: true, id: invoice.id };
}

/** Quita un archivo de una factura o recibo: el cliente ya no lo descarga. Queda marcado y registrado en el historial. */
export async function removeInvoiceFile(fileId: string): Promise<{ error?: string }> {
  const user = await requireUser(["ADMIN", "EDITOR"]);
  const f = /^[0-9a-f-]{36}$/i.test(fileId) ? await prisma.invoiceFile.findFirst({ where: { id: fileId, removedAt: null } }) : null;
  if (!f) return { error: "El archivo no existe o ya se quitó" };
  await prisma.invoiceFile.update({ where: { id: f.id }, data: { removedAt: new Date(), removedById: user.id } });
  await log(f.invoiceId, user.id, "FILE_REMOVED", { slot: f.slot, name: f.name });
  revalidatePath("/facturas");
  revalidatePath(`/facturas/${f.invoiceId}`);
  return {};
}

/** Corrige una factura mientras siga Enviada. Queda registrado qué cambió. */
export async function updateInvoice(_p: State, fd: FormData): Promise<State> {
  const user = await requireUser(["ADMIN", "EDITOR"]);
  const parsed = z.object({ id: z.string().uuid(), ...common }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const subtotal = parseMoney(d.subtotal);
  if (subtotal === null) return { error: "El subtotal debe ser un monto mayor a cero (por ejemplo 12500.50)" };

  const inv = await prisma.invoice.findUnique({ where: { id: d.id } });
  if (!inv) return { error: "No se encontró el documento" };
  if (inv.status !== "ENVIADA") return { error: "Solo se puede corregir mientras esté Enviada. Si ya se pagó, pide al Administrador que revierta el pago." };

  if ((await prisma.invoicePayment.count({ where: { invoiceId: inv.id, voidedAt: null } })) > 0 && subtotal !== decimalToCents(inv.subtotal)) {
    return { error: "Este documento ya tiene abonos: no se puede cambiar el monto. Anula primero los abonos." };
  }
  const vat = inv.kind === "FACTURA" ? vatOf(subtotal) : 0;
  const next = {
    description: d.description.toUpperCase(),
    number: d.number || null,
    subtotal: centsToDecimal(subtotal),
    vat: centsToDecimal(vat),
    total: centsToDecimal(subtotal + vat),
    isSoftware: fd.get("isSoftware") === "on",
    dueDate: dateOnly(d.dueDate),
  };
  const before = {
    description: inv.description,
    number: inv.number,
    subtotal: centsToDecimal(decimalToCents(inv.subtotal)),
    isSoftware: inv.isSoftware,
    dueDate: inv.dueDate.toISOString().slice(0, 10),
  };
  await prisma.invoice.update({ where: { id: inv.id }, data: next });
  await log(inv.id, user.id, "EDITED", {
    before,
    after: { ...before, description: next.description, number: next.number, subtotal: next.subtotal, isSoftware: next.isSoftware, dueDate: d.dueDate },
  });
  revalidatePath("/facturas");
  revalidatePath(`/facturas/${inv.id}`);
  return { ok: true };
}

/**
 * Registra un cobro o un abono (solo Administrador): monto, cuenta receptora y fecha en que entró el dinero.
 * El monto puede ser una parte del saldo; cuando los abonos suman el total, el documento pasa solo a Pagada.
 * Cada abono cuenta como ingreso en su fecha de cobro y se reparte en las cajas en proporción a su monto.
 */
export async function addInvoicePayment(id: string, amountText: string, account: string, collectedOn: string): Promise<{ error?: string; closed?: boolean }> {
  const user = await requireUser(["ADMIN"]);
  const inv = await prisma.invoice.findUnique({ where: { id }, include: { payments: { where: { voidedAt: null }, select: { amount: true } } } });
  if (!inv) return { error: "No se encontró el documento" };
  if (inv.status === "CANCELADA") return { error: "Este documento está cancelado. Reactívalo primero" };
  if (inv.status !== "ENVIADA") return { error: "Este documento ya está pagado" };

  const total = decimalToCents(inv.total);
  const paid = inv.payments.reduce((s, p) => s + decimalToCents(p.amount), 0);
  const balance = total - paid;
  const cents = parseMoney(amountText);
  if (cents === null) return { error: "El monto debe ser mayor a cero (por ejemplo 2500.50)" };
  if (cents > balance) return { error: `El abono no puede ser mayor al saldo pendiente (${formatCents(balance)})` };

  const allowed = accountsFor(inv.kind as InvoiceKind).find((a) => a.value === account);
  if (!allowed) return { error: "Esa cuenta no puede recibir este tipo de documento" };
  if (!isValidIsoDate(collectedOn)) return { error: "Indica la fecha en que entró el dinero" };
  if (collectedOn > todayMx()) return { error: "La fecha de cobro no puede ser futura" };

  const cfg = await getSplitConfig();
  let full;
  try {
    full = computeDistribution({ subtotal: decimalToCents(inv.subtotal), vat: decimalToCents(inv.vat), isSoftware: inv.isSoftware }, cfg);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No se pudo calcular el reparto" };
  }
  const closes = cents === balance;
  const collected = dateOnly(collectedOn);

  try {
    await prisma.$transaction(async (tx) => {
      // Reparto de este abono: la parte proporcional de cada caja; el último abono toma lo que falte para completar el reparto total
      let lines: { box: (typeof full)[number]["box"]; cents: number }[];
      if (closes) {
        const done = await tx.ledgerEntry.groupBy({ by: ["box"], where: { invoiceId: id }, _sum: { amount: true } });
        const net = new Map(done.map((d) => [d.box, decimalToCents(d._sum.amount ?? 0)]));
        lines = full.map((l) => ({ box: l.box, cents: l.cents - (net.get(l.box) ?? 0) }));
      } else {
        lines = full.map((l) => ({ box: l.box, cents: Math.floor((l.cents * cents) / total) }));
        const diff = cents - lines.reduce((s, l) => s + l.cents, 0);
        const biggest = lines.reduce((m, l, i) => (l.cents > lines[m].cents ? i : m), 0);
        lines[biggest].cents += diff; // el sobrante de redondeo se queda en la caja más grande
      }
      const fresh = await tx.invoice.findUnique({ where: { id }, select: { status: true } });
      if (fresh?.status !== "ENVIADA") throw new Error("Este documento ya cambió. Actualiza la página e inténtalo de nuevo");
      const pay = await tx.invoicePayment.create({ data: { invoiceId: id, amount: centsToDecimal(cents), account: allowed.value as PaymentAccount, collectedOn: collected, createdById: user.id } });
      await writeEntries(tx, lines.filter((l) => l.cents !== 0).map((l) => ({ box: l.box, cashType: allowed.type, cents: l.cents, kind: "DISTRIBUCION" as const, occurredOn: collected, createdById: user.id, invoiceId: id, paymentId: pay.id })));
      if (closes) {
        const snapshot: DistributionSnapshot = { cfg, cashType: allowed.type, total, lines: full };
        await tx.invoice.update({ where: { id }, data: { status: "PAGADA", paidAt: new Date(), collectedOn: collected, account: allowed.value as PaymentAccount, paidById: user.id, distribution: JSON.stringify(snapshot) } });
      }
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No se pudo registrar el cobro" };
  }
  await log(id, user.id, closes ? "PAID" : "PAYMENT_ADDED", { amount: centsToDecimal(cents), account: allowed.value, collectedOn, ...(closes && paid > 0 ? { completedWithPayments: true } : {}) });
  refreshInvoice(id);
  return { closed: closes };
}

/** El Administrador anula un abono (con motivo): su ingreso se cancela en las cajas. Si el documento estaba pagado, vuelve a Enviada. */
export async function voidInvoicePayment(paymentId: string, reason: string): Promise<{ error?: string }> {
  const user = await requireUser(["ADMIN"]);
  if (reason.trim().length < 3) return { error: "Escribe el motivo (mínimo 3 caracteres); queda registrado en el historial." };
  const pay = await prisma.invoicePayment.findUnique({ where: { id: paymentId }, include: { invoice: true } });
  if (!pay || pay.voidedAt) return { error: "El abono no existe o ya está anulado" };
  if (pay.invoice.status === "CANCELADA") return { error: "El documento está cancelado" };
  try {
    await prisma.$transaction(async (tx) => {
      const out = await tx.ledgerEntry.groupBy({ by: ["box", "cashType"], where: { paymentId }, _sum: { amount: true } });
      const back = out.map((o) => ({ box: o.box, cashType: o.cashType, cents: -decimalToCents(o._sum.amount ?? 0) })).filter((o) => o.cents !== 0);
      const blocked = firstNegative(await getBalances(tx), back);
      if (blocked) throw new Error(`No se puede anular: la caja ${blocked} ya no tiene saldo suficiente para devolver ese reparto (se gastó o se movió). Ajusta primero ese movimiento.`);
      await writeEntries(tx, back.map((b) => ({ ...b, kind: "REVERSA" as const, occurredOn: dateOnly(todayMx()), createdById: user.id, invoiceId: pay.invoiceId, paymentId, note: "Abono anulado" })));
      await tx.invoicePayment.update({ where: { id: paymentId }, data: { voidedAt: new Date(), voidedById: user.id, voidReason: reason.trim() } });
      if (pay.invoice.status === "PAGADA") await tx.invoice.update({ where: { id: pay.invoiceId }, data: { status: "ENVIADA", ...CLEARED } });
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No se pudo anular el abono" };
  }
  await log(pay.invoiceId, user.id, "PAYMENT_VOIDED", { amount: pay.amount.toString(), reason: reason.trim(), account: pay.account });
  refreshInvoice(pay.invoiceId);
  return {};
}

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

/** Devuelve a las cajas lo que este documento tiene vigente (reparto menos reversas anteriores). Falla si una caja ya no alcanza. */
async function reversePayment(tx: Tx, id: string, userId: string, note: string) {
  const outstanding = await tx.ledgerEntry.groupBy({ by: ["box", "cashType"], where: { invoiceId: id }, _sum: { amount: true } });
  const back = outstanding
    .map((o) => ({ box: o.box, cashType: o.cashType, cents: -decimalToCents(o._sum.amount ?? 0) }))
    .filter((o) => o.cents !== 0);
  const blocked = firstNegative(await getBalances(tx), back);
  if (blocked) throw new Error(`No se puede revertir: la caja ${blocked} ya no tiene saldo suficiente para devolver ese reparto (se gastó o se movió). Ajusta primero ese movimiento.`);
  await writeEntries(tx, back.map((b) => ({ ...b, kind: "REVERSA" as const, occurredOn: dateOnly(todayMx()), createdById: userId, invoiceId: id, note })));
}

const CLEARED = { paidAt: null, collectedOn: null, account: null, paidById: null, distribution: null } as const;

/** Solo el Administrador puede deshacer un pago, y debe explicar por qué. */
export async function revertInvoicePaid(id: string, reason: string): Promise<{ error?: string }> {
  const user = await requireUser(["ADMIN"]);
  if (reason.trim().length < 3) return { error: "Escribe el motivo (mínimo 3 caracteres); queda registrado en el historial." };
  const inv = await prisma.invoice.findUnique({ where: { id } });
  if (!inv || inv.status !== "PAGADA") return { error: "El documento no está pagado" };

  try {
    await prisma.$transaction(async (tx) => {
      await reversePayment(tx, id, user.id, "Pago revertido");
      await tx.invoicePayment.updateMany({ where: { invoiceId: id, voidedAt: null }, data: { voidedAt: new Date(), voidedById: user.id, voidReason: "Pago revertido" } });
      await tx.invoice.update({ where: { id }, data: { status: "ENVIADA", ...CLEARED } });
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No se pudo revertir" };
  }
  await log(id, user.id, "REVERTED", { reason: reason.trim(), was: { account: inv.account, collectedOn: inv.collectedOn?.toISOString().slice(0, 10) } });
  refreshInvoice(id);
  return {};
}

function refreshInvoice(id: string) {
  revalidatePath("/facturas");
  revalidatePath(`/facturas/${id}`);
  revalidatePath("/finanzas");
}

/**
 * Cancela una factura o recibo. Enviada → Cancelada la pueden hacer Administrador y Editor.
 * Pagada → Cancelada solo el Administrador: el ingreso que se había repartido se devuelve en todas las cajas.
 */
export async function cancelInvoice(id: string): Promise<{ error?: string }> {
  const user = await requireUser(["ADMIN", "EDITOR"]);
  const inv = await prisma.invoice.findUnique({ where: { id } });
  if (!inv) return { error: "No se encontró el documento" };
  if (inv.status === "CANCELADA") return { error: "Este documento ya está cancelado" };
  if (inv.status === "PAGADA" && user.role !== "ADMIN") return { error: "Un documento pagado solo lo puede cancelar el Administrador" };

  const wasPaid = inv.status === "PAGADA";
  try {
    await prisma.$transaction(async (tx) => {
      // Pagada, o con abonos: el ingreso repartido se cancela en todas las cajas
      const hasPayments = (await tx.invoicePayment.count({ where: { invoiceId: id, voidedAt: null } })) > 0;
      if (wasPaid || hasPayments) await reversePayment(tx, id, user.id, "Documento cancelado: ingreso cancelado");
      await tx.invoicePayment.updateMany({ where: { invoiceId: id, voidedAt: null }, data: { voidedAt: new Date(), voidedById: user.id, voidReason: "Documento cancelado" } });
      const upd = await tx.invoice.updateMany({ where: { id, status: inv.status }, data: { status: "CANCELADA", ...CLEARED } });
      if (upd.count === 0) throw new Error("El documento cambió mientras tanto. Actualiza la página e inténtalo de nuevo");
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No se pudo cancelar" };
  }
  await log(id, user.id, "CANCELED", { was: inv.status, ...(wasPaid ? { account: inv.account, collectedOn: inv.collectedOn?.toISOString().slice(0, 10) } : {}) });
  refreshInvoice(id);
  return {};
}

/** Solo el Administrador reactiva un documento cancelado (vuelve a Enviada), con motivo. */
export async function reactivateInvoice(id: string, reason: string): Promise<{ error?: string }> {
  const user = await requireUser(["ADMIN"]);
  if (reason.trim().length < 3) return { error: "Escribe el motivo (mínimo 3 caracteres); queda registrado en el historial." };
  const upd = await prisma.invoice.updateMany({ where: { id, status: "CANCELADA" }, data: { status: "ENVIADA" } });
  if (upd.count === 0) return { error: "El documento no está cancelado" };
  await log(id, user.id, "REACTIVATED", { reason: reason.trim() });
  refreshInvoice(id);
  return {};
}

/** Datos bancarios para recibir pagos (solo Administrador). */
export async function saveBankData(raw: string): Promise<{ error?: string; ok?: boolean }> {
  await requireUser(["ADMIN"]);
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { error: "No se pudieron leer los datos" };
  }
  const accounts = cleanBankAccounts(parsed);
  await saveBankAccounts(accounts);
  revalidatePath("/facturas/datos-bancarios");
  return { ok: true };
}
