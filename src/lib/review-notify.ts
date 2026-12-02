import { prisma } from "@/lib/prisma";
import { notifyUsers } from "@/lib/notifications";
import { addDaysIso, isoDate, todayMx } from "@/lib/finance";
import { daysLeftText } from "@/lib/review-words";

/** Personas activas del cliente (las que entran al portal a revisar). */
export async function clientUserIds(clientId: string): Promise<string[]> {
  const rows = await prisma.clientUser.findMany({ where: { clientId, user: { active: true } }, select: { userId: true } });
  return rows.map((r) => r.userId);
}

/** Avisa dentro del portal a los usuarios del cliente (solo clientes del piloto). */
export async function notifyClientPeople(clientId: string, n: { kind: string; title: string; body?: string | null; link: string }) {
  try {
    await notifyUsers(await clientUserIds(clientId), n);
  } catch (e) {
    console.error("[revisiones] no se pudo avisar dentro del portal al cliente:", e);
  }
}

/**
 * Recordatorio dentro del portal: cuando falta 2 días o menos para la fecha límite de una revisión publicada,
 * se avisa una vez al día a quien entra. No usa procesos programados: se genera al entrar al portal.
 */
export async function ensureReviewReminders(userId: string, clientIds: string[]) {
  try {
    const today = todayMx();
    const reviews = await prisma.review.findMany({
      where: { clientId: { in: clientIds }, status: "PUBLICADA", respondBy: { not: null, lte: new Date(`${addDaysIso(today, 2)}T00:00:00.000Z`) }, client: { newReviewUx: true } },
      select: { id: true, title: true, respondBy: true },
    });
    if (reviews.length === 0) return;
    const startOfDay = new Date(`${today}T00:00:00-06:00`);
    const links = reviews.map((r) => `/revisiones/${r.id}`);
    const already = await prisma.notification.findMany({ where: { userId, kind: "REVIEW_REMINDER", link: { in: links }, createdAt: { gte: startOfDay } }, select: { link: true } });
    const done = new Set(already.map((a) => a.link));
    for (const r of reviews) {
      const link = `/revisiones/${r.id}`;
      if (done.has(link) || !r.respondBy) continue;
      const left = daysLeftText(isoDate(r.respondBy), today).text;
      await prisma.notification.create({ data: { userId, kind: "REVIEW_REMINDER", title: `Recordatorio: «${r.title}» ${left}`.slice(0, 191), body: "Te faltan publicaciones por revisar.", link } });
    }
  } catch (e) {
    console.error("[revisiones] no se pudo generar el recordatorio:", e);
  }
}
