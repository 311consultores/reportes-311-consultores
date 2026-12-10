"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, KeyRound, RefreshCw, Trash2 } from "lucide-react";
import { regenerateCode } from "@/app/actions/review-access";
import { deleteReview, requestReviewDeletion } from "@/app/actions/review-delete";
import { useDialogs } from "@/components/dialogs";
import { cn } from "@/lib/utils";

/** Código de 4 números y enlace directo para el cliente, y eliminación de la revisión (Admin directo; los demás la solicitan). */
export function AccessPanel({ reviewId, code, link, published, role, deletionPending }: { reviewId: string; code: string; link: string; published: boolean; role: string; deletionPending: boolean }) {
  const router = useRouter();
  const { confirm, askReason } = useDialogs();
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>();
  const canCode = role === "ADMIN" || role === "EDITOR" || role === "PROJECT_311";
  const copy = async (text: string, what: string) => {
    try { await navigator.clipboard.writeText(text); setMsg({ ok: true, text: `${what} copiado` }); } catch { setMsg({ ok: false, text: "No se pudo copiar" }); }
  };

  async function regenerate() {
    if (!(await confirm({ title: "Generar un código nuevo", message: "El código y el enlace anteriores dejarán de funcionar. Tendrás que mandarle el nuevo al cliente.", confirmLabel: "Generar nuevo" }))) return;
    const r = await regenerateCode(reviewId);
    if (r.error) setMsg({ ok: false, text: r.error }); else { setMsg({ ok: true, text: "Código nuevo generado" }); router.refresh(); }
  }
  async function remove() {
    const admin = role === "ADMIN";
    const reason = await askReason({
      title: admin ? "Eliminar la revisión" : "Solicitar la eliminación de la revisión",
      message: admin ? "Se borran la revisión, sus archivos, comentarios y versiones. No se puede deshacer. Indica el motivo." : "El Administrador debe aprobar la solicitud. Indica el motivo.",
      confirmLabel: admin ? "Eliminar" : "Solicitar",
    });
    if (reason === null) return;
    const r = admin ? await deleteReview(reviewId, reason) : await requestReviewDeletion(reviewId, reason);
    if (r.error) return setMsg({ ok: false, text: r.error });
    if (admin) router.push("/revisiones"); else { setMsg({ ok: true, text: "Solicitud enviada al Administrador" }); router.refresh(); }
  }

  return (
    <section className="card flex flex-wrap items-center gap-x-6 gap-y-3">
      {canCode && (
        <div className="flex flex-wrap items-center gap-3">
          <KeyRound size={18} className="text-zinc-500" />
          <div>
            <p className="meta">Código del cliente {published ? "" : "(funciona al publicar)"}</p>
            <p className="font-mono text-2xl font-semibold tracking-[0.3em]">{code}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => copy(code, "Código")}><Copy size={13} /> Copiar código</button>
            <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => copy(link, "Enlace")}><Copy size={13} /> Copiar enlace directo</button>
            <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={regenerate}><RefreshCw size={13} /> Generar nuevo</button>
          </div>
        </div>
      )}
      <div className="ml-auto flex items-center gap-3">
        {msg && <span className={cn("text-sm", msg.ok ? "text-[#248A3D]" : "text-destructive")}>{msg.text}</span>}
        {deletionPending
          ? <span className="rounded-full bg-[#FF9500]/15 px-3 py-1 text-xs font-medium text-[#C93400]">Eliminación pendiente</span>
          : <button type="button" className="btn-outline px-3 py-1.5 text-xs text-[#FF3B30]" onClick={remove}><Trash2 size={13} /> {role === "ADMIN" ? "Eliminar revisión" : "Solicitar eliminación"}</button>}
      </div>
    </section>
  );
}
