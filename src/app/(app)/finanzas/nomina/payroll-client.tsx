"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Plus, X } from "lucide-react";
import { payPayrollWeek, payPendingPayroll, resetPayrollWeek, savePayConfig, updatePayrollWeek, voidPayrollWeek } from "@/app/actions/payroll";
import { useDialogs } from "@/components/dialogs";
import { Modal } from "@/components/modal";
import { PaySplitModal, type BalanceMap } from "@/components/pay-split-modal";
import { fmtDate, formatCents, parseMoney } from "@/lib/finance";
import { payableTotal, pendingRows, pendingTotal, rowTotal, type BreakdownRow } from "@/lib/payroll-shared";
import { cn } from "@/lib/utils";

export type PayWeekRow = {
  id: string; year: number; week: number; payDate: string; status: "PROGRAMADA" | "PAGADA"; baseCents: number; breakdown: BreakdownRow[];
  adjustmentCents: number; adjustmentNote: string | null; paidCents: number | null; paidAt: string | null; voidReason: string | null; edited: boolean;
};
export type PayConfigRow = { userId: string; name: string; amount: string };

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/** Sueldos semanales acordados: se pueden cargar de un clic en quienes aún no tienen monto (se empata por el primer nombre). */
const SUGGESTED: Record<string, string> = { michelle: "2300", hafid: "2300", leslie: "1500", johnny: "3500", jesus: "3500", omar: "2000" };

const dayLabel = (iso: string) => fmtDate(new Date(`${iso}T00:00:00Z`));

/** Pagos de nómina por semana del año + configuración de los sueldos semanales. */
export function PayrollClient({ rows, config, today, balances }: { rows: PayWeekRow[]; config: PayConfigRow[]; today: string; balances: BalanceMap }) {
  const router = useRouter();
  const { askReason } = useDialogs();
  const [paying, setPaying] = useState<PayWeekRow | null>(null);
  const [editing, setEditing] = useState<PayWeekRow | null>(null);
  const [payingPending, setPayingPending] = useState<{ week: PayWeekRow; userIds?: string[]; cents: number } | null>(null); // pago posterior de pendientes
  const [error, setError] = useState<string>();
  const [amounts, setAmounts] = useState<Record<string, string>>(() => Object.fromEntries(config.map((c) => [c.userId, c.amount])));
  const [saving, startSave] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>();
  const [showConfig, setShowConfig] = useState(!rows.some((r) => r.baseCents > 0));

  const weeklyTotal = config.reduce((s, c) => s + (parseMoney(amounts[c.userId] ?? "") ?? 0), 0);

  async function voidWeek(w: PayWeekRow) {
    const why = await askReason({ title: `Anular el pago de la semana ${w.week}`, message: "El dinero regresa a la caja Nómina y la semana vuelve a PROGRAMADA.", reasonLabel: "Motivo de la anulación", confirmLabel: "Anular pago", danger: true });
    if (why === null) return;
    setError(undefined);
    const r = await voidPayrollWeek(w.id, why);
    if (r.error) setError(r.error);
    else router.refresh();
  }
  function suggest() {
    setAmounts((a) => {
      const next = { ...a };
      for (const c of config) {
        const first = norm(c.name).split(/\s+/)[0];
        if (!next[c.userId]?.trim() && SUGGESTED[first]) next[c.userId] = SUGGESTED[first];
      }
      return next;
    });
  }
  function save() {
    setMsg(undefined);
    startSave(async () => {
      const r = await savePayConfig(config.map((c) => ({ userId: c.userId, amount: amounts[c.userId] ?? "" })));
      setMsg(r.error ? { ok: false, text: r.error } : { ok: true, text: "Sueldos guardados. Las semanas PROGRAMADAS se actualizan; las pagadas no cambian." });
      if (!r.error) router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight">Pagos de nómina por semana</h2>
          <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => setShowConfig((v) => !v)}>{showConfig ? "Ocultar sueldos" : "Sueldos semanales"}</button>
        </div>
        <p className="meta">Se paga a más tardar el sábado, de la caja Nómina (efectivo y/o banco). Cada semana queda PROGRAMADA hasta que la marques como PAGADA.</p>
        {error && <p className="text-sm text-destructive">{error}</p>}
        {rows.length === 0 && <p className="card meta">Aún no hay semanas.</p>}
        <ul className="space-y-3">
          {rows.map((w) => {
            const late = w.status === "PROGRAMADA" && w.payDate < today;
            const thisWeek = w.status === "PROGRAMADA" && w.payDate >= today && w.payDate <= new Date(new Date(`${today}T00:00:00Z`).getTime() + 6 * 86_400_000).toISOString().slice(0, 10);
            return (
              <li key={w.id} className="card space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">Semana {w.week} · {w.year}{w.edited && w.status === "PROGRAMADA" && <span className="ml-2 inline-block rounded-full bg-[#5856D6]/15 px-2 py-0.5 align-middle text-[11px] font-semibold text-[#4B49C0] dark:text-[#A5A3FF]" title="Se editó a mano: ya no se actualiza con los sueldos vigentes">Editada</span>}</p>
                    <p className="meta text-xs">Pago a más tardar el sábado {dayLabel(w.payDate)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold">{formatCents(w.paidCents ?? w.baseCents + w.adjustmentCents)}</p>
                    <span className={cn("inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold", w.status === "PAGADA" ? "bg-[#34C759]/15 text-[#1E7B3A] dark:text-[#6EE7A0]" : late ? "bg-[#FF3B30]/10 text-[#D70015] dark:text-[#FF453A]" : "bg-[#FF9500]/15 text-[#B25E00] dark:text-[#FFB340]")}>
                      {w.status === "PAGADA" ? "PAGADA" : late ? "PROGRAMADA · atrasada" : thisWeek ? "PROGRAMADA · esta semana" : "PROGRAMADA"}
                    </span>
                  </div>
                </div>
                {w.status === "PAGADA" && pendingRows(w.breakdown).length > 0 && (
                  <p className="flex flex-wrap items-center gap-2 rounded-xl bg-[#FF9500]/15 px-3 py-2 text-sm font-semibold text-[#8A4B00] dark:text-[#FFB340]" role="status">
                    <AlertTriangle size={16} className="shrink-0" /> Nómina incompleta: {pendingRows(w.breakdown).length} {pendingRows(w.breakdown).length === 1 ? "pago pendiente" : "pagos pendientes"} ({formatCents(pendingTotal(w.breakdown))})
                  </p>
                )}
                {w.status === "PROGRAMADA" && w.breakdown.some((r) => r.skipped) && (
                  <p className="rounded-xl bg-black/[0.04] px-3 py-2 text-xs text-zinc-600 dark:bg-white/[0.06] dark:text-zinc-300">
                    No cobran esta semana: {w.breakdown.filter((r) => r.skipped).map((r) => r.name).join(", ")} · quedarán como pago pendiente ({formatCents(pendingTotal(w.breakdown))}).
                  </p>
                )}
                <details className="text-sm">
                  <summary className="cursor-pointer text-xs font-medium text-[#007AFF]">Ver desglose por persona</summary>
                  <ul className="mt-2 divide-y divide-black/5 rounded-xl border border-black/5 dark:divide-white/10 dark:border-white/10">
                    {w.breakdown.map((r) => (
                      <li key={r.userId} className="space-y-0.5 px-3 py-1.5">
                        <div className={cn("flex justify-between gap-3", r.skipped && "text-zinc-400")}>
                          <span className={cn(r.skipped && "line-through")}>{r.name}</span>
                          <span>{formatCents(rowTotal(r))}</span>
                        </div>
                        <p className="text-xs text-zinc-500">
                          Sueldo {formatCents(r.cents)}
                          {(r.bonuses ?? []).map((b, i) => <span key={i}> + Bono {formatCents(b.cents)} ({b.note})</span>)}
                        </p>
                        {r.skipped && !r.paidLaterAt && (
                          <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#B25E00] dark:text-[#FFB340]">
                            No cobró esta semana · pendiente {formatCents(rowTotal(r))}
                            {w.status === "PAGADA" && <button type="button" className="rounded-full bg-[#FF9500]/15 px-2.5 py-0.5 font-semibold hover:bg-[#FF9500]/25" onClick={() => setPayingPending({ week: w, userIds: [r.userId], cents: rowTotal(r) })}>Pagar ahora</button>}
                          </p>
                        )}
                        {r.skipped && r.paidLaterAt && <p className="text-xs font-medium text-[#1E7B3A] dark:text-[#6EE7A0]">✔ Pendiente pagado el {new Date(r.paidLaterAt).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Mexico_City" })}</p>}
                      </li>
                    ))}
                    {w.breakdown.length === 0 && <li className="px-3 py-1.5 text-zinc-500">Sin sueldos configurados.</li>}
                  </ul>
                </details>
                {w.status === "PAGADA" && (
                  <p className="meta text-xs">
                    Pagada el {w.paidAt ? new Date(w.paidAt).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Mexico_City" }) : ""}
                    {w.adjustmentCents !== 0 ? ` · Ajuste ${w.adjustmentCents > 0 ? "+" : ""}${formatCents(w.adjustmentCents)} (${w.adjustmentNote})` : ""}
                  </p>
                )}
                {w.status === "PROGRAMADA" && w.adjustmentCents !== 0 && <p className="meta text-xs">Incluye un ajuste anterior de {formatCents(w.adjustmentCents)} ({w.adjustmentNote}). Al editar la semana se descarta; usa «Añadir bono».</p>}
                {w.status === "PROGRAMADA" && w.voidReason && <p className="meta text-xs">Pago anulado antes: {w.voidReason}</p>}
                <div className="flex flex-wrap gap-2 pt-1">
                  {w.status === "PROGRAMADA" && <button type="button" className="btn px-3 py-1.5 text-xs" disabled={w.baseCents <= 0} onClick={() => setPaying(w)}>Marcar como PAGADA</button>}
                  {w.status === "PROGRAMADA" && <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => setEditing(w)}>Editar nómina</button>}
                  {w.status === "PAGADA" && pendingRows(w.breakdown).length > 0 && <button type="button" className="btn px-3 py-1.5 text-xs" onClick={() => setPayingPending({ week: w, cents: pendingTotal(w.breakdown) })}>Pagar pendientes</button>}
                  {w.status === "PAGADA" && <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => voidWeek(w)}>Anular pago</button>}
                  {w.status === "PROGRAMADA" && w.baseCents <= 0 && <span className="text-xs text-zinc-500">Primero configura los sueldos semanales.</span>}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {showConfig && (
        <section className="card space-y-3">
          <h2 className="text-lg font-semibold tracking-tight">Sueldos semanales</h2>
          <p className="meta">Lo que se paga cada semana a cada persona. También se edita en su perfil (Usuarios). Un cambio aplica a las semanas que sigan PROGRAMADAS; las ya pagadas conservan su desglose.</p>
          <ul className="divide-y divide-black/5 rounded-xl border border-black/5 dark:divide-white/10 dark:border-white/10">
            {config.map((c) => (
              <li key={c.userId} className="flex items-center justify-between gap-3 px-3 py-2">
                <span className="min-w-0 truncate text-sm">{c.name}</span>
                <input className="input !w-32 text-right" inputMode="decimal" placeholder="Sin sueldo" aria-label={`Sueldo semanal de ${c.name}`} value={amounts[c.userId] ?? ""} onChange={(e) => setAmounts((a) => ({ ...a, [c.userId]: e.target.value }))} />
              </li>
            ))}
          </ul>
          <p className="text-sm">Total semanal: <strong>{formatCents(weeklyTotal)}</strong></p>
          {msg && <p className={cn("text-sm", msg.ok ? "text-[#248A3D]" : "text-destructive")}>{msg.text}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" disabled={saving} onClick={save}>{saving ? "Guardando…" : "Guardar sueldos"}</button>
            <button type="button" className="btn-outline" onClick={suggest}>Cargar los montos acordados (Michelle, Hafid, Leslie, Johnny, Jesús y Omar)</button>
          </div>
        </section>
      )}

      {editing && <EditWeekModal key={editing.id} week={editing} onClose={() => setEditing(null)} />}

      {paying && (
        <PaySplitModal
          open onClose={() => setPaying(null)} title={`Pagar nómina · semana ${paying.week}`}
          totalCents={paying.baseCents + paying.adjustmentCents} fixedBox="NOMINA" balances={balances} confirmLabel="Registrar pago de nómina"
          subtitle={`Sábado ${dayLabel(paying.payDate)}${pendingRows(paying.breakdown).length ? ` · ${pendingRows(paying.breakdown).length} no cobra(n) esta semana` : ""}`}
          onPay={async (v) => { const r = await payPayrollWeek(paying.id, { cash: v.cash, bank: v.bank }); if (!r.error) router.refresh(); return r; }}
        />
      )}

      {payingPending && (
        <PaySplitModal
          open onClose={() => setPayingPending(null)} title={`Pagar pendientes · semana ${payingPending.week.week}`}
          subtitle={pendingRows(payingPending.week.breakdown).filter((r) => !payingPending.userIds || payingPending.userIds.includes(r.userId)).map((r) => r.name).join(", ")}
          totalCents={payingPending.cents} fixedBox="NOMINA" balances={balances} confirmLabel="Registrar pago de pendientes"
          onPay={async (v) => { const r = await payPendingPayroll(payingPending.week.id, { userIds: payingPending.userIds, cash: v.cash, bank: v.bank }); if (!r.error) router.refresh(); return r; }}
        />
      )}
    </div>
  );
}

/**
 * Edición de una semana de nómina aún no pagada. Solo aparecen las personas que ya están en esa semana: se puede cambiar su sueldo de la semana,
 * añadir bonos (monto y concepto, tantos como se quieran) y marcar «No cobra esta semana» (queda como pago pendiente).
 */
function EditWeekModal({ week, onClose }: { week: PayWeekRow; onClose: () => void }) {
  const router = useRouter();
  type Line = { userId: string; name: string; amount: string; skipped: boolean; bonuses: { key: number; amount: string; note: string }[] };
  const [rows, setRows] = useState<Line[]>(() =>
    week.breakdown.map((r, i) => ({ userId: r.userId, name: r.name, amount: (r.cents / 100).toFixed(2), skipped: !!r.skipped, bonuses: (r.bonuses ?? []).map((b, j) => ({ key: i * 100 + j, amount: (b.cents / 100).toFixed(2), note: b.note })) })),
  );
  const [nextKey, setNextKey] = useState(10_000);
  const [error, setError] = useState<string>();
  const [busy, start] = useTransition();

  const asRow = (l: Line): BreakdownRow => ({
    userId: l.userId, name: l.name, cents: parseMoney(l.amount) ?? 0, skipped: l.skipped,
    bonuses: l.bonuses.map((b) => ({ cents: parseMoney(b.amount) ?? 0, note: b.note })),
  });
  const preview = rows.map(asRow);
  const toPay = payableTotal(preview);
  const pending = pendingTotal(preview);
  const patch = (userId: string, f: (l: Line) => Line) => setRows((p) => p.map((l) => (l.userId === userId ? f(l) : l)));

  function save() {
    setError(undefined);
    start(async () => {
      const r = await updatePayrollWeek(week.id, { rows: rows.map((l) => ({ userId: l.userId, amount: l.amount, skipped: l.skipped, bonuses: l.bonuses.map((b) => ({ amount: b.amount, note: b.note })) })) });
      if (r.error) setError(r.error);
      else { router.refresh(); onClose(); }
    });
  }
  function reset() {
    setError(undefined);
    start(async () => {
      const r = await resetPayrollWeek(week.id);
      if (r.error) setError(r.error);
      else { router.refresh(); onClose(); }
    });
  }

  return (
    <Modal open onClose={onClose} title={`Editar nómina · semana ${week.week}`} subtitle="Solo cambia esta semana; los sueldos generales no se tocan" wide>
      <div className="space-y-4">
        <ul className="space-y-2">
          {rows.map((l) => (
            <li key={l.userId} className={cn("space-y-2 rounded-2xl border border-black/5 p-3 dark:border-white/10", l.skipped && "bg-black/[0.04] dark:bg-white/[0.05]")}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className={cn("min-w-0 truncate text-sm font-semibold", l.skipped && "text-zinc-400 line-through")}>{l.name}</span>
                <span className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
                    <input type="checkbox" className="peer sr-only" checked={l.skipped} onChange={(e) => patch(l.userId, (x) => ({ ...x, skipped: e.target.checked }))} />
                    <span className="relative h-5 w-9 rounded-full bg-zinc-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow after:transition-all peer-checked:bg-[#FF9500] peer-checked:after:left-[18px] peer-focus-visible:ring-2 peer-focus-visible:ring-[#007AFF]/50 dark:bg-zinc-600" />
                    No cobra esta semana
                  </label>
                  <input className="input !w-32 text-right" inputMode="decimal" aria-label={`Sueldo de ${l.name} esta semana`} value={l.amount} onChange={(e) => patch(l.userId, (x) => ({ ...x, amount: e.target.value }))} />
                </span>
              </div>
              {l.bonuses.map((b) => (
                <div key={b.key} className="grid grid-cols-[7rem_1fr_auto] items-center gap-2">
                  <input className="input text-right" inputMode="decimal" placeholder="Monto" aria-label={`Monto del bono de ${l.name}`} value={b.amount} onChange={(e) => patch(l.userId, (x) => ({ ...x, bonuses: x.bonuses.map((y) => (y.key === b.key ? { ...y, amount: e.target.value } : y)) }))} />
                  <input className="input" maxLength={120} placeholder="Concepto del bono (ej. Meta cumplida)" aria-label={`Concepto del bono de ${l.name}`} value={b.note} onChange={(e) => patch(l.userId, (x) => ({ ...x, bonuses: x.bonuses.map((y) => (y.key === b.key ? { ...y, note: e.target.value } : y)) }))} />
                  <button type="button" aria-label="Quitar bono" className="rounded-full p-1.5 text-zinc-500 hover:bg-black/5 dark:hover:bg-white/10" onClick={() => patch(l.userId, (x) => ({ ...x, bonuses: x.bonuses.filter((y) => y.key !== b.key) }))}><X size={15} /></button>
                </div>
              ))}
              <button type="button" className="inline-flex items-center gap-1 rounded-full bg-[#007AFF]/10 px-3 py-1 text-xs font-semibold text-[#0058C7] transition-all hover:bg-[#007AFF]/20 active:scale-[0.98] dark:text-[#64A8FF]"
                onClick={() => { patch(l.userId, (x) => ({ ...x, bonuses: [...x.bonuses, { key: nextKey, amount: "", note: "" }] })); setNextKey((k) => k + 1); }}>
                <Plus size={13} /> Añadir bono
              </button>
              <p className="text-xs text-zinc-500">
                {l.skipped ? <>Quedará como <b>pago pendiente</b> de {formatCents(rowTotal(asRow(l)))}.</> : <>Se le pagan <b>{formatCents(rowTotal(asRow(l)))}</b>{l.bonuses.length > 0 && <> (sueldo + {l.bonuses.length} {l.bonuses.length === 1 ? "bono" : "bonos"})</>}.</>}
              </p>
            </li>
          ))}
          {rows.length === 0 && <li className="text-sm text-zinc-500">Esta semana no tiene personas. Configura primero los sueldos semanales.</li>}
        </ul>
        {week.adjustmentCents !== 0 && <p className="rounded-xl bg-[#FF9500]/10 px-3 py-2 text-xs text-[#8A4B00] dark:text-[#FFB340]">Esta semana tenía un ajuste anterior de {formatCents(week.adjustmentCents)} ({week.adjustmentNote}). Al guardar se descarta: usa «Añadir bono» si debe pagarse.</p>}
        <p className="text-sm">A pagar esta semana: <strong>{formatCents(toPay)}</strong>{pending > 0 && <> · Pendiente (no cobran): <strong className="text-[#B25E00] dark:text-[#FFB340]">{formatCents(pending)}</strong></>}</p>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="flex flex-wrap justify-between gap-2">
          <button type="button" className="btn-outline" disabled={busy} onClick={reset}>Restablecer a los sueldos vigentes</button>
          <span className="flex gap-2">
            <button type="button" className="btn-outline" onClick={onClose}>Cancelar</button>
            <button type="button" className="btn" disabled={busy} onClick={save}>{busy ? "Guardando…" : "Guardar cambios"}</button>
          </span>
        </div>
      </div>
    </Modal>
  );
}
