import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mailer";
import { readLogo311 } from "@/lib/branding";
import { getBaseUrl } from "@/lib/base-url";
import { tareaAsignadaEmail, tareasResumenEmail } from "@/lib/email-templates";
import { notifyUsers } from "@/lib/notifications";
import { formatMx } from "@/lib/tasks-shared";

export type AnnounceItem = { id: string; title: string; clientName: string; projectName: string; dueAt: Date; assigneeIds: string[] };

/**
 * Avisa a las personas asignadas de varias tareas a la vez: a cada persona le llega UN solo aviso (campanita, navegador y correo).
 * Si le tocó una sola tarea, el aviso es el de siempre; si le tocaron varias, es un resumen («Tienes 7 tareas nuevas»).
 * Así una carga en lote o varias tareas programadas el mismo día no saturan los correos ni el hosting. Nunca lanza error.
 */
export async function announceTasksGrouped(items: AnnounceItem[], opts: { actorId: string | null; byName: string }): Promise<void> {
  const ids = [...new Set(items.flatMap((i) => i.assigneeIds))];
  if (ids.length === 0) return;
  try {
    const [people, base, logo] = await Promise.all([
      prisma.user.findMany({ where: { id: { in: ids }, active: true }, select: { id: true, email: true } }),
      getBaseUrl(),
      readLogo311(),
    ]);
    const inline = logo ? [{ cid: "logo311", content: logo.data, contentType: logo.contentType, filename: `logo.${logo.format}` }] : undefined;
    for (const person of people) {
      const mine = items.filter((i) => i.assigneeIds.includes(person.id));
      if (mine.length === 0) continue;
      try {
        if (mine.length === 1) {
          const t = mine[0];
          await notifyUsers([person.id], { actorId: opts.actorId ?? undefined, kind: "TASK_ASSIGNED", title: `Nueva tarea: ${t.title}`, body: `${t.clientName} · ${t.projectName} — entrega ${formatMx(t.dueAt)}`, link: `/tareas?tarea=${t.id}` });
          await sendMail({ to: [person.email], ...tareaAsignadaEmail({ title: t.title, clientName: t.clientName, projectName: t.projectName, due: formatMx(t.dueAt), byName: opts.byName, link: `${base}/tareas?tarea=${t.id}`, withLogo: !!logo }), inline });
        } else {
          const first = mine.slice(0, 3).map((t) => t.title).join(" · ");
          await notifyUsers([person.id], { actorId: opts.actorId ?? undefined, kind: "TASK_ASSIGNED", title: `Tienes ${mine.length} tareas nuevas`, body: mine.length > 3 ? `${first} y ${mine.length - 3} más` : first, link: "/tareas" });
          await sendMail({
            to: [person.email],
            ...tareasResumenEmail({ count: mine.length, items: mine.map((t) => ({ title: t.title, clientName: t.clientName, projectName: t.projectName, due: formatMx(t.dueAt) })), byName: opts.byName, link: `${base}/tareas`, withLogo: !!logo }),
            inline,
          });
        }
      } catch (e) {
        console.error("[avisos de tareas] no se pudo avisar a una persona:", e);
      }
    }
  } catch (e) {
    console.error("[avisos de tareas] error general:", e);
  }
}
