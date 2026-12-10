"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { clearFails, clientIp, getPass, grantPass, isLocked, LOCK_TEXT, recordFail, regenerateReviewAccess } from "@/lib/review-access";
import { isEmail } from "@/lib/emails";

type State = { error?: string } | undefined;

/** Página pública /r: el cliente escribe el código de 4 números de su revisión. */
export async function enterCode(_p: State, fd: FormData): Promise<State> {
  const code = String(fd.get("code") ?? "").replace(/\s/g, "");
  if (!/^\d{4}$/.test(code)) return { error: "El código son 4 números" };
  const ip = await clientIp();
  if (await isLocked(ip)) return { error: LOCK_TEXT };
  const review = await prisma.review.findFirst({ where: { accessCode: code, status: { not: "BORRADOR" } }, select: { id: true, accessToken: true } });
  if (!review) {
    await recordFail(ip);
    return { error: (await isLocked(ip)) ? LOCK_TEXT : "Ese código no es válido. Revísalo o pídenos que te lo mandemos de nuevo." };
  }
  await clearFails(ip);
  const prev = await getPass(review.id);
  await grantPass(review, prev?.name ?? null);
  redirect(`/r/ver/${review.id}`);
}

/** El cliente escribe su nombre (y, si quiere, su correo) para que quede registrado quién aprueba. */
export async function setReviewerName(reviewId: string, name: string, email: string): Promise<{ error?: string; ok?: boolean }> {
  const pass = await getPass(reviewId);
  if (!pass) return { error: "Tu acceso ya no es válido. Vuelve a entrar con tu código." };
  const n = name.replace(/\s+/g, " ").trim();
  if (n.length < 2) return { error: "Escribe tu nombre" };
  if (n.length > 80) return { error: "El nombre es demasiado largo" };
  const e = email.trim().toLowerCase();
  if (e && !isEmail(e)) return { error: "Revisa el correo (es opcional)" };
  await grantPass(pass.review, n);
  await prisma.review.update({ where: { id: reviewId }, data: { reviewerName: n, reviewerEmail: e || null } });
  return { ok: true };
}

/** Equipo: genera un código y una clave nuevos (los anteriores dejan de servir). */
export async function regenerateCode(reviewId: string): Promise<{ error?: string; ok?: boolean }> {
  await requireUser(["ADMIN", "EDITOR", "PROJECT_311"]);
  if (!/^[0-9a-f-]{36}$/i.test(reviewId)) return { error: "Revisión no encontrada" };
  await regenerateReviewAccess(reviewId);
  revalidatePath(`/revisiones/${reviewId}`);
  revalidatePath("/revisiones");
  return { ok: true };
}
