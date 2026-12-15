import { prisma } from "@/lib/prisma";
import { isoDate } from "@/lib/finance";
import { pickCurrent, pickPrev } from "@/lib/reviews";
import type { Prisma } from "@prisma/client";
import type { ReviewData } from "@/app/(app)/revisiones/[id]/types";

const include = {
  client: { select: { id: true, companyName: true, logoUrl: true } },
  project: { select: { projectName: true } },
  slides: {
    orderBy: { position: "asc" },
    include: {
      assets: { orderBy: [{ version: "asc" }, { position: "asc" }] },
      copyVersions: { orderBy: { version: "desc" }, take: 1 },
      comments: { orderBy: { createdAt: "asc" }, include: { author: { select: { name: true } } } },
    },
  },
} satisfies Prisma.ReviewInclude;

/** Una revisión con todo lo que necesitan las pantallas, como la ve el equipo o la ve el cliente (que usa el código). */
export async function loadReviewData(where: Prisma.ReviewWhereInput, viewer: "STAFF" | "CLIENT"): Promise<{ data: ReviewData; accessCode: string | null } | null> {
  const r = await prisma.review.findFirst({ where, include });
  if (!r) return null;
  const data: ReviewData = {
    newUx: true,
    id: r.id, title: r.title, status: r.status, round: r.round, startedAt: r.startedAt?.toISOString() ?? null,
    respondBy: r.respondBy ? isoDate(r.respondBy) : null, clientId: r.client.id, projectId: r.projectId, clientName: r.client.companyName, clientHasLogo: !!r.client.logoUrl, projectName: r.project.projectName,
    approvedByName: r.approvedByName, approvedAt: r.approvedAt?.toISOString() ?? null, copyUserId: r.copyUserId, artUserId: r.artUserId, notifyEmails: r.notifyEmails,
    slides: r.slides.map((s) => ({
      id: s.id, position: s.position, title: s.title, kind: s.kind, ad: { title: s.adTitle ?? "", description: s.adDescription ?? "", cta: s.adCta ?? "", domain: s.adDomain ?? "" }, channel: s.channel, publishOn: s.publishOn ? isoDate(s.publishOn) : null, copy: s.copy, status: s.status,
      approvedByName: s.approvedByName, approvedAt: s.approvedAt?.toISOString() ?? null, reopenedReason: s.reopenedReason,
      copyVersion: s.copyVersion, prevCopy: s.copyVersions[0]?.text ?? null, artVersion: s.artVersion,
      assets: pickCurrent(s.assets, s.artVersion).filter((a) => a.format === "SQUARE").map((a) => ({ id: a.id, type: a.type, name: a.name, adTitle: a.adTitle, adCta: a.adCta, format: a.format })),
      altAssets: pickCurrent(s.assets, s.artVersion).filter((a) => a.format !== "SQUARE").map((a) => ({ id: a.id, type: a.type, name: a.name, format: a.format })),
      prevAssets: pickPrev(s.assets, s.artVersion).filter((a) => a.format === "SQUARE").map((a) => ({ id: a.id, type: a.type, name: a.name })),
      pendingAssets: viewer === "CLIENT" ? [] : s.assets.filter((a) => a.version > s.artVersion).map((a) => ({ id: a.id, type: a.type, name: a.name, format: a.format })),
      // El equipo solo ve comentarios ya enviados; el cliente ve los enviados y sus borradores (los de cualquiera que use el mismo código)
      comments: s.comments
        .filter((c) => (viewer === "CLIENT" ? !c.author || c.sentAt !== null : c.sentAt !== null))
        .map((c) => ({
          id: c.id, target: c.target, round: c.round, authorId: c.authorId ?? "cliente", authorName: c.author?.name ?? c.authorName ?? "Cliente", body: c.body, imageNo: c.imageNo, artFormat: c.artFormat, videoSec: c.videoSec,
          sentAt: c.sentAt?.toISOString() ?? null, createdAt: c.createdAt.toISOString(), resolvedAt: c.resolvedAt?.toISOString() ?? null, resolvedNote: c.resolvedNote,
        })),
    })),
  };
  return { data, accessCode: r.accessCode };
}
