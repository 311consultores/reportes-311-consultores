import Link from "next/link";
import { EmptyRow } from "@/components/empty-state";
import { PILL } from "@/lib/tone";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import type { Prisma, ReviewStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { fmtDate } from "@/lib/finance";
import { clientView, REVIEW_CREATORS, REVIEW_STATUS_LABEL, REVIEW_STATUS_STYLE, reviewScope } from "@/lib/reviews";
import { ReviewThumb } from "@/components/review-thumb";
import { cn } from "@/lib/utils";
import { getHelpWhatsapp } from "@/lib/review-help";
import { nowMs } from "@/lib/cm-panel";
import { ensureAllReviewAccess, ensureReviewAccess } from "@/lib/review-access";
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

const Chip = ({ text, style }: { text: string; style: string }) => <span className={cn(PILL, style)}>{text}</span>;

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  if (user.role === "CLIENTE") return <ClientReviews user={user} />;
  if (!["ADMIN", "EDITOR", "PROJECT_311", "TEAM_311"].includes(user.role)) return null;

  const sp = await searchParams;
  await ensureAllReviewAccess(); // las revisiones que ya existían reciben su código la primera vez
  if (sp.vista !== "lista") return <CmBoard user={user} />;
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
        <div className="flex flex-wrap gap-2"><Link href="/revisiones" className="btn-outline">Ver «Mi día»</Link>{REVIEW_CREATORS.includes(user.role) && <Link href="/revisiones/nueva" className="btn"><Plus size={16} /> Nueva revisión</Link>}</div>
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
            {reviews.length === 0 && <EmptyRow colSpan={8} title="Todavía no hay revisiones en esta vista" hint="Cambia de vista o crea una nueva revisión." action={REVIEW_CREATORS.includes(user.role) ? { href: "/revisiones/nueva", label: "Nueva revisión" } : undefined} />}
          </tbody>
        </table>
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

/** Cliente con usuario: lista de las revisiones publicadas de su empresa; cada una abre con su pase automático. */
async function ClientReviews({ user }: { user: Awaited<ReturnType<typeof requireUser>> }) {
  const reviews = await prisma.review.findMany({ where: reviewScope(user), include, orderBy: { updatedAt: "desc" }, take: 200 });
  for (const r of reviews) await ensureReviewAccess(r.id);
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Revisiones</h1>
        <p className="meta">Aquí están las revisiones de tu empresa. También puedes entrar sin usuario en <span className="font-medium">/r</span> con el código de 4 números de cada una.</p>
      </div>
      {reviews.length === 0 ? (
        <p className="card meta">Todavía no hay revisiones publicadas.</p>
      ) : (
        <ul className="space-y-3">
          {reviews.map((r) => (
            <li key={r.id}>
              <Link href={`/revisiones/${r.id}`} className="card flex items-center justify-between gap-3 transition hover:shadow-md">
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{r.title}</span>
                  <span className="block truncate text-sm text-zinc-500">{r.project.projectName}{r.respondBy ? ` · Responder antes del ${fmtDate(r.respondBy)}` : ""}</span>
                </span>
                <Chip text={REVIEW_STATUS_LABEL[r.status]} style={REVIEW_STATUS_STYLE[r.status]} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
