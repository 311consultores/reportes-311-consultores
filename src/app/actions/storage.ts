"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { pickCurrent } from "@/lib/reviews";
import { deleteObject } from "@/lib/storage";
import { reviewLabel } from "@/lib/review-delete";

/** El Administrador borra las versiones anteriores del arte de una revisión ya aprobada (queda solo el arte vigente). Irreversible. */
export async function purgeOldReviewArt(reviewId: string, reason: string): Promise<{ error?: string; ok?: boolean; freed?: number }> {
  const user = await requireUser(["ADMIN"]);
  const why = reason.trim();
  if (why.length < 3) return { error: "Escribe el motivo (mínimo 3 caracteres); queda registrado en el historial." };
  const review = /^[0-9a-f-]{36}$/i.test(reviewId) ? await prisma.review.findUnique({ where: { id: reviewId }, include: { slides: { include: { assets: true } } } }) : null;
  if (!review) return { error: "Esa revisión ya no existe. Recarga la pantalla para ver la lista actualizada." };
  if (review.status !== "APROBADA") return { error: "Solo se puede en revisiones ya aprobadas" };
  const old = review.slides.flatMap((s) => {
    const keep = new Set(pickCurrent(s.assets, s.artVersion).map((a) => a.id));
    return s.assets.filter((a) => !keep.has(a.id));
  });
  if (old.length === 0) return { error: "Esta revisión no tiene versiones anteriores del arte" };
  await prisma.reviewAsset.deleteMany({ where: { id: { in: old.map((a) => a.id) } } });
  await Promise.all(old.map((a) => deleteObject(a.key).catch(() => {})));
  const label = (await reviewLabel(reviewId)) ?? review.title;
  await prisma.deletionRequest.create({ data: { targetType: "REVIEW_ART", targetId: reviewId, targetLabel: `Arte anterior de: ${label}`.slice(0, 191), reason: why, requestedById: user.id, status: "APROBADO", reviewedById: user.id, resolvedAt: new Date() } });
  revalidatePath("/almacenamiento");
  revalidatePath("/eliminaciones");
  return { ok: true, freed: old.length };
}
