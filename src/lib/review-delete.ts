import { prisma } from "@/lib/prisma";
import { deleteObject } from "@/lib/storage";

/** Borra una revisión con todo lo suyo (slides, versiones, comentarios, archivos y las tareas de ajustes que generó). Devuelve false si ya no existe. */
export async function deleteReviewData(id: string): Promise<boolean> {
  const review = await prisma.review.findUnique({ where: { id }, include: { slides: { include: { assets: { select: { key: true } } } } } });
  if (!review) return false;
  await prisma.$transaction([
    prisma.task.deleteMany({ where: { reviewId: id } }),
    prisma.review.delete({ where: { id } }), // slides, archivos, versiones y comentarios se borran en cascada
  ]);
  await Promise.all(review.slides.flatMap((s) => s.assets.map((a) => deleteObject(a.key).catch(() => {}))));
  return true;
}

export const reviewLabel = async (id: string): Promise<string | null> => {
  const r = await prisma.review.findUnique({ where: { id }, select: { title: true, client: { select: { companyName: true } } } });
  return r ? `Revisión «${r.title}» (${r.client.companyName})` : null;
};
