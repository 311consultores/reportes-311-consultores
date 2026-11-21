// Parte "pura" de la nómina (sin base de datos): tipos y sumas que se usan en el servidor y en las pantallas.

export type Bonus = { cents: number; note: string };

/**
 * Una persona en el desglose de una semana de nómina.
 * - `skipped`: no cobra esa semana; su sueldo (y bonos) quedan como pago pendiente.
 * - `paidLaterAt`: cuándo se le pagó después ese pendiente.
 */
export type BreakdownRow = { userId: string; name: string; cents: number; skipped?: boolean; bonuses?: Bonus[]; paidLaterAt?: string };

/** Pago posterior de pendientes de una semana (se guarda para poder anularlo junto con la semana). */
export type PendingPayment = { at: string; expenseId: string; userIds: string[]; cents: number };

/** Sueldo más bonos de una persona. */
export const rowTotal = (r: BreakdownRow) => r.cents + (r.bonuses ?? []).reduce((s, b) => s + b.cents, 0);

/** Lo que se paga la semana: las personas que sí cobran (sueldo + bonos). */
export const payableTotal = (rows: BreakdownRow[]) => rows.filter((r) => !r.skipped).reduce((s, r) => s + rowTotal(r), 0);

/** Personas que no cobraron esa semana y todavía no se les paga. */
export const pendingRows = (rows: BreakdownRow[]) => rows.filter((r) => r.skipped && !r.paidLaterAt);
export const pendingTotal = (rows: BreakdownRow[]) => pendingRows(rows).reduce((s, r) => s + rowTotal(r), 0);
