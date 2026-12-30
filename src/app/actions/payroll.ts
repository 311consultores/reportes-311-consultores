"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { centsToDecimal, dateOnly, decimalToCents, formatCents, parseMoney, todayMx } from "@/lib/finance";
import { balanceOf, boxLabel, CASH_LABEL, getBalances, writeEntries } from "@/lib/ledger";
import { currentPayConfig, parseBreakdown, payableTotal, pendingRows, rowTotal, type Bonus, type BreakdownRow, type PendingPayment } from "@/lib/payroll";

type Res = { error?: string; ok?: boolean };

const refresh = () => {
  revalidatePath("/finanzas/nomina");
  revalidatePath("/finanzas");
  revalidatePath("/finanzas/gastos");
};

const parsePendingLog = (raw: string | null): PendingPayment[] => {
  try {
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.filter((p) => p && typeof p.expenseId === "string") : [];
  } catch {
    return [];
  }
};

/** Valida que la caja NÓMINA tenga saldo en efectivo y banco para el pago. */
async function checkNominaBalance(tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0], cash: number, bank: number) {
  const balances = await getBalances(tx);
  for (const [type, cents] of [["EFECTIVO", cash], ["BANCO", bank]] as const) {
    if (cents > 0 && balanceOf(balances, "NOMINA", type) < cents) {
      throw new Error(`La caja ${boxLabel("NOMINA")} solo tiene ${formatCents(balanceOf(balances, "NOMINA", type))} en ${CASH_LABEL[type].toLowerCase()} y se necesitan ${formatCents(cents)}.`);
    }
  }
}

/**
 * Registra el pago de la nómina de una semana: sale de la caja NÓMINA (efectivo y/o banco) como una sola salida.
 * Se paga a las personas que sí cobran esa semana (sueldo + bonos); las deshabilitadas quedan como pagos pendientes.
 * Queda congelado el desglose.
 */
export async function payPayrollWeek(id: string, input: { cash: string; bank: string }): Promise<Res> {
  const admin = await requireUser(["ADMIN"]);
  const cash = input.cash.trim() ? parseMoney(input.cash) : 0;
  const bank = input.bank.trim() ? parseMoney(input.bank) : 0;
  if (cash === null || bank === null) return { error: "Los montos deben ser mayores a cero (por ejemplo 4500.00)" };
  try {
    await prisma.$transaction(async (tx) => {
      const w = await tx.payrollWeek.findUnique({ where: { id } });
      if (!w || w.status !== "PROGRAMADA") throw new Error("Esta semana ya está pagada");
      const total = decimalToCents(w.baseTotal) + decimalToCents(w.adjustment); // el ajuste solo existe en semanas editadas antes de quitar esa opción
      if (total <= 0) throw new Error("No hay nada que pagar esta semana (revisa los sueldos y a quién se deshabilitó)");
      if (cash + bank !== total) throw new Error(`Efectivo (${formatCents(cash)}) + banco (${formatCents(bank)}) debe sumar ${formatCents(total)}`);
      await checkNominaBalance(tx, cash, bank);
      const on = dateOnly(todayMx());
      const concept = `Nómina semana ${w.week} de ${w.year}`;
      const e = await tx.expense.create({
        data: { concept, kind: "NOMINA", cashAmount: centsToDecimal(cash), bankAmount: centsToDecimal(bank), total: centsToDecimal(total), occurredOn: on, createdById: admin.id },
      });
      await writeEntries(tx, [
        ...(cash > 0 ? [{ box: "NOMINA" as const, cashType: "EFECTIVO" as const, cents: -cash, kind: "GASTO" as const, occurredOn: on, createdById: admin.id, expenseId: e.id, note: concept }] : []),
        ...(bank > 0 ? [{ box: "NOMINA" as const, cashType: "BANCO" as const, cents: -bank, kind: "GASTO" as const, occurredOn: on, createdById: admin.id, expenseId: e.id, note: concept }] : []),
      ]);
      await tx.payrollWeek.update({
        where: { id },
        data: { status: "PAGADA", paidTotal: centsToDecimal(total), expenseId: e.id, paidAt: new Date(), paidById: admin.id },
      });
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No se pudo registrar el pago" };
  }
  refresh();
  return { ok: true };
}

/**
 * Paga después a quienes no cobraron esa semana (pagos pendientes de una semana ya PAGADA): sale de la caja NÓMINA como un gasto aparte.
 * `userIds` vacío = todos los pendientes de la semana.
 */
export async function payPendingPayroll(id: string, input: { userIds?: string[]; cash: string; bank: string }): Promise<Res> {
  const admin = await requireUser(["ADMIN"]);
  const cash = input.cash.trim() ? parseMoney(input.cash) : 0;
  const bank = input.bank.trim() ? parseMoney(input.bank) : 0;
  if (cash === null || bank === null) return { error: "Los montos deben ser mayores a cero (por ejemplo 2300.00)" };
  try {
    await prisma.$transaction(async (tx) => {
      const w = await tx.payrollWeek.findUnique({ where: { id } });
      if (!w || w.status !== "PAGADA") throw new Error("Solo se pagan pendientes de una semana ya pagada");
      const rows = parseBreakdown(w.breakdown);
      const wanted = input.userIds && input.userIds.length ? new Set(input.userIds) : null;
      const chosen = pendingRows(rows).filter((r) => !wanted || wanted.has(r.userId));
      if (chosen.length === 0) throw new Error("No hay pagos pendientes por pagar");
      const total = chosen.reduce((s, r) => s + rowTotal(r), 0);
      if (cash + bank !== total) throw new Error(`Efectivo (${formatCents(cash)}) + banco (${formatCents(bank)}) debe sumar ${formatCents(total)}`);
      await checkNominaBalance(tx, cash, bank);
      const on = dateOnly(todayMx());
      const concept = `Nómina semana ${w.week} de ${w.year} · pendientes: ${chosen.map((r) => r.name).join(", ")}`.slice(0, 200);
      const e = await tx.expense.create({
        data: { concept, kind: "NOMINA", cashAmount: centsToDecimal(cash), bankAmount: centsToDecimal(bank), total: centsToDecimal(total), occurredOn: on, createdById: admin.id },
      });
      await writeEntries(tx, [
        ...(cash > 0 ? [{ box: "NOMINA" as const, cashType: "EFECTIVO" as const, cents: -cash, kind: "GASTO" as const, occurredOn: on, createdById: admin.id, expenseId: e.id, note: concept }] : []),
        ...(bank > 0 ? [{ box: "NOMINA" as const, cashType: "BANCO" as const, cents: -bank, kind: "GASTO" as const, occurredOn: on, createdById: admin.id, expenseId: e.id, note: concept }] : []),
      ]);
      const at = new Date().toISOString();
      const ids = new Set(chosen.map((r) => r.userId));
      const next = rows.map((r) => (ids.has(r.userId) ? { ...r, paidLaterAt: at } : r));
      const log: PendingPayment[] = [...parsePendingLog(w.pendingLog), { at, expenseId: e.id, userIds: [...ids], cents: total }];
      await tx.payrollWeek.update({ where: { id }, data: { breakdown: JSON.stringify(next), pendingLog: JSON.stringify(log) } });
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No se pudo registrar el pago" };
  }
  refresh();
  return { ok: true };
}

/** Anula un pago de nómina (con motivo): el dinero regresa a la caja Nómina (también el de los pendientes ya pagados) y la semana regresa a PROGRAMADA. */
export async function voidPayrollWeek(id: string, reason: string): Promise<Res> {
  const admin = await requireUser(["ADMIN"]);
  const why = reason.trim();
  if (why.length < 3) return { error: "Escribe el motivo (mínimo 3 caracteres); queda registrado en el historial." };
  try {
    await prisma.$transaction(async (tx) => {
      const w = await tx.payrollWeek.findUnique({ where: { id } });
      if (!w || w.status !== "PAGADA" || !w.expenseId) throw new Error("Esta semana no está pagada");
      const expenseIds = [w.expenseId, ...parsePendingLog(w.pendingLog).map((p) => p.expenseId)];
      const today = dateOnly(todayMx());
      for (const eid of expenseIds) {
        const e = await tx.expense.findUnique({ where: { id: eid } });
        if (!e || e.voidedAt) continue;
        const cash = decimalToCents(e.cashAmount);
        const bank = decimalToCents(e.bankAmount);
        await writeEntries(tx, [
          ...(cash > 0 ? [{ box: "NOMINA" as const, cashType: "EFECTIVO" as const, cents: cash, kind: "ANULA_GASTO" as const, occurredOn: today, createdById: admin.id, expenseId: e.id, note: `Anulado: ${e.concept}` }] : []),
          ...(bank > 0 ? [{ box: "NOMINA" as const, cashType: "BANCO" as const, cents: bank, kind: "ANULA_GASTO" as const, occurredOn: today, createdById: admin.id, expenseId: e.id, note: `Anulado: ${e.concept}` }] : []),
        ]);
        await tx.expense.update({ where: { id: e.id }, data: { voidedAt: new Date(), voidReason: why.slice(0, 300), voidedById: admin.id } });
      }
      const rows = parseBreakdown(w.breakdown).map(({ paidLaterAt, ...r }) => { void paidLaterAt; return r; });
      await tx.payrollWeek.update({
        where: { id },
        data: { status: "PROGRAMADA", paidTotal: null, adjustment: 0, adjustmentNote: null, expenseId: null, paidAt: null, paidById: null, voidReason: why.slice(0, 300), reminderSentAt: null, breakdown: JSON.stringify(rows), pendingLog: null },
      });
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No se pudo anular" };
  }
  refresh();
  return { ok: true };
}

/** Guarda los sueldos semanales de la configuración de nómina (uno por persona; vacío = no cobra nómina). */
export async function savePayConfig(rows: { userId: string; amount: string }[]): Promise<Res> {
  await requireUser(["ADMIN"]);
  const parsed: { userId: string; cents: number | null }[] = [];
  for (const r of rows) {
    if (!/^[0-9a-f-]{36}$/i.test(r.userId)) continue;
    const t = r.amount.trim();
    if (!t) { parsed.push({ userId: r.userId, cents: null }); continue; }
    const c = parseMoney(t);
    if (c === null) return { error: `Monto no válido: «${t}»` };
    parsed.push({ userId: r.userId, cents: c });
  }
  await prisma.$transaction(parsed.map((p) => prisma.user.update({ where: { id: p.userId }, data: { weeklyPay: p.cents === null ? null : centsToDecimal(p.cents) } })));
  refresh();
  revalidatePath("/usuarios");
  return { ok: true };
}

/**
 * Edita una semana de nómina que aún no está pagada. Solo se edita a las personas que ya están en esa semana:
 * su sueldo de esa semana, los bonos (cada uno con monto y concepto) y si no cobran esa semana (queda como pago pendiente).
 * La semana queda «Editada» y deja de reescribirse con los sueldos vigentes.
 */
export async function updatePayrollWeek(id: string, input: { rows: { userId: string; amount: string; skipped: boolean; bonuses: { amount: string; note: string }[] }[] }): Promise<Res> {
  await requireUser(["ADMIN"]);
  const week = await prisma.payrollWeek.findUnique({ where: { id } });
  if (!week || week.status !== "PROGRAMADA") return { error: "Esta semana ya está pagada: anula el pago para poder editarla" };
  const current = parseBreakdown(week.breakdown);
  const ids = input.rows.map((r) => r.userId);
  if (ids.length !== current.length || new Set(ids).size !== ids.length || !current.every((c) => ids.includes(c.userId))) {
    return { error: "Solo se puede editar a las personas que ya están en esta semana" };
  }
  const breakdown: BreakdownRow[] = [];
  for (const r of input.rows) {
    const name = current.find((c) => c.userId === r.userId)!.name;
    const cents = parseMoney(r.amount);
    if (cents === null) return { error: `Sueldo no válido para ${name}: «${r.amount}»` };
    const bonuses: Bonus[] = [];
    for (const b of r.bonuses ?? []) {
      const bc = parseMoney(b.amount);
      const note = b.note.trim().slice(0, 120);
      if (bc === null) return { error: `El monto del bono de ${name} no es válido: «${b.amount}»` };
      if (note.length < 3) return { error: `Escribe el concepto del bono de ${name}` };
      bonuses.push({ cents: bc, note });
    }
    breakdown.push({ userId: r.userId, name, cents, ...(r.skipped ? { skipped: true } : {}), ...(bonuses.length ? { bonuses } : {}) });
  }
  const r = await prisma.payrollWeek.updateMany({
    where: { id, status: "PROGRAMADA" },
    data: { breakdown: JSON.stringify(breakdown), baseTotal: centsToDecimal(payableTotal(breakdown)), adjustment: 0, adjustmentNote: null, edited: true },
  });
  if (!r.count) return { error: "Esta semana ya está pagada: anula el pago para poder editarla" };
  refresh();
  return { ok: true };
}

/** Quita la edición manual de una semana PROGRAMADA: vuelve a usar los sueldos vigentes, sin bonos y sin deshabilitar a nadie. */
export async function resetPayrollWeek(id: string): Promise<Res> {
  await requireUser(["ADMIN"]);
  const cfg = await currentPayConfig();
  const r = await prisma.payrollWeek.updateMany({
    where: { id, status: "PROGRAMADA" },
    data: { breakdown: JSON.stringify(cfg), baseTotal: centsToDecimal(payableTotal(cfg)), adjustment: 0, adjustmentNote: null, edited: false },
  });
  if (!r.count) return { error: "Esta semana ya está pagada. Recarga la pantalla para ver su estado." };
  refresh();
  return { ok: true };
}
