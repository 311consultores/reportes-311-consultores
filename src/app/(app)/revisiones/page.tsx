import Link from "next/link";
import { Plus } from "lucide-react";
import type { Prisma, ReviewStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { fmtDate } from "@/lib/finance";
import { clientView, REVIEW_CREATORS, REVIEW_STATUS_LABEL, REVIEW_STATUS_STYLE, reviewScope } from "@/lib/reviews";
import { ReviewThumb } from "@/components/review-thumb";
import { cn } from "@/lib/utils";
import { getHelpWhatsapp } from "@/lib/review-help";
import { ClientHome } from "./client-home";
import { hasCmPanel, nowMs } from "@/lib/cm-panel";
import { getBaseUrl } from "@/lib/base-url";
import { MyDay, type DayReview } from "./my-day";

export const metadata = { title: "Revisiones | Portal de Operaciones" };

const include = {
  client: { select: { companyName: true } },
  project: { select: { projectName: true } },
  copyUser: { select: { name: true } },
  artUser: { select: { name: true } },
  slides: { orderBy: { position: "asc" as const }, select: { id: true, status: true, assets: { orderBy: { position: "asc" as const }, take: 1, select: { id: true, type: true } } } },
} satisfies Prisma.ReviewInclude;

const Chip = ({ text, style }: { text: string; style: string }) => <span className={cn("inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", style)}>{text}</span>;

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  if (user.role === "CLIENTE") {
    // Piloto: los clientes con el nuevo diseño activado ven «Mis revisiones»; los demás, la lista de siempre
    const pilot = await prisma.client.count({ where: { id: { in: user.clientAccess.map((c) => c.clientId) }, newReviewUx: true } });
    if (pilot > 0) {
      const reviews = await prisma.review.findMany({
        where: reviewScope(user), orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        include: { client: { select: { companyName: true } }, project: { select: { projectName: true } }, slides: { orderBy: { position: "asc" }, select: { id: true, status: true, assets: { orderBy: { position: "asc" }, take: 1, select: { id: true, type: true } } } } },
      });
      return <ClientHome reviews={reviews} whatsapp={await getHelpWhatsapp("Hola, tengo una duda con mi revisión de publicaciones.")} />;
    }
    return <ClientList user={user} tab={String((await searchParams).tab ?? "pendientes")} />;
  }
  if (!["ADMIN", "EDITOR", "PROJECT_311", "TEAM_311"].includes(user.role)) return null;

  const sp = await searchParams;
  if ((await hasCmPanel(user.id)) && sp.vista !== "lista") return <CmBoard user={user} />;
  const estado = String(sp.estado ?? "todas");
  const where: Prisma.ReviewWhereInput = { ...reviewScope(user), ...(estado !== "todas" && estado in REVIEW_STATUS_LABEL ? { status: estado as ReviewStatus } : {}) };
  const reviews = await prisma.review.findMany({ where, include, orderBy: { updatedAt: "desc" }, take: 200 });
  const counts = await prisma.review.groupBy({ by: ["status"], where: reviewScope(user), _count: true });
  const n = (s: ReviewStatus) => counts.find((c) => c.status === s)?._count ?? 0;
  const tabs: [string, string][] = [["todas", "Todas"], ["BORRADOR", `Borradores · ${n("BORRADOR")}`], ["PUBLICADA", `Esperando al cliente · ${n("PUBLICADA")}`], ["EN_AJUSTES", `Ajustes por hacer · ${n("EN_AJUSTES")}`], ["APROBADA", `Aprobadas · ${n("APROBADA")}`]];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Revisiones</h1>
          <p className="meta">Parrillas de copys y artes que el cliente revisa y aprueba desde su panel.</p>
        </div>
        {REVIEW_CREATORS.includes(user.role) && <Link href="/revisiones/nueva" className="btn"><Plus size={16} /> Nueva revisión</Link>}
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map(([v, label]) => (
          <Link key={v} href={`/revisiones?estado=${v}`} className={cn("rounded-full border px-3.5 py-1.5 text-sm", estado === v ? "border-transparent bg-foreground text-background" : "border-black/10 dark:border-white/15")}>{label}</Link>
        ))}
      </div>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="border-b border-black/5 dark:border-white/10">
            <tr><th className="th">Revisión</th><th className="th">Cliente</th><th className="th">Estado</th><th className="th">Ronda</th><th className="th">Avance</th><th className="th">Responsables</th><th className="th">Responder antes de</th><th className="th" /></tr>
          </thead>
          <tbody className="divide-y divide-black/5 dark:divide-white/10">
            {reviews.map((r) => {
              const done = r.slides.filter((s) => s.status === "APROBADO").length;
              return (
                <tr key={r.id}>
                  <td className="td"><Link href={`/revisiones/${r.id}`} className="font-medium">{r.title}</Link><span className="block text-xs text-zinc-500">{r.slides.length} slide(s)</span></td>
                  <td className="td">{r.client.companyName}<span className="block text-xs text-zinc-500">{r.project.projectName}</span></td>
                  <td className="td"><Chip text={REVIEW_STATUS_LABEL[r.status]} style={REVIEW_STATUS_STYLE[r.status]} /></td>
                  <td className="td">{r.status === "BORRADOR" ? "—" : r.round}</td>
                  <td className="td min-w-[110px]">
                    <div className="h-1.5 overflow-hidden rounded-full bg-black/5 dark:bg-white/10"><div className="h-full rounded-full bg-[#34C759]" style={{ width: `${r.slides.length ? (done / r.slides.length) * 100 : 0}%` }} /></div>
                    <span className="text-xs text-zinc-500">{done} de {r.slides.length}</span>
                  </td>
                  <td className="td text-xs"><span className="text-zinc-500">Copy:</span> {r.copyUser?.name ?? "—"}<br /><span className="text-zinc-500">Arte:</span> {r.artUser?.name ?? "—"}</td>
                  <td className="td whitespace-nowrap">{r.respondBy ? fmtDate(r.respondBy) : "—"}</td>
                  <td className="td"><Link href={`/revisiones/${r.id}`} className="btn-outline px-3 py-1.5 text-xs">{r.status === "BORRADOR" ? "Continuar" : "Abrir"}</Link></td>
                </tr>
              );
            })}
            {reviews.length === 0 && <tr><td colSpan={8} className="td py-10 text-center text-zinc-500">Todavía no hay revisiones en esta vista.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

async function ClientList({ user, tab }: { user: Awaited<ReturnType<typeof requireUser>>; tab: string }) {
  const all = await prisma.review.findMany({ where: reviewScope(user), include, orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }] });
  const groups = { pendientes: all.filter((r) => r.status === "PUBLICADA"), ajustes: all.filter((r) => r.status === "EN_AJUSTES"), aprobadas: all.filter((r) => r.status === "APROBADA") };
  const key = tab in groups ? (tab as keyof typeof groups) : "pendientes";
  const list = groups[key];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Revisiones</h1>
        <p className="meta">Aquí revisas los copys y artes que preparamos para tus redes sociales.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {([["pendientes", "Por revisar"], ["ajustes", "En ajustes"], ["aprobadas", "Aprobadas"]] as const).map(([k, label]) => (
          <Link key={k} href={`/revisiones?tab=${k}`} className={cn("rounded-full border px-3.5 py-1.5 text-sm", key === k ? "border-transparent bg-foreground text-background" : "border-black/10 dark:border-white/15")}>{label} · {groups[k].length}</Link>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((r) => {
          const v = clientView(r);
          const done = r.slides.filter((s) => s.status === "APROBADO").length;
          return (
            <article key={r.id} className="card flex flex-col gap-3">
              <div className="grid grid-cols-3 gap-1.5">
                {[0, 1, 2].map((i) => <ReviewThumb key={i} asset={r.slides[i]?.assets[0]} index={i} className="h-16" />)}
              </div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0"><h2 className="truncate font-semibold tracking-tight">{r.title}</h2><p className="meta truncate">{r.project.projectName}</p></div>
                <Chip text={v.label} style={v.style} />
              </div>
              <div>
                <div className="h-1.5 overflow-hidden rounded-full bg-black/5 dark:bg-white/10"><div className="h-full rounded-full bg-[#34C759]" style={{ width: `${r.slides.length ? (done / r.slides.length) * 100 : 0}%` }} /></div>
                <p className="mt-1 text-xs text-zinc-500">{r.slides.length} slide(s) · {done} aprobado(s){r.round > 1 ? ` · Ronda ${r.round}` : ""}</p>
              </div>
              <div className="mt-auto flex items-center justify-between gap-3">
                <span className="meta">{r.status === "PUBLICADA" && r.respondBy ? <>Responder antes del <strong className="text-foreground">{fmtDate(r.respondBy)}</strong></> : ""}</span>
                <span className="flex gap-2">
                  {r.status === "APROBADA" && <a href={`/api/revisiones/${r.id}/pdf`} className="btn-outline px-3.5 py-2 text-sm">PDF</a>}
                  <Link href={`/revisiones/${r.id}`} className={cn("px-3.5 py-2 text-sm", r.status === "PUBLICADA" ? "btn" : "btn-outline")}>{v.button}</Link>
                </span>
              </div>
            </article>
          );
        })}
        {list.length === 0 && <p className="card meta sm:col-span-2 xl:col-span-3">No hay revisiones en esta sección.</p>}
      </div>
    </div>
  );
}

async function CmBoard({ user }: { user: Awaited<ReturnType<typeof requireUser>> }) {
  const scope = reviewScope(user);
  const reviews = await prisma.review.findMany({
    where: { OR: [{ ...scope, status: { in: ["BORRADOR", "PUBLICADA", "EN_AJUSTES"] } }, { ...scope, status: "APROBADA", approvedAt: { gte: new Date(nowMs() - 30 * 86_400_000) } }] },
    orderBy: { updatedAt: "desc" }, take: 120,
    include: {
      client: { select: { companyName: true } }, project: { select: { projectName: true } },
      slides: { orderBy: { position: "asc" }, select: { id: true, status: true, copy: true, kind: true, assets: { orderBy: { position: "asc" }, take: 1, select: { id: true, type: true } } } },
    },
  });
  const adjusting = reviews.filter((r) => r.status === "EN_AJUSTES");
  const open = adjusting.length
    ? await prisma.reviewComment.findMany({ where: { reviewId: { in: adjusting.map((r) => r.id) }, sentAt: { not: null }, resolvedAt: null }, select: { reviewId: true, round: true } })
    : [];
  const base = await getBaseUrl();
  const rows: DayReview[] = reviews.map((r) => ({
    id: r.id, title: r.title, status: r.status, round: r.round, clientName: r.client.companyName, projectName: r.project.projectName,
    respondBy: r.respondBy, publishedAt: r.publishedAt, startedAt: r.startedAt, approvedAt: r.approvedAt,
    mine: r.copyUserId === user.id || r.artUserId === user.id,
    waitingDays: r.status === "PUBLICADA" && r.publishedAt ? Math.floor((nowMs() - r.publishedAt.getTime()) / 86_400_000) : 0,
    late: r.status === "PUBLICADA" && !!r.respondBy && r.respondBy.getTime() < nowMs() - 86_400_000,
    slides: r.slides, pendingAdjusts: open.filter((c) => c.reviewId === r.id && c.round === r.round).length,
    waText: `¡Hola Equipo ${r.client.companyName}! Les recordamos que ${r.title} está esperando su revisión${r.respondBy ? ` (fecha límite: ${fmtDate(r.respondBy)})` : ""}. Pueden revisarla aquí: ${base}/revisiones/${r.id}`,
  }));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Mi día</h1>
          <p className="meta">Lo que toca hacer hoy en cada revisión, de izquierda a derecha.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/revisiones?vista=lista" className="btn-outline">Ver como lista</Link>
          {REVIEW_CREATORS.includes(user.role) && <Link href="/revisiones/nueva" className="btn"><Plus size={16} /> Nueva revisión</Link>}
        </div>
      </div>
      <MyDay reviews={rows} canCreate={REVIEW_CREATORS.includes(user.role)} />
    </div>
  );
}
