"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { InvoiceKind } from "@prisma/client";
import { addInvoicePayment } from "@/app/actions/invoices";
import { loanNotice, type LoanNotice } from "@/app/actions/loans";
import { DateInput } from "@/components/date-input";
import { LOAN_PROMPT_EVENT, LOAN_PROMPT_KEY } from "@/components/loan-prompt";
import { accountsFor, formatCents } from "@/lib/finance";
import { Notice } from "@/components/toaster";

/** Ventana para registrar el cobro (solo Administrador): cuenta que recibió el dinero y fecha real. El total sale del propio documento. */
export function PayDialog({ id, kind, today, label, balance, open, onClose }: { id: string; kind: InvoiceKind; today: string; label?: string; balance: number; open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [account, setAccount] = useState("");
  const [date, setDate] = useState(today);
  const [amount, setAmount] = useState((balance / 100).toFixed(2));
  const [error, setError] = useState<string>();
  const [busy, start] = useTransition();
  const [notice, setNotice] = useState<LoanNotice>(null); // deuda con las cajas (solo la ve el Administrador)
  const accounts = accountsFor(kind);
  const full = Math.round(Number(amount.replace(/[$,\s]/g, "") || 0) * 100) === balance;

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAccount(""); setDate(today); setAmount((balance / 100).toFixed(2)); setError(undefined); setNotice(null);
    loanNotice().then(setNotice).catch(() => {});
  }, [open, today, balance]);

  function confirm() {
    setError(undefined);
    start(async () => {
      const r = await addInvoicePayment(id, amount, account, date);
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
              <h2 className="text-lg font-semibold tracking-tight">{full ? "Registrar cobro" : "Registrar abono"}</h2>
              <p className="meta">{label ? `${label}. ` : ""}Indica el monto, la cuenta que recibió el dinero y la fecha. Si el monto es menor al saldo, queda como abono y el documento sigue Enviado.</p>
              <p className="text-sm">Saldo pendiente: <strong>{formatCents(balance)}</strong></p>
            </div>
            <div>
              <label className="label" htmlFor={`amt-${id}`}>Monto recibido</label>
              <input id={`amt-${id}`} className="input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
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
            <Notice error={error} />
            <div className="flex justify-end gap-2">
              <button className="btn-outline" onClick={() => onClose()}>Cancelar</button>
              <button className="btn" disabled={busy || !account || !date} onClick={confirm}>
                {busy ? "Guardando…" : full ? "Registrar cobro" : "Registrar abono"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
