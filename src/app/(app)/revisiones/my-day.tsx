import Link from "next/link";
import { CalendarClock, Copy as CopyIcon, MessageCircle } from "lucide-react";
import type { ReviewStatus } from "@prisma/client";
import { fmtDate } from "@/lib/finance";
import { ReviewThumb } from "@/components/review-thumb";
import { cn } from "@/lib/utils";
import { DuplicateReviewButton } from "./duplicate-review-button";

export type DayReview = {
  id: string; title: string; status: ReviewStatus; round: number; clientName: string; projectName: string;
  respondBy: Date | null; publishedAt: Date | null; startedAt: Date | null; approvedAt: Date | null;
  mine: boolean; // me toca atender los ajustes (copy o arte)
  slides: { id: string; status: string; copy: string; kind: string | null; assets: { id: string; type: string }[] }[];
  pendingAdjusts: number; // ajustes de la ronda sin marcar como hechos
  waitingDays: number; late: boolean;
  waText: string; // mensaje listo para recordar al cliente por WhatsApp
};


/** Tablero «Mi día» del Content Manager: cuatro columnas según lo que toca hacer en cada revisión. */
export function MyDay({ reviews, canCreate }: { reviews: DayReview[]; canCreate: boolean }) {
  const col = (s: ReviewStatus) => reviews.filter((r) => r.status === s);
  const cols: { key: ReviewStatus; title: string; hint: string; tone: string }[] = [
    { key: "BORRADOR", title: "Por terminar", hint: "Aún no se publican", tone: "bg-zinc-500" },
    { key: "PUBLICADA", title: "Esperando al cliente", hint: "El cliente debe responder", tone: "bg-[#007AFF]" },
    { key: "EN_AJUSTES", title: "Cambios por hacer", hint: "El cliente pidió ajustes", tone: "bg-[#FF9500]" },
    { key: "APROBADA", title: "Aprobadas", hint: "Listas para publicar en redes", tone: "bg-[#34C759]" },
  ];
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {cols.map((c) => (
        <section key={c.key} className="space-y-3 rounded-2xl bg-black/[0.03] p-3 dark:bg-white/[0.04]">
          <header className="flex items-center gap-2 px-1">
            <span className={cn("h-2.5 w-2.5 rounded-full", c.tone)} />
            <h2 className="font-semibold tracking-tight">{c.title}</h2>
            <span className="ml-auto rounded-full bg-black/5 px-2 text-xs font-medium dark:bg-white/10">{col(c.key).length}</span>
          </header>
          <p className="px-1 text-xs text-zinc-500">{c.hint}</p>
          {col(c.key).map((r) => <DayCard key={r.id} r={r} canCreate={canCreate} />)}
          {col(c.key).length === 0 && <p className="px-1 py-4 text-center text-xs text-zinc-500">Nada por aquí 🎉</p>}
        </section>
      ))}
    </div>
  );
}

function DayCard({ r, canCreate }: { r: DayReview; canCreate: boolean }) {
  const done = r.slides.filter((s) => s.status === "APROBADO").length;
  const missing = r.slides.filter((s) => !s.copy.trim() || s.assets.length === 0 || !s.kind).length;
  const late = r.late;
  const waiting = r.waitingDays;
  return (
    <article className={cn("card space-y-2.5 p-3", r.mine && "ring-1 ring-[#007AFF]/40")}>
      <div className="grid grid-cols-4 gap-1">{[0, 1, 2, 3].map((i) => <ReviewThumb key={i} asset={r.slides[i]?.assets[0]} index={i} className="h-12" />)}</div>
      <div>
        <Link href={`/revisiones/${r.id}`} className="line-clamp-2 text-sm font-semibold tracking-tight">{r.title}</Link>
        <p className="truncate text-xs text-zinc-500">{r.clientName} · {r.projectName}</p>
      </div>
      <div className="flex flex-wrap gap-1.5 text-[11px]">
        {r.mine && <span className="rounded-full bg-[#007AFF]/10 px-2 py-0.5 font-medium text-[#0062CC] dark:text-[#4DA3FF]">Te toca a ti</span>}
        {r.round > 1 && r.status !== "BORRADOR" && <span className="rounded-full bg-black/5 px-2 py-0.5 dark:bg-white/10">Segunda revisión{r.round > 2 ? ` (ronda ${r.round})` : ""}</span>}
        {r.status === "PUBLICADA" && r.startedAt && <span className="rounded-full bg-[#34C759]/15 px-2 py-0.5 font-medium text-[#248A3D] dark:text-[#30D158]">Ya empezó a revisar</span>}
        {r.status === "PUBLICADA" && !r.startedAt && <span className="rounded-full bg-black/5 px-2 py-0.5 dark:bg-white/10">Aún no la abre</span>}
        {late && <span className="rounded-full bg-[#FF3B30]/10 px-2 py-0.5 font-medium text-[#D70015]">Fecha vencida</span>}
      </div>
      {r.status === "BORRADOR" && (
        <p className="text-xs text-zinc-500">{r.slides.length === 0 ? "Sin publicaciones todavía" : missing === 0 ? <span className="font-medium text-[#248A3D] dark:text-[#30D158]">Todo completo: lista para publicar</span> : `Faltan detalles en ${missing} de ${r.slides.length} publicación(es)`}</p>
      )}
      {r.status !== "BORRADOR" && (
        <div>
          <div className="h-1.5 overflow-hidden rounded-full bg-black/5 dark:bg-white/10"><div className="h-full rounded-full bg-[#34C759]" style={{ width: `${r.slides.length ? (done / r.slides.length) * 100 : 0}%` }} /></div>
          <p className="mt-1 text-xs text-zinc-500">{done} de {r.slides.length} aprobadas</p>
        </div>
      )}
      {r.status === "EN_AJUSTES" && <p className="text-xs font-medium text-[#C93400] dark:text-[#FF9F0A]">{r.pendingAdjusts === 0 ? "Todos los ajustes están hechos: envíalos al cliente" : `${r.pendingAdjusts} ajuste(s) por hacer`}</p>}
      {r.respondBy && r.status === "PUBLICADA" && <p className="flex items-center gap-1 text-xs text-zinc-500"><CalendarClock size={12} /> Responder antes del {fmtDate(r.respondBy)}</p>}
      {r.status === "APROBADA" && r.approvedAt && <p className="text-xs text-zinc-500">Aprobada el {fmtDate(r.approvedAt)}</p>}
      <div className="flex flex-wrap gap-2 pt-0.5">
        <Link href={`/revisiones/${r.id}`} className={cn("px-3 py-1.5 text-xs", r.status === "BORRADOR" || r.status === "EN_AJUSTES" ? "btn" : "btn-outline")}>
          {r.status === "BORRADOR" ? "Continuar" : r.status === "EN_AJUSTES" ? "Hacer los cambios" : "Abrir"}
        </Link>
        {r.status === "PUBLICADA" && waiting >= 2 && (
          <a href={`https://wa.me/?text=${encodeURIComponent(r.waText)}`} target="_blank" rel="noreferrer" className="btn-outline px-3 py-1.5 text-xs"><MessageCircle size={13} /> Recordar por WhatsApp</a>
        )}
        {canCreate && r.status === "APROBADA" && <DuplicateReviewButton id={r.id} label="Duplicar" icon={<CopyIcon size={13} />} />}
      </div>
      {r.status === "PUBLICADA" && waiting >= 2 && <p className="text-[11px] text-zinc-500">Lleva {waiting} días sin respuesta.</p>}
    </article>
  );
}
