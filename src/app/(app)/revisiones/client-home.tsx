import Link from "next/link";
import { Calendar, Clock } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { ReviewThumb } from "@/components/review-thumb";
import { GuideStrip, HelpButton, WhatsappButton } from "@/components/review-guide";
import { fmtDate, isoDate, todayMx } from "@/lib/finance";
import { daysLeftText, estimateMinutes, reviewStateNew } from "@/lib/review-words";
import { cn } from "@/lib/utils";

/** Una revisión con lo que necesita el nuevo inicio del cliente. */
export type HomeReview = Prisma.ReviewGetPayload<{
  include: { client: { select: { companyName: true } }; project: { select: { projectName: true } }; slides: { select: { id: true; status: true; assets: { select: { id: true; type: true } } } } };
}>;

const TONE: Record<string, string> = {
  o: "bg-[#FF9500]/15 text-[#B25E00] dark:text-[#FFB340]",
  b: "bg-[#007AFF]/10 text-[#0062CC] dark:text-[#4DA3FF]",
  g: "bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]",
};
const Chip = ({ text, tone }: { text: string; tone: string }) => <span className={cn("inline-block whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold", TONE[tone])}>{text}</span>;

/**
 * Nuevo inicio del cliente («Mis revisiones», piloto): lo que le toca hacer primero, para cuándo y un solo botón.
 * Sin pestañas ni contadores en cero; los estados van en palabras claras.
 */
export function ClientHome({ reviews, whatsapp }: { reviews: HomeReview[]; whatsapp: string | null }) {
  const today = todayMx();
  // La revisión que le toca al cliente: la que tenga la fecha límite más cercana
  const todo = reviews.filter((r) => r.status === "PUBLICADA").sort((a, b) => (a.respondBy?.getTime() ?? Infinity) - (b.respondBy?.getTime() ?? Infinity));
  const hero = todo[0];
  const others = reviews.filter((r) => r.id !== hero?.id);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Mis revisiones</h1>
          <p className="meta">Aquí revisas las publicaciones que preparamos para tus redes sociales.</p>
        </div>
        <span className="flex items-center gap-2"><WhatsappButton url={whatsapp} className="hidden items-center gap-1.5 rounded-full bg-[#25D366]/15 px-3.5 py-2 text-sm font-semibold text-[#128C4A] transition-all hover:bg-[#25D366]/25 sm:inline-flex dark:text-[#4ADE80]" /><HelpButton whatsapp={whatsapp} /></span>
      </div>

      <GuideStrip />

      {hero ? <Hero r={hero} today={today} /> : (
        <div className="card text-sm">
          {reviews.length === 0 ? "Todavía no tienes revisiones. Cuando publiquemos una, te avisaremos por correo." : "🎉 No tienes nada pendiente por ahora. Te avisaremos por correo cuando haya una nueva revisión."}
        </div>
      )}

      {others.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-base font-semibold tracking-tight">{hero ? "Otras revisiones" : "Tus revisiones"}</h2>
          <ul className="space-y-2.5">
            {others.map((r) => <Row key={r.id} r={r} />)}
          </ul>
        </section>
      )}
    </div>
  );
}

function Hero({ r, today }: { r: HomeReview; today: string }) {
  const st = reviewStateNew(r);
  const n = r.slides.length;
  const approved = r.slides.filter((s) => s.status === "APROBADO").length;
  const adjusted = r.slides.filter((s) => s.status === "AJUSTADO").length;
  const left = r.respondBy ? daysLeftText(isoDate(r.respondBy), today) : null;
  const headline =
    r.round > 1 ? `Ya hicimos tus cambios en ${adjusted || "algunas"} ${adjusted === 1 ? "publicación" : "publicaciones"}. Míralos y apruébalos.`
    : r.startedAt ? `Vas ${approved} de ${n}. Continúa donde te quedaste.`
    : `Tienes ${n} ${n === 1 ? "publicación" : "publicaciones"} por revisar.`;
  return (
    <article className="card space-y-4 border-2 border-[#007AFF]/25 p-5 sm:p-6">
      <div className="grid gap-5 md:grid-cols-[minmax(0,13rem)_1fr_auto] md:items-center">
        <div className="grid grid-cols-3 gap-1.5">{[0, 1, 2].map((i) => <ReviewThumb key={i} asset={r.slides[i]?.assets[0]} index={i} className="aspect-square" />)}</div>
        <div className="min-w-0 space-y-1.5">
          <Chip text={st.label} tone={st.tone} />
          <h2 className="truncate text-xl font-semibold tracking-tight">{r.title}</h2>
          <p className="text-[15px]">{headline}</p>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-zinc-600 dark:text-zinc-300">
            {r.respondBy && <span className="inline-flex items-center gap-1.5"><Calendar size={15} /> Responde antes del <strong className="text-foreground">{fmtDate(r.respondBy)}</strong>{left && <span className={cn("font-semibold", left.urgent ? "text-[#D70015] dark:text-[#FF453A]" : "")}> · {left.text}</span>}</span>}
            <span className="inline-flex items-center gap-1.5"><Clock size={15} /> ≈ {estimateMinutes(n)} minutos</span>
          </div>
        </div>
        <div className="flex flex-col items-stretch gap-1.5 text-center">
          <Link href={`/revisiones/${r.id}`} className="btn px-7 py-3.5 text-base">{st.button} →</Link>
          <span className="text-xs text-zinc-500">Tus respuestas se guardan solas</span>
        </div>
      </div>
      <div>
        <div className="h-2 overflow-hidden rounded-full bg-black/5 dark:bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={n} aria-valuenow={approved} aria-label="Publicaciones aprobadas"><div className="h-full rounded-full bg-[#34C759]" style={{ width: `${n ? (approved / n) * 100 : 0}%` }} /></div>
        <p className="mt-1 text-xs text-zinc-500">{approved} de {n} {n === 1 ? "aprobada" : "aprobadas"}</p>
      </div>
    </article>
  );
}

function Row({ r }: { r: HomeReview }) {
  const st = reviewStateNew(r);
  const n = r.slides.length;
  const approved = r.slides.filter((s) => s.status === "APROBADO").length;
  const info =
    r.status === "EN_AJUSTES" ? "Te avisamos por correo cuando estén listos · 24 a 48 horas"
    : r.status === "APROBADA" ? `${n} ${n === 1 ? "publicación" : "publicaciones"}${r.approvedAt ? ` · aprobada el ${fmtDate(r.approvedAt)}` : ""}`
    : `${approved} de ${n} aprobadas${r.respondBy ? ` · responde antes del ${fmtDate(r.respondBy)}` : ""}`;
  return (
    <li className="card flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{r.title}</p>
        <p className="meta truncate">{r.project.projectName} · {info}</p>
      </div>
      <Chip text={st.label} tone={st.tone} />
      <span className="flex gap-2">
        {r.status === "APROBADA" && <a href={`/api/revisiones/${r.id}/pdf`} className="btn-outline px-3.5 py-2 text-sm">Descargar PDF</a>}
        <Link href={`/revisiones/${r.id}`} className={cn("px-4 py-2 text-sm", st.action === "go" ? "btn" : "btn-outline")}>{st.button}</Link>
      </span>
    </li>
  );
}
