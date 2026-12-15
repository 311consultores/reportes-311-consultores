import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { REVIEW_CREATORS, REVIEW_OWNER_ROLES, reviewScope } from "@/lib/reviews";
import { loadReviewData } from "@/lib/review-data";
import { ensureReviewAccess } from "@/lib/review-access";
import { getBaseUrl } from "@/lib/base-url";
import { ReviewBuilder } from "./review-builder";
import { ReviewMonitor } from "./review-monitor";
import { AccessPanel } from "./access-panel";

export const metadata = { title: "Revisión | Portal de Operaciones" };

export default async function ReviewPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  const { id } = await params;
  const focus = String((await searchParams).slide ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  if (user.role === "CLIENTE") {
    // Un cliente con usuario entra a las revisiones publicadas de su empresa con el mismo pase que da el enlace directo
    const mine = await prisma.review.findFirst({ where: { id, ...reviewScope(user) }, select: { id: true } });
    if (!mine) redirect("/revisiones");
    redirect(`/r/t/${(await ensureReviewAccess(id)).accessToken}`);
  }
  const loaded = await loadReviewData({ id, ...reviewScope(user) }, "STAFF");
  if (!loaded) notFound();
  const { data } = loaded;
  const access = await ensureReviewAccess(id);
  const base = await getBaseUrl();
  const pending = await prisma.deletionRequest.count({ where: { targetType: "REVIEW", targetId: id, status: "PENDIENTE" } });

  const team = await prisma.user.findMany({ where: { role: { in: REVIEW_OWNER_ROLES }, active: true }, orderBy: { name: "asc" }, select: { id: true, name: true, photoUrl: true } });
  // Mientras es borrador se puede cambiar de cliente: se ofrece el catálogo completo
  const clients = data.status === "BORRADOR"
    ? await prisma.client.findMany({ orderBy: { companyName: "asc" }, select: { id: true, companyName: true, mainEmails: true, projects: { orderBy: { projectName: "asc" }, select: { id: true, projectName: true, projectEmails: true } } } })
    : [];
  return (
    <div className="max-w-5xl space-y-6">
      <Link href="/revisiones" className="btn-outline inline-flex"><ArrowLeft size={16} /> Revisiones</Link>
      <AccessPanel reviewId={id} code={access.accessCode} link={`${base}/r/t/${access.accessToken}`} published={data.status !== "BORRADOR"} role={user.role} deletionPending={pending > 0} />
      {data.status === "BORRADOR" ? <ReviewBuilder data={data} team={team} clients={clients} cm /> : <ReviewMonitor data={data} team={team} focusSlide={focus} cm canDuplicate={REVIEW_CREATORS.includes(user.role)} />}
    </div>
  );
}
