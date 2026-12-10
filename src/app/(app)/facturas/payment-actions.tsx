"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import type { InvoiceKind } from "@prisma/client";
import { voidInvoicePayment } from "@/app/actions/invoices";
import { useDialogs } from "@/components/dialogs";
import { PayDialog } from "./pay-dialog";

export function AddPaymentButton({ id, kind, today, balance, label }: { id: string; kind: InvoiceKind; today: string; balance: number; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn-outline" onClick={() => setOpen(true)}><Plus size={16} /> Registrar abono o cobro</button>
      <PayDialog id={id} kind={kind} today={today} label={label} balance={balance} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export function VoidPaymentButton({ paymentId }: { paymentId: string }) {
  const router = useRouter();
  const { askReason } = useDialogs();
  const [error, setError] = useState<string>();
  return (
    <>
      <button type="button" className="link text-xs text-[#FF3B30]" onClick={async () => {
        const reason = await askReason({ title: "Anular el abono", message: "El ingreso de este abono se cancela en las cajas. Si el documento estaba pagado, vuelve a Enviada. Indica el motivo.", confirmLabel: "Anular abono" });
        if (reason === null) return;
        const r = await voidInvoicePayment(paymentId, reason);
        if (r.error) setError(r.error); else router.refresh();
      }}>Anular</button>
      {error && <span className="block text-xs text-destructive">{error}</span>}
    </>
  );
}
