import Link from "next/link";
import { BreadcrumbLabel } from "@/components/breadcrumbs";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import {
  accountLabel, centsToDecimal, decimalToCents, displayStatus, fmtDate, fmtDateTime, formatCents, formatDecimal, isoDate, KIND_LABEL, todayMx,
} from "@/lib/finance";
import { boxLabel, CASH_LABEL, parseSnapshot } from "@/lib/ledger";
import { FilesPanel } from "../invoice-files";
import { EditInvoiceForm } from "./edit-form";
import { RevertButton } from "./revert-button";
import { DeleteInvoice } from "./delete-invoice";
import { StatusSelect } from "../status-select";
import { AddPaymentButton, VoidPaymentButton } from "../payment-actions";

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div><dt className="text-muted-foreground">{label}</dt><dd>{children}</dd></div>
);

function describe(action: string, details: string | null): string {
  let d: Record<string, unknown> = {};
  try {
    d = details ? JSON.parse(details) : {};
  } catch {
    /* sin detalles legibles */
  }
  if (action === "CREATED") return "Registró el documento";
  if (action === "FILE_ADDED") return `Subió un archivo: ${d.name}`;
  if (action === "FILE_REPLACED") return `Reemplazó un archivo: ${d.previous} → ${d.name}`;
  if (action === "FILE_REMOVED") return `Quitó un archivo: ${d.name}`;
  if (action === "PAID") return `Marcó como pagada · ${accountLabel(d.account as never)} · cobro del ${d.collectedOn}`;
  if (action === "CANCELED") return `Canceló el documento${d.was === "PAGADA" ? " · estaba pagado: el ingreso se canceló en todas las cajas" : ""}`;
  if (action === "REACTIVATED") return `Reactivó el documento cancelado${d.reason ? ` · Motivo: ${d.reason}` : ""}`;
  if (action === "PAYMENT_ADDED") return `Registró un abono de ${formatCents(Math.round(Number(d.amount) * 100))} · ${accountLabel(d.account as never)} · cobro del ${d.collectedOn}`;
  if (action === "PAYMENT_VOIDED") return `Anuló un abono de ${formatCents(Math.round(Number(d.amount) * 100))}${d.reason ? ` · Motivo: ${d.reason}` : ""}`;
  if (action === "REVERTED") return `Revirtió el pago${d.reason ? ` · Motivo: ${d.reason}` : ""}`;
  if (action === "EDITED") {
    const b = (d.before ?? {}) as Record<string, unknown>;
    const a = (d.after ?? {}) as Record<string, unknown>;
    const names: Record<string, string> = { description: "descripción", number: "número", subtotal: "subtotal", isSoftware: "software", dueDate: "fecha límite" };
    const changed = Object.keys(names).filter((k) => String(b[k] ?? "") !== String(a[k] ?? ""));
    return `Corrigió: ${changed.length ? changed.map((k) => names[k]).join(", ") : "sin cambios de datos"}`;
  }
  return action;
}

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["ADMIN", "EDITOR"]);
  const isAdmin = user.role === "ADMIN";
  const { id } = await params;
  const inv = await prisma.invoice.findUnique({
    where: { id },
    include: {
      client: { select: { companyName: true } },
      createdBy: { select: { name: true } },
      paidBy: { select: { name: true } },
      logs: { orderBy: { createdAt: "desc" }, include: { user: { select: { name: true } } } },
      files: { where: { removedAt: null }, orderBy: { createdAt: "asc" } },
      payments: { orderBy: { collectedOn: "asc" }, include: { createdBy: { select: { name: true } } } },
    },
  });
  if (!inv) notFound();

  const today = todayMx();
  const activePays = inv.payments.filter((p) => !p.voidedAt);
  const abonado = activePays.reduce((a, p) => a + decimalToCents(p.amount), 0);
  const saldo = inv.status === "ENVIADA" ? decimalToCents(inv.total) - abonado : 0;
  const st = displayStatus(inv, today);
  const snapshot = parseSnapshot(inv.distribution);
  const pending = await prisma.deletionRequest.findFirst({ where: { targetType: "INVOICE", targetId: inv.id, status: "PENDIENTE" }, select: { id: true } });

  return (
    <div className="max-w-4xl space-y-6">
      <BreadcrumbLabel text={`${KIND_LABEL[inv.kind]}${inv.number ? ` ${inv.number}` : ""}`} />

      <div className="card space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="page-title">{KIND_LABEL[inv.kind]}{inv.number ? ` ${inv.number}` : ""}</h1>
            <p className="meta">{inv.client.companyName}{inv.rfc ? ` · ${inv.rfc}` : ""}</p>
          </div>
          <StatusSelect id={inv.id} kind={inv.kind} status={st} today={today} isAdmin={isAdmin} label={`${KIND_LABEL[inv.kind]} de ${inv.client.companyName}`} balance={decimalToCents(inv.total) - abonado} />
        </div>
        <p className="text-sm">{inv.description}</p>
        <dl className="grid gap-3 text-sm md:grid-cols-4">
          <Row label="Subtotal">{formatDecimal(inv.subtotal)}</Row>
          <Row label={inv.kind === "FACTURA" ? "IVA 16 %" : "IVA"}>{inv.kind === "FACTURA" ? formatDecimal(inv.vat) : "No aplica"}</Row>
          <Row label="Total"><strong>{formatDecimal(inv.total)}</strong></Row>
          {abonado > 0 && <Row label="Abonado">{formatCents(abonado)}</Row>}
          {inv.status === "ENVIADA" && <Row label="Saldo pendiente"><strong>{formatCents(saldo)}</strong></Row>}
          <Row label="Fecha límite de pago">{fmtDate(inv.dueDate)}</Row>
          <Row label="Registrada">{fmtDateTime(inv.sentAt)} · {inv.createdBy.name}</Row>
          <Row label="Software">{inv.isSoftware ? "Sí" : "No"}</Row>
          {inv.status === "PAGADA" && (
            <>
              <Row label="Cobrada el">{inv.collectedOn ? fmtDate(inv.collectedOn) : "—"}</Row>
              <Row label="Cuenta receptora">{accountLabel(inv.account)}</Row>
              <Row label="Marcada como pagada">{inv.paidAt ? fmtDateTime(inv.paidAt) : "—"}{inv.paidBy ? ` · ${inv.paidBy.name}` : ""}</Row>
            </>
          )}
        </dl>
        <div className="flex flex-wrap items-center gap-3 border-t border-black/5 pt-4 dark:border-white/10">
          {inv.status === "PAGADA" && isAdmin && <RevertButton id={inv.id} />}
          {inv.status === "PAGADA" && !isAdmin && <span className="meta">Un pago registrado solo lo puede revertir o cancelar el Administrador.</span>}
          {inv.status === "CANCELADA" && <span className="meta">Documento cancelado: no cuenta como pendiente, vencido ni ingreso.{isAdmin ? "" : " Solo el Administrador puede reactivarlo."}</span>}
          {inv.status === "ENVIADA" && isAdmin && <AddPaymentButton id={inv.id} kind={inv.kind} today={today} balance={saldo} label={`${KIND_LABEL[inv.kind]} de ${inv.client.companyName}`} />}
          {inv.status === "ENVIADA" && !isAdmin && <span className="meta">Los cobros y abonos los registra el Administrador.</span>}
          {inv.status === "ENVIADA" && abonado === 0 && <DeleteInvoice id={inv.id} isAdmin={isAdmin} alreadyPending={!!pending} />}
        </div>
      </div>

      {inv.payments.length > 0 && (
        <section className="card space-y-3">
          <h2 className="text-lg font-semibold tracking-tight">Cobros y abonos</h2>
          <table className="w-full text-sm">
            <thead className="border-b border-black/5 dark:border-white/10"><tr><th className="th">Fecha de cobro</th><th className="th">Cuenta</th><th className="th text-right">Monto</th><th className="th">Registró</th><th className="th" /></tr></thead>
            <tbody className="divide-y divide-black/5 dark:divide-white/10">
              {inv.payments.map((p) => (
                <tr key={p.id} className={p.voidedAt ? "text-zinc-400 line-through" : undefined}>
                  <td className="td">{fmtDate(p.collectedOn)}</td>
                  <td className="td">{accountLabel(p.account)}</td>
                  <td className="td text-right font-medium">{formatCents(decimalToCents(p.amount))}</td>
                  <td className="td">{p.createdBy.name}{p.voidedAt ? <span className="block text-xs no-underline">Anulado{p.voidReason ? `: ${p.voidReason}` : ""}</span> : null}</td>
                  <td className="td text-right">{isAdmin && !p.voidedAt && inv.status !== "CANCELADA" && <VoidPaymentButton paymentId={p.id} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <FilesPanel invoiceId={inv.id} kind={inv.kind} files={inv.files.map((f) => ({ id: f.id, slot: f.slot as "PDF" | "XML" | "COMPROBANTE", name: f.name, size: f.size }))} />

      {isAdmin && snapshot && (
        <section className="card space-y-3">
          <h2 className="text-lg font-semibold tracking-tight">Reparto del cobro</h2>
          <p className="meta">
            Entró como <strong>{CASH_LABEL[snapshot.cashType].toLowerCase()}</strong>
            {inv.isSoftware ? " · proyecto de software (incluye DEV)" : ""}. Se guardó con los porcentajes vigentes al cobrar.
          </p>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-black/5 dark:divide-white/10">
              {snapshot.lines.map((l) => (
                <tr key={l.box}><td className="td">{boxLabel(l.box)}</td><td className="td text-right font-medium">{formatCents(l.cents)}</td></tr>
              ))}
              <tr><td className="td font-semibold">Total repartido</td><td className="td text-right font-semibold">{formatCents(snapshot.lines.reduce((s, l) => s + l.cents, 0))}</td></tr>
            </tbody>
          </table>
        </section>
      )}

      {inv.status === "ENVIADA" && (
        <section className="card space-y-4">
          <h2 className="text-lg font-semibold tracking-tight">Corregir datos</h2>
          <EditInvoiceForm
            id={inv.id}
            kind={inv.kind}
            defaults={{
              description: inv.description,
              subtotal: centsToDecimal(decimalToCents(inv.subtotal)),
              dueDate: isoDate(inv.dueDate),
              number: inv.number ?? "",
              isSoftware: inv.isSoftware,
            }}
          />
        </section>
      )}

      <details className="card" open>
        <summary className="cursor-pointer font-medium">Historial ({inv.logs.length})</summary>
        <ul className="mt-3 divide-y divide-black/5 text-sm dark:divide-white/10">
          {inv.logs.map((l) => (
            <li key={l.id} className="flex justify-between gap-4 py-2">
              <span>
                <span className="font-medium">{describe(l.action, l.details)}</span>
                <span className="text-muted-foreground"> · {l.user.name}</span>
              </span>
              <time className="shrink-0 text-muted-foreground">{fmtDateTime(l.createdAt)}</time>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
