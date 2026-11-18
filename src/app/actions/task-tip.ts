"use server";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { isTaskManager, STAFF_ROLES } from "@/lib/roles";
import { isPublished } from "@/lib/task-visibility";
import { getNewsPool } from "@/lib/tech-news";
import { GODINEZ_JOKES, isTipKind, pickRandom, STRESS_TIPS, type TipKind } from "@/lib/task-tips";

export type TaskTip = { kind: TipKind; text: string; url: string | null };

/**
 * La frase de la tarea. Se asigna UNA sola vez (la primera vez que alguien abre la tarea) y queda guardada: no cambia al volver a abrirla.
 * Le toca al azar una categoría (consejo anti-estrés, noticia de diseño/IA/tecnología o chiste godínez), con igual probabilidad.
 * Si le tocó «noticia» y no hay noticias disponibles, se le asigna un consejo o un chiste.
 */
export async function assignTaskTip(taskId: string): Promise<TaskTip | null> {
  const user = await requireUser(STAFF_ROLES);
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { id: true, status: true, publishAt: true, tipKind: true, tipText: true, tipUrl: true, assignees: { select: { userId: true } } },
  });
  if (!task) return null;
  if (!isTaskManager(user.role) && (!task.assignees.some((a) => a.userId === user.id) || !isPublished(task) || task.status === "BORRADOR")) return null;
  if (isTipKind(task.tipKind) && task.tipText) return { kind: task.tipKind, text: task.tipText, url: task.tipUrl };

  let kind: TipKind = pickRandom<TipKind>(["CONSEJO", "NOTICIA", "CHISTE"]);
  let text = "";
  let url: string | null = null;
  if (kind === "NOTICIA") {
    const news = await getNewsPool();
    if (news.length) {
      const n = pickRandom(news);
      text = n.title;
      url = n.url;
    } else {
      kind = pickRandom<TipKind>(["CONSEJO", "CHISTE"]); // sin noticias disponibles
    }
  }
  if (kind === "CONSEJO") text = pickRandom(STRESS_TIPS);
  if (kind === "CHISTE") text = pickRandom(GODINEZ_JOKES);

  // Solo se guarda si todavía no tenía (si dos personas la abren a la vez, gana la primera)
  await prisma.task.updateMany({ where: { id: taskId, tipKind: null }, data: { tipKind: kind, tipText: text.slice(0, 400), tipUrl: url?.slice(0, 600) ?? null } });
  const saved = await prisma.task.findUnique({ where: { id: taskId }, select: { tipKind: true, tipText: true, tipUrl: true } });
  return saved && isTipKind(saved.tipKind) && saved.tipText ? { kind: saved.tipKind, text: saved.tipText, url: saved.tipUrl } : { kind, text, url };
}
