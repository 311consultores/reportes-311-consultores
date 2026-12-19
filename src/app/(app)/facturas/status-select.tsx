"use client";

import { useState, useTransition } from "react";
import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import type { InvoiceKind } from "@prisma/client";
import { cancelInvoice, reactivateInvoice, revertInvoicePaid } from "@/app/actions/invoices";
import { useDialogs } from "@/components/dialogs";
import { STATUS_LABEL, type DisplayStatus } from "@/lib/finance";
import { cn } from "@/lib/utils";
import { PayDialog } from "./pay-dialog";
import { PILL_STYLE } from "./status-pill";

type Target = "ENVIADA" | "PAGADA" | "CANCELADA";

/** Opciones que puede elegir cada perfil desde cada estatus. PAGADA solo la ve el Administrador. */
export function targetsFor(status: DisplayStatus, isAdmin: boolean): Target[] {
  if (status === "CANCELADA") return isAdmin ? ["ENVIADA"] : [];
  if (status === "PAGADA") return isAdmin ? ["ENVIADA", "CANCELADA"] : [];
  return isAdmin ? ["PAGADA", "CANCELADA"] : ["CANCELADA"]; // Enviada o Vencida
}

/** El estatus de la factura o recibo como lista desplegable (Administrador y Editor). Si no hay nada que elegir, se muestra la etiqueta. */
export function StatusSelect({
  id, kind, status, today, label, balance, isAdmin,
}: { id: string; kind: InvoiceKind; status: DisplayStatus; today: string; label?: string; balance: number; isAdmin: boolean }) {
  const router = useRouter();
  const { confirm, askReason } = useDialogs();
  const [payOpen, setPayOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [busy, start] = useTransition();
  const targets = targetsFor(status, isAdmin);

  if (targets.length === 0) {
    return <span className={cn("rounded-full px-3 py-1 text-xs font-medium", PILL_STYLE[status])}>{STATUS_LABEL[status]}</span>;
  }

  function run(fn: () => Promise<{ error?: string }>) {
    setError(undefined);
    start(async () => {
      const r = await fn();
      if (r.error) setError(r.error);
      else router.refresh();
    });
  }

  async function choose(t: Target) {
    setError(undefined);
    if (t === "PAGADA") return setPayOpen(true);
    if (t === "CANCELADA") {
      const paid = status === "PAGADA";
      const ok = await confirm({
        title: "Cancelar el documento",
        message: paid
          ? `${label ? `${label}. ` : ""}Ya estaba pagado: el ingreso que se registró se cancelará en todas las cajas y el documento quedará como Cancelada.`
          : `${label ? `${label}. ` : ""}Quedará como Cancelada: ya no cuenta como pendiente, vencida ni ingreso.`,
        confirmLabel: "Cancelar documento",
        danger: true,
      });
      if (ok) run(() => cancelInvoice(id));
      return;
    }
    // ENVIADA: desde Pagada es revertir el pago; desde Cancelada es reactivar. Ambos piden motivo.
    const reason = await askReason(status === "PAGADA"
      ? { title: "Revertir el pago", message: "El documento vuelve a quedar como Enviada y el ingreso se cancela en las cajas. Explica por qué; queda en el historial.", confirmLabel: "Revertir", danger: true }
      : { title: "Reactivar el documento", message: "El documento cancelado vuelve a quedar como Enviada. Explica por qué; queda en el historial.", confirmLabel: "Reactivar" });
    if (reason === null) return;
    run(() => (status === "PAGADA" ? revertInvoicePaid(id, reason) : reactivateInvoice(id, reason)));
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <span className={cn("relative inline-flex items-center gap-1 whitespace-nowrap rounded-full py-1 pl-3 pr-2 text-xs font-medium transition-opacity focus-within:ring-2 focus-within:ring-[#007AFF]", busy ? "opacity-50" : "hover:opacity-80", PILL_STYLE[status])}>
        {STATUS_LABEL[status]}
        <ChevronDown size={12} aria-hidden className="opacity-60" />
        {/* El selector va encima, invisible: así la etiqueta mide lo que mide su texto y al pulsarla se abre la lista */}
        <select
          aria-label={`Estatus: ${STATUS_LABEL[status]}. Elige para cambiarlo`}
          title="Cambiar el estatus"
          disabled={busy}
          value=""
          onChange={(e) => { const t = e.target.value as Target; e.target.value = ""; if (t) void choose(t); }}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        >
          <option value="" disabled hidden>{STATUS_LABEL[status]}</option>
          {targets.map((t) => <option key={t} value={t} className="text-foreground">{status === "PAGADA" && t === "ENVIADA" ? "Enviada (revertir pago)" : status === "CANCELADA" && t === "ENVIADA" ? "Enviada (reactivar)" : t === "PAGADA" ? "Pagada / abono" : STATUS_LABEL[t]}</option>)}
        </select>
      </span>
      {error && <span className="max-w-[18rem] text-xs text-destructive">{error}</span>}
      <PayDialog id={id} kind={kind} today={today} label={label} balance={balance} open={payOpen} onClose={() => setPayOpen(false)} />
    </span>
  );
}
