"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { InvoiceKind } from "@prisma/client";
import { markInvoicePaid } from "@/app/actions/invoices";
import { loanNotice, type LoanNotice } from "@/app/actions/loans";
import { DateInput } from "@/components/date-input";
import { LOAN_PROMPT_EVENT, LOAN_PROMPT_KEY } from "@/components/loan-prompt";
import { accountsFor } from "@/lib/finance";

/** Ventana para registrar el cobro (solo Administrador): cuenta que recibió el dinero y fecha real. El total sale del propio documento. */
export function PayDialog({ id, kind, today, label, totalText, open, onClose }: { id: string; kind: InvoiceKind; today: string; label?: string; totalText?: string; open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [account, setAccount] = useState("");
  const [date, setDate] = useState(today);
  const [error, setError] = useState<string>();
  const [busy, start] = useTransition();
  const [notice, setNotice] = useState<LoanNotice>(null); // deuda con las cajas (solo la ve el Administrador)
  const accounts = accountsFor(kind);

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAccount(""); setDate(today); setError(undefined); setNotice(null);
    loanNotice().then(setNotice).catch(() => {});
  }, [open, today]);

  function confirm() {
    setError(undefined);
    start(async () => {
      const r = await markInvoicePaid(id, account, date);
      if (r.error) setError(r.error);
      else {
        if (notice) {
          try { sessionStorage.setItem(LOAN_PROMPT_KEY, JSON.stringify(notice)); } catch {}
          window.dispatchEvent(new Event(LOAN_PROMPT_EVENT));
        }
        onClose();
        router.refresh();
      }
    });
  }

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <div className="card glass w-full max-w-md space-y-4 text-left shadow-[0_20px_60px_rgb(0,0,0,0.18)]">
            {notice && (
              <p className="rounded-xl bg-[#FF9500]/12 px-3 py-2 text-xs text-[#B25E00] dark:text-[#FFB340]">Hay deuda pendiente con las cajas ({notice.total}). Al terminar podrás registrar un abono.</p>
            )}
            <div className="space-y-1">
              <h2 className="text-lg font-semibold tracking-tight">Marcar como pagada</h2>
              <p className="meta">{label ? `${label}. ` : ""}Indica en qué cuenta se recibió el dinero.</p>
              {totalText && <p className="text-sm">Monto a registrar: <strong>{totalText}</strong> <span className="meta">(el total del documento)</span></p>}
            </div>
            <div>
              <label className="label" htmlFor={`acc-${id}`}>Cuenta receptora</label>
              <select id={`acc-${id}`} className="input" value={account} onChange={(e) => setAccount(e.target.value)}>
                <option value="">Selecciona…</option>
                {accounts.map((a) => (
                  <option key={a.value} value={a.value}>{a.label} · {a.type === "EFECTIVO" ? "efectivo" : "banco"}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Fecha en que entró el dinero</label>
              <DateInput value={date} max={today} onChange={(e) => setDate(e.target.value)} />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex justify-end gap-2">
              <button className="btn-outline" onClick={() => onClose()}>Cancelar</button>
              <button className="btn" disabled={busy || !account || !date} onClick={confirm}>
                {busy ? "Guardando…" : "Marcar como pagada"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
