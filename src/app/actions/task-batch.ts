"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ASSIGNABLE_ROLES, TASK_MANAGER_ROLES } from "@/lib/roles";
import { parseMxInput } from "@/lib/tasks-shared";
import { announceTasksGrouped, type AnnounceItem } from "@/lib/task-notify";
import { BATCH_MAX, parseResource, textToHtml } from "@/lib/task-batch";

/** Una fila ya revisada en la vista previa. Las fechas viajan como «AAAA-MM-DDTHH:mm» (hora de México). */
export type BatchRowInput = {
  title: string;
  clientId: string;
  projectId: string;
  areaId: string;
  assigneeIds: string[];
  due: string;
  description: string;
  resources: string[]; // las 5 celdas de recurso, tal como se escribieron
  publishAt: string | null; // solo en PENDIENTE: cuándo aparece (vacío = aparece ya)
};

export type BatchResult = { error?: string; created?: number; scheduled?: number; failed?: { row: number; title: string; error: string }[] };

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Crea tareas en lote desde la vista previa (Admin, Editor y PROJECT 311). Cada fila se vuelve a validar en el servidor.
 * Nunca crea clientes, proyectos, áreas ni personas. Las tareas nacen en PENDIENTE o en BORRADORES (los borradores no se programan).
 * Se crean una por una: si una falla, las demás se crean igual y se informa cuáles no.
 * Las personas reciben UN solo aviso resumen por todas las tareas que les tocan ahora (las programadas avisan cuando aparecen).
 */
export async function createTasksBatch(input: { status: "PENDIENTE" | "BORRADOR"; rows: BatchRowInput[] }): Promise<BatchResult> {
  const user = await requireUser(TASK_MANAGER_ROLES);
  const draft = input.status === "BORRADOR";
  if (input.status !== "PENDIENTE" && input.status !== "BORRADOR") return { error: "Elige si las tareas nacen en Pendiente o en Borradores" };
  const rows = Array.isArray(input.rows) ? input.rows : [];
  if (rows.length === 0) return { error: "No hay tareas para importar" };
  if (rows.length > BATCH_MAX) return { error: `El máximo por carga es de ${BATCH_MAX} tareas` };

  // Catálogos reales: solo se elige entre lo que ya existe
  const [projects, areas, people] = await Promise.all([
    prisma.project.findMany({ where: { id: { in: [...new Set(rows.map((r) => r.projectId).filter((x) => UUID.test(x)))] } }, select: { id: true, clientId: true, projectName: true, client: { select: { companyName: true } } } }),
    prisma.area.findMany({ where: { active: true }, select: { id: true } }),
    prisma.user.findMany({ where: { role: { in: ASSIGNABLE_ROLES }, active: true }, select: { id: true } }),
  ]);
  const projectById = new Map(projects.map((p) => [p.id, p]));
  const areaIds = new Set(areas.map((a) => a.id));
  const peopleIds = new Set(people.map((p) => p.id));

  const failed: NonNullable<BatchResult["failed"]> = [];
  const announce: AnnounceItem[] = [];
  let created = 0;
  let scheduled = 0;
  const now = Date.now();

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const fail = (error: string) => failed.push({ row: i + 1, title: String(r?.title ?? "").slice(0, 80), error });
    try {
      const title = String(r.title ?? "").trim().slice(0, 191);
      if (title.length < 2) { fail("Falta el nombre de la tarea"); continue; }
      const project = UUID.test(r.projectId ?? "") ? projectById.get(r.projectId) : undefined;
      if (!project || project.clientId !== r.clientId) { fail("El cliente o el proyecto no existen o no coinciden"); continue; }
      const dueAt = parseMxInput(String(r.due ?? ""));
      if (!dueAt) { fail("La fecha y hora de entrega no son válidas"); continue; }

      const areaId = UUID.test(r.areaId ?? "") ? r.areaId : "";
      if (areaId && !areaIds.has(areaId)) { fail("El área no existe o está desactivada"); continue; }
      if (!draft && !areaId) { fail("Falta el área"); continue; }
      const assigneeIds = [...new Set((r.assigneeIds ?? []).filter((id) => UUID.test(id)))];
      if (assigneeIds.some((id) => !peopleIds.has(id))) { fail("Hay una persona que no existe o ya no está activa"); continue; }
      if (!draft && assigneeIds.length === 0) { fail("Falta asignar al menos a una persona"); continue; }

      // Recursos: hasta 5, enlace o «Título | enlace»
      const resources: { title: string; url: string }[] = [];
      let resErr = "";
      (r.resources ?? []).slice(0, 5).forEach((cell, k) => {
        if (resErr) return;
        const p = parseResource(String(cell ?? ""), k + 1);
        if (p && "error" in p) resErr = p.error;
        else if (p) resources.push(p);
      });
      if (resErr) { fail(resErr); continue; }

      // Programar la aparición: solo PENDIENTE; una fecha pasada o inmediata equivale a «aparece ya»
      let publishAt: Date | null = null;
      if (!draft && r.publishAt) {
        const p = parseMxInput(String(r.publishAt));
        if (!p) { fail("La fecha de aparición no es válida"); continue; }
        if (p.getTime() > now + 60_000) {
          if (p.getTime() >= dueAt.getTime()) { fail("La tarea debe aparecer antes de su fecha de entrega"); continue; }
          publishAt = p;
        }
      }

      const task = await prisma.task.create({
        data: {
          clientId: project.clientId, projectId: project.id, areaId: areaId || null, title, descriptionHtml: textToHtml(String(r.description ?? "")),
          dueAt, publishAt, status: draft ? "BORRADOR" : "PENDIENTE", createdById: user.id,
          assignees: { create: assigneeIds.map((userId) => ({ userId })) },
          resources: { create: resources.map((x, position) => ({ ...x, position })) },
          events: { create: { userId: user.id, kind: "CREATED", note: draft ? "Creada en lote · guardada como borrador" : publishAt ? "Creada en lote · programada" : "Creada en lote" } },
        },
        select: { id: true },
      });
      created++;
      if (publishAt) scheduled++;
      else if (!draft) announce.push({ id: task.id, title, clientName: project.client.companyName, projectName: project.projectName, dueAt, assigneeIds });
    } catch (e) {
      console.error("[tareas en lote] no se pudo crear una fila:", e);
      fail("No se pudo guardar esta fila");
    }
  }

  // Un solo aviso (resumen) por persona; las programadas avisan solas cuando aparecen (cron)
  if (announce.length) await announceTasksGrouped(announce, { actorId: user.id, byName: user.name });
  revalidatePath("/tareas");
  return { created, scheduled, failed };
}

/**
 * Avisa de tareas que ya existen con el mismo nombre en el mismo proyecto (no bloquea). Devuelve las llaves «proyecto|nombre» repetidas.
 */
export async function findBatchDuplicates(pairs: { projectId: string; title: string }[]): Promise<string[]> {
  await requireUser(TASK_MANAGER_ROLES);
  const valid = (pairs ?? []).filter((p) => UUID.test(p.projectId) && p.title.trim().length >= 2).slice(0, BATCH_MAX);
  if (valid.length === 0) return [];
  const found = await prisma.task.findMany({
    where: { OR: valid.map((p) => ({ projectId: p.projectId, title: p.title.trim().slice(0, 191) })) },
    select: { projectId: true, title: true },
    take: 500,
  });
  return [...new Set(found.map((f) => `${f.projectId}|${f.title.trim().toLowerCase()}`))];
}
