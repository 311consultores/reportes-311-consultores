import "server-only";
import { randomBytes, randomInt } from "crypto";
import { cookies, headers } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";
import { getBaseUrl } from "@/lib/base-url";

/** Evolutivo 28: el cliente entra a una revisión con un código de 4 números (o con un enlace que trae una clave larga). */
const MAX_AGE = 60 * 60 * 24 * 90;
const LOCK_AFTER = 5; // intentos fallidos seguidos
const LOCK_MINUTES = 15;

const secret = () => {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error("AUTH_SECRET no está definido o es demasiado corto");
  return new TextEncoder().encode(s);
};

export const newToken = () => randomBytes(24).toString("base64url");

/** Un código de 4 números que ninguna otra revisión tenga. */
async function freeCode(): Promise<string> {
  for (let i = 0; i < 200; i++) {
    const code = String(randomInt(0, 10000)).padStart(4, "0");
    if ((await prisma.review.count({ where: { accessCode: code } })) === 0) return code;
  }
  throw new Error("No hay códigos libres");
}

/** Da código y clave a una revisión que todavía no los tiene (borradores incluidos). Devuelve la revisión con ambos. */
export async function ensureReviewAccess(id: string): Promise<{ accessCode: string; accessToken: string }> {
  const r = await prisma.review.findUniqueOrThrow({ where: { id }, select: { accessCode: true, accessToken: true } });
  if (r.accessCode && r.accessToken) return { accessCode: r.accessCode, accessToken: r.accessToken };
  const data = { accessCode: r.accessCode ?? (await freeCode()), accessToken: r.accessToken ?? newToken() };
  await prisma.review.update({ where: { id }, data });
  return data;
}

/** Las revisiones que ya existían (o se crearon sin código) reciben el suyo la primera vez que alguien del equipo abre Revisiones. */
export async function ensureAllReviewAccess() {
  const missing = await prisma.review.findMany({ where: { OR: [{ accessCode: null }, { accessToken: null }] }, select: { id: true }, take: 300 });
  for (const m of missing) await ensureReviewAccess(m.id);
}

/** Cambia el código y la clave: el anterior deja de servir. */
export async function regenerateReviewAccess(id: string) {
  await prisma.review.update({ where: { id }, data: { accessCode: await freeCode(), accessToken: newToken() } });
}

/** Enlace directo que se manda al cliente (correo o WhatsApp). */
export async function reviewLink(id: string): Promise<string> {
  const { accessToken } = await ensureReviewAccess(id);
  return `${await getBaseUrl()}/r/t/${accessToken}`;
}

// ---- Pase del cliente (cookie por revisión) ----
const cookieName = (reviewId: string) => `rv_${reviewId.replaceAll("-", "")}`;

export async function grantPass(review: { id: string; accessToken: string | null }, name?: string | null) {
  if (!review.accessToken) return;
  const token = await new SignJWT({ rid: review.id, tok: review.accessToken, ...(name ? { name } : {}) })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(cookieName(review.id), token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE });
}

/** La revisión a la que el visitante tiene pase vigente (no borrador, y con la misma clave que hoy tiene la revisión). */
export async function getPass(reviewId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(reviewId)) return null;
  const raw = (await cookies()).get(cookieName(reviewId))?.value;
  if (!raw) return null;
  try {
    const { payload } = await jwtVerify(raw, secret());
    const review = await prisma.review.findFirst({ where: { id: reviewId, accessToken: String(payload.tok), status: { not: "BORRADOR" } } });
    if (!review || payload.rid !== reviewId) return null;
    return { review, name: typeof payload.name === "string" ? payload.name : null };
  } catch {
    return null;
  }
}

/** Quien actúa como cliente en una acción: exige pase y nombre. */
export async function clientActor(reviewId: string) {
  const pass = await getPass(reviewId);
  if (!pass) throw new Error("Tu acceso ya no es válido. Vuelve a entrar con el código de tu revisión.");
  if (!pass.name) throw new Error("Primero escribe tu nombre.");
  return { review: pass.review, name: pass.name };
}

// ---- Bloqueo por intentos fallidos ----
export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "desconocida").trim().slice(0, 64);
}
const since = () => new Date(Date.now() - LOCK_MINUTES * 60_000);
export async function isLocked(ip: string) {
  return (await prisma.reviewAccessAttempt.count({ where: { ip, createdAt: { gte: since() } } })) >= LOCK_AFTER;
}
export async function recordFail(ip: string) {
  await prisma.reviewAccessAttempt.create({ data: { ip } });
  await prisma.reviewAccessAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 24 * 3600_000) } } });
}
export const clearFails = (ip: string) => prisma.reviewAccessAttempt.deleteMany({ where: { ip } });
export const LOCK_TEXT = `Demasiados intentos. Espera ${LOCK_MINUTES} minutos e inténtalo de nuevo, o pídenos tu enlace directo.`;
