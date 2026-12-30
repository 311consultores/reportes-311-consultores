"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { REVIEW_STAFF, reviewScope } from "@/lib/reviews";
import { deleteReviewData, reviewLabel } from "@/lib/review-delete";
import { notifyUsers, opsUserIds } from "@/lib/notifications";

type Res = { error?: string; ok?: boolean };
const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);
const refresh = () => { revalidatePath("/revisiones"); revalidatePath("/eliminaciones"); };

/** El Administrador elimina una revisión directamente (cualquier estado). El motivo es obligatorio y queda en el historial. */
export async function deleteReview(id: string, reason: string): Promise<Res> {
  const user = await requireUser(["ADMIN"]);
  const why = reason.trim();
  if (why.length < 3) return { error: "Escribe el motivo de la eliminación" };
  const label = isUuid(id) ? await reviewLabel(id) : null;
  if (!label) return { error: "Esa revisión ya no existe. Recarga la pantalla para ver la lista actualizada." };
  if (!(await deleteReviewData(id))) return { error: "Esa revisión ya no existe. Recarga la pantalla para ver la lista actualizada." };
  await prisma.deletionRequest.create({ data: { targetType: "REVIEW", targetId: id, targetLabel: label.slice(0, 191), reason: why, requestedById: user.id, status: "APROBADO", reviewedById: user.id, resolvedAt: new Date() } });
  await prisma.deletionRequest.updateMany({ where: { targetType: "REVIEW", targetId: id, status: "PENDIENTE" }, data: { status: "APROBADO", reviewedById: user.id, resolvedAt: new Date() } });
  refresh();
  return { ok: true };
}

/** Editor, PROJECT 311 y TEAM 311 piden eliminar una revisión; el Administrador la aprueba en «Eliminaciones». */
export async function requestReviewDeletion(id: string, reason: string): Promise<Res> {
  const user = await requireUser([...REVIEW_STAFF]);
  const why = reason.trim();
  if (why.length < 3) return { error: "Escribe el motivo de la eliminación" };
  const ok = isUuid(id) ? await prisma.review.findFirst({ where: { id, ...reviewScope(user) }, select: { id: true } }) : null;
  const label = ok ? await reviewLabel(id) : null;
  if (!label) return { error: "Esa revisión ya no existe. Recarga la pantalla para ver la lista actualizada." };
  if (await prisma.deletionRequest.findFirst({ where: { targetType: "REVIEW", targetId: id, status: "PENDIENTE" } })) return { error: "Ya hay una solicitud pendiente para esto. Espera a que el Administrador la atienda en el Log." };
  await prisma.deletionRequest.create({ data: { targetType: "REVIEW", targetId: id, targetLabel: label.slice(0, 191), reason: why, requestedById: user.id } });
  const admins = (await prisma.user.findMany({ where: { role: "ADMIN", active: true }, select: { id: true } })).map((a) => a.id);
  await notifyUsers(admins.length ? admins : await opsUserIds(), { actorId: user.id, kind: "EDIT_REQUEST", title: `${user.name} pidió eliminar una revisión`, body: label, link: "/eliminaciones" });
  refresh();
  return { ok: true };
}
