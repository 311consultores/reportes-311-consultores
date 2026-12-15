import type { Box, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { accountLabel, dateOnly, decimalToCents, KIND_LABEL, monthRange, todayMx } from "@/lib/finance";
import { boxLabel, CASH_LABEL, getBalances, parseSnapshot } from "@/lib/ledger";

/** Mes del filtro: sin parámetro = mes actual; "todos" = sin límite. Devuelve el texto "AAAA-MM" o "". */
export function parseMonthParam(v: string | string[] | undefined): string {
  const s = (Array.isArray(v) ? v[0] : v) ?? undefined;
  if (s === "todos") return "";
  if (s && monthRange(s, "date")) return s;
  return todayMx().slice(0, 7);
}

export type FlowRow = {
  key: string;
  date: Date;
  type: "Ingreso" | "Egreso" | "Traslado" | "Saldo inicial" | "Préstamo" | "Abono";
  concept: string;
  detail: string;
  cents: number;
  voided: boolean;
  href?: string;
};

/** Ingresos (cobros) y egresos (gastos y retiros) del periodo, junto con traslados y saldos iniciales. */
export async function getFlow(mes: string): Promise<{ rows: FlowRow[]; income: number; expenses: number; incomeInvoices: number; incomeReceipts: number; incomeDirect: number }> {
  const range = mes ? monthRange(mes, "date") : null;
  const dateWhere = range ? { occurredOn: range } : {};

  const [paid, payments, directIncomes, expenses, movements, loans, loanPayments] = await Promise.all([
    prisma.invoice.findMany({
      where: { status: "PAGADA", payments: { none: {} }, ...(range ? { collectedOn: range } : {}) }, // cobros completos de antes de los abonos
      include: { client: { select: { companyName: true } } },
    }),
    prisma.invoicePayment.findMany({
      where: { voidedAt: null, invoice: { status: { not: "CANCELADA" } }, ...(range ? { collectedOn: range } : {}) },
      include: { invoice: { include: { client: { select: { companyName: true } } } } },
    }),
    prisma.directIncome.findMany({ where: dateWhere }),
    prisma.expense.findMany({ where: dateWhere }),
    prisma.movement.findMany({ where: dateWhere }),
    prisma.loan.findMany({ where: range ? { loanDate: range } : {}, include: { origins: true } }),
    prisma.loanPayment.findMany({ where: range ? { paidOn: range } : {}, include: { loan: { select: { concept: true } } } }),
  ]);

  const rows: FlowRow[] = [];
  let income = 0;
  let incomeInvoices = 0;
  let incomeReceipts = 0;
  let incomeDirect = 0;
  for (const i of paid) {
    const c = decimalToCents(i.total);
    income += c;
    if (i.kind === "FACTURA") incomeInvoices += c;
    else incomeReceipts += c;
    rows.push({
      key: `i-${i.id}`, date: i.collectedOn ?? i.paidAt ?? i.sentAt, type: "Ingreso", cents: c, voided: false, href: `/facturas/${i.id}`,
      concept: `${KIND_LABEL[i.kind]}${i.number ? ` ${i.number}` : ""} · ${i.client.companyName}`,
      detail: `${accountLabel(i.account)}${i.isSoftware ? " · Software" : ""} · ${i.description}`,
    });
  }
  // Abonos y cobros registrados desde los abonos: cada uno cuenta en su fecha de cobro
  for (const p of payments) {
    const c = decimalToCents(p.amount);
    income += c;
    if (p.invoice.kind === "FACTURA") incomeInvoices += c;
    else incomeReceipts += c;
    rows.push({
      key: `p-${p.id}`, date: p.collectedOn, type: "Ingreso", cents: c, voided: false, href: `/facturas/${p.invoiceId}`,
      concept: `${KIND_LABEL[p.invoice.kind]}${p.invoice.number ? ` ${p.invoice.number}` : ""} · ${p.invoice.client.companyName}`,
      detail: `${accountLabel(p.account)}${p.invoice.isSoftware ? " · Software" : ""} · ${p.invoice.description}`,
    });
  }
  // Ingresos directos a una caja (no pasan por el reparto de un cobro): cuentan como ingreso mientras no estén anulados
  for (const d of directIncomes) {
    const c = decimalToCents(d.amount);
    if (!d.voidedAt) { income += c; incomeDirect += c; }
    rows.push({
      key: `d-${d.id}`, date: d.occurredOn, type: "Ingreso", cents: c, voided: !!d.voidedAt, href: `/finanzas/caja/${d.box}`,
      concept: `Ingreso directo · ${d.concept}`, detail: `Caja ${boxLabel(d.box)} · ${CASH_LABEL[d.cashType]} · ${d.reason}`,
    });
  }
  let out = 0;
  for (const e of expenses) {
    const c = decimalToCents(e.total);
    if (!e.voidedAt) out += c;
    const method = e.cashAmount.toNumber() > 0 && e.bankAmount.toNumber() > 0 ? "Combinado" : e.cashAmount.toNumber() > 0 ? "Efectivo" : "Banco";
    rows.push({
      key: `e-${e.id}`, date: e.occurredOn, type: "Egreso", cents: c, voided: !!e.voidedAt, href: "/finanzas/gastos",
      concept: e.concept, detail: `${e.kind === "NOMINA" ? "Caja Nómina" : "Caja Gastos"} · ${method}`,
    });
  }
  for (const m of movements) {
    const c = decimalToCents(m.amount);
    const from = m.fromBox && m.fromType ? `${boxLabel(m.fromBox)} (${CASH_LABEL[m.fromType].toLowerCase()})` : "";
    const to = m.toBox && m.toType ? `${boxLabel(m.toBox)} (${CASH_LABEL[m.toType].toLowerCase()})` : "";
    if (m.kind === "RETIRO" && !m.voidedAt) out += c;
    rows.push({
      key: `m-${m.id}`, date: m.occurredOn, type: m.kind === "RETIRO" ? "Egreso" : m.kind === "TRASLADO" ? "Traslado" : "Saldo inicial", cents: c,
      voided: !!m.voidedAt, href: "/finanzas/movimientos", concept: m.concept,
      detail: m.kind === "RETIRO" ? `Retiro de ${from}` : m.kind === "TRASLADO" ? `${from} → ${to}` : `Entrada a ${to}`,
    });
  }
  // Préstamos y abonos: no son ingresos ni egresos de la empresa (el dinero cambia de lugar entre cajas), por eso no suman a los totales
  for (const l of loans) {
    rows.push({
      key: `l-${l.id}`, date: l.loanDate, type: "Préstamo", cents: decimalToCents(l.total), voided: !!l.voidedAt, href: "/finanzas/prestamos",
      concept: l.concept, detail: `Salió de ${l.origins.map((o) => `${boxLabel(o.box)} (${CASH_LABEL[o.cashType].toLowerCase()})`).join(", ")} · Recibió ${l.recipient}`,
    });
  }
  for (const p of loanPayments) {
    rows.push({
      key: `a-${p.id}`, date: p.paidOn, type: "Abono", cents: decimalToCents(p.amount), voided: !!p.voidedAt, href: "/finanzas/prestamos",
      concept: `Abono: ${p.loan.concept}`, detail: `Regresó a ${boxLabel(p.box)} (${CASH_LABEL[p.cashType].toLowerCase()})${p.note ? ` · ${p.note}` : ""}`,
    });
  }
  rows.sort((a, b) => b.date.getTime() - a.date.getTime());
  return { rows, income, expenses: out, incomeInvoices, incomeReceipts, incomeDirect };
}

/** Acumulado de facturas y recibos por estatus (todo el historial). */
export async function getReceivables() {
  const today = dateOnly(todayMx());
  const sumPaid = async (kind: "FACTURA" | "RECIBO") => decimalToCents((await prisma.invoice.aggregate({ where: { kind, status: "PAGADA" }, _sum: { total: true } }))._sum.total ?? 0);
  const open = await prisma.invoice.findMany({ where: { status: "ENVIADA" }, select: { kind: true, total: true, dueDate: true, payments: { where: { voidedAt: null }, select: { amount: true } } } });
  const row = async (kind: "FACTURA" | "RECIBO") => {
    let pending = 0, overdue = 0, abonos = 0;
    for (const o of open) {
      if (o.kind !== kind) continue;
      const ab = o.payments.reduce((a, p) => a + decimalToCents(p.amount), 0);
      abonos += ab;
      const saldo = decimalToCents(o.total) - ab;
      if (o.dueDate.getTime() >= today.getTime()) pending += saldo; else overdue += saldo;
    }
    return { paid: (await sumPaid(kind)) + abonos, pending, overdue };
  };
  return { FACTURA: await row("FACTURA"), RECIBO: await row("RECIBO") };
}

export type DevRow = { id: string; date: Date; label: string; client: string; net: number; dev: number };

/**
 * Pagos a desarrollo (DEV) del periodo: el DEV que se separó de cada cobro de proyectos de desarrollo, tomado del reparto guardado
 * en el cobro. Los pagos que se deshicieron no cuentan porque pierden su reparto.
 */
export async function getDevPayments(mes: string): Promise<{ rows: DevRow[]; total: number }> {
  const range = mes ? monthRange(mes, "date") : null;
  const paid = await prisma.invoice.findMany({
    where: { status: "PAGADA", isSoftware: true, distribution: { not: null }, ...(range ? { collectedOn: range } : {}) },
    include: { client: { select: { companyName: true } } },
  });
  const rows: DevRow[] = [];
  for (const i of paid) {
    const dev = parseSnapshot(i.distribution)?.lines.find((l) => l.box === "DEV")?.cents ?? 0;
    if (dev <= 0) continue;
    rows.push({
      id: i.id, date: i.collectedOn ?? i.paidAt ?? i.sentAt, label: `${KIND_LABEL[i.kind]}${i.number ? ` ${i.number}` : ""}`,
      client: i.client.companyName, net: decimalToCents(i.subtotal), dev,
    });
  }
  rows.sort((a, b) => b.date.getTime() - a.date.getTime());
  return { rows, total: rows.reduce((s, r) => s + r.dev, 0) };
}

/** Saldos por caja y lo ganado acumulado (reparto menos reversas) por caja. */
export async function getBoxes() {
  const balances = await getBalances();
  const earnedRows = await prisma.ledgerEntry.groupBy({
    by: ["box"],
    where: { kind: { in: ["DISTRIBUCION", "REVERSA"] } },
    _sum: { amount: true },
  });
  const earned = new Map<Box, number>(earnedRows.map((r) => [r.box, decimalToCents(r._sum.amount ?? 0)]));
  return { balances, earned };
}
