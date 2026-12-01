"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { splitEmails, uniqueEmails } from "@/lib/emails";
import { validateLogo, storeLogo, replaceClientLogo } from "@/lib/branding";

type State = { error?: string; ok?: boolean } | undefined;

const validEmails = (l: string[]) => l.every((e) => z.string().email().safeParse(e).success);
const emailList = z
  .string()
  .transform((s) => uniqueEmails(splitEmails(s)))
  .refine((l) => l.length > 0 && validEmails(l), { message: "Agrega al menos un correo válido" })
  .transform((l) => l.join(","));
/** Igual, pero se permite dejarlo vacío (correos del proyecto). */
const optionalEmailList = z
  .string()
  .transform((s) => uniqueEmails(splitEmails(s)))
  .refine(validEmails, { message: "Hay un correo inválido" })
  .transform((l) => l.join(","));

function fail(e: z.ZodError): State {
  return { error: e.issues[0]?.message ?? "Datos inválidos" };
}

export async function createClient(_p: State, fd: FormData): Promise<State> {
  await requireUser(["ADMIN", "EDITOR"]);
  const parsed = z
    .object({
      companyName: z.string().trim().min(2, "Nombre requerido"),
      folioPrefix: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[A-Z0-9]{2,6}$/, "Prefijo: 2 a 6 letras/números"),
      mainEmails: emailList,
    })
    .safeParse(Object.fromEntries(fd));
  if (!parsed.success) return fail(parsed.error);

  const exists = await prisma.client.findUnique({
    where: { folioPrefix: parsed.data.folioPrefix },
    select: { companyName: true },
  });
  if (exists) {
    return {
      error: `El prefijo ${parsed.data.folioPrefix} ya lo usa «${exists.companyName}». Ajústalo manualmente (por ejemplo, otra combinación de letras).`,
    };
  }

  // Logo opcional (PNG o JPG, máx. 2 MB)
  let logoKey: string | undefined;
  const file = fd.get("logo");
  if (file instanceof File && file.size > 0) {
    const v = await validateLogo(file);
    if (!v.ok) return { error: v.error };
    logoKey = await storeLogo("client", v);
  }

  await prisma.client.create({ data: { ...parsed.data, ...(logoKey ? { logoUrl: logoKey } : {}) } });
  revalidatePath("/clientes");
  return { ok: true };
}

export async function updateClientLogo(_p: State, fd: FormData): Promise<State> {
  await requireUser(["ADMIN", "EDITOR"]);
  const clientId = z.string().uuid().safeParse(fd.get("clientId"));
  const file = fd.get("logo");
  if (!clientId.success || !(file instanceof File) || file.size === 0) return { error: "Selecciona una imagen PNG o JPG" };
  const v = await validateLogo(file);
  if (!v.ok) return { error: v.error };
  await replaceClientLogo(clientId.data, v);
  revalidatePath("/clientes");
  return { ok: true };
}

export type ProjectInfo = { id: string; projectName: string; projectEmails: string; responsibleName: string; responsibleLastName: string };

/** Crea (sin id) o edita (con id) un proyecto desde «Nuevo reporte» o desde la ficha del cliente. Admin y Editor. El responsable es opcional. */
export async function saveProject(input: {
  id?: string; clientId: string; projectName: string; projectEmails: string; responsibleName?: string; responsibleLastName?: string;
}): Promise<{ error?: string; project?: ProjectInfo }> {
  await requireUser(["ADMIN", "EDITOR"]);
  const parsed = z
    .object({
      id: z.string().uuid().optional(),
      clientId: z.string().uuid(),
      projectName: z.string().trim().min(2, "Escribe el nombre del proyecto").max(191, "El nombre del proyecto es demasiado largo"),
      projectEmails: optionalEmailList,
      responsibleName: z.string().trim().max(120).optional(),
      responsibleLastName: z.string().trim().max(120).optional(),
    })
    .safeParse(input);
  if (!parsed.success) return { error: fail(parsed.error)?.error };
  const d = parsed.data;

  const same = await prisma.project.findMany({ where: { clientId: d.clientId }, select: { id: true, projectName: true } });
  if (same.some((p) => p.id !== d.id && p.projectName.trim().toLowerCase() === d.projectName.toLowerCase())) {
    return { error: "Este cliente ya tiene un proyecto con ese nombre" };
  }
  const data = { projectName: d.projectName, projectEmails: d.projectEmails, responsibleName: d.responsibleName || null, responsibleLastName: d.responsibleLastName || null };
  let saved;
  if (d.id) {
    if (!same.some((p) => p.id === d.id)) return { error: "El proyecto no pertenece a este cliente" };
    saved = await prisma.project.update({ where: { id: d.id }, data });
  } else {
    saved = await prisma.project.create({ data: { clientId: d.clientId, ...data } });
  }
  revalidatePath("/clientes");
  revalidatePath("/reportes/nuevo");
  return {
    project: { id: saved.id, projectName: saved.projectName, projectEmails: saved.projectEmails, responsibleName: saved.responsibleName ?? "", responsibleLastName: saved.responsibleLastName ?? "" },
  };
}

export async function createProject(_p: State, fd: FormData): Promise<State> {
  await requireUser(["ADMIN", "EDITOR"]);
  const parsed = z
    .object({
      clientId: z.string().uuid(),
      projectName: z.string().trim().min(2, "Nombre del proyecto requerido"),
      projectEmails: optionalEmailList,
      responsibleName: z.string().trim().min(2, "Escribe el nombre del responsable del proyecto").max(120),
      responsibleLastName: z.string().trim().min(2, "Escribe el apellido del responsable del proyecto").max(120),
    })
    .safeParse(Object.fromEntries(fd));
  if (!parsed.success) return fail(parsed.error);

  await prisma.project.create({ data: parsed.data });
  revalidatePath("/clientes");
  return { ok: true };
}

/**
 * Piloto del nuevo panel de Revisiones (Evolutivo 23): activa o desactiva el nuevo diseño para un cliente. Solo Admin y Editor.
 * Los clientes con la casilla marcada ven el nuevo vocabulario, la tarjeta de inicio, la guía y los correos nuevos; los demás, todo como siempre.
 */
export async function setClientReviewUx(clientId: string, enabled: boolean): Promise<{ error?: string; ok?: boolean }> {
  await requireUser(["ADMIN", "EDITOR"]);
  if (!/^[0-9a-f-]{36}$/i.test(clientId)) return { error: "Cliente no válido" };
  const r = await prisma.client.updateMany({ where: { id: clientId }, data: { newReviewUx: !!enabled } });
  if (!r.count) return { error: "El cliente no existe" };
  revalidatePath("/clientes");
  revalidatePath("/revisiones");
  return { ok: true };
}
