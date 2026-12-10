"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { STAFF_ROLES } from "@/lib/roles";
import { todayMx } from "@/lib/finance";
import { notifyUsers } from "@/lib/notifications";

type Res = { error?: string; ok?: boolean };
const MAX = 280;

/** Deja un mensaje a un compañero que cumple años hoy (solo equipo interno; nunca a uno mismo). */
export async function leaveBirthdayMessage(toUserId: string, body: string): Promise<Res> {
  const me = await requireUser(STAFF_ROLES);
  const text = body.replace(/\s+/g, " ").trim();
  if (text.length < 2) return { error: "Escribe tu mensaje" };
  if (text.length > MAX) return { error: `El mensaje no puede pasar de ${MAX} caracteres` };
  if (!/^[0-9a-f-]{36}$/i.test(toUserId) || toUserId === me.id) return { error: "No puedes dejarte un mensaje a ti" };
  const today = todayMx();
  const to = await prisma.user.findFirst({ where: { id: toUserId, active: true, role: { in: [...STAFF_ROLES] }, birthday: today.slice(5) }, select: { id: true } });
  if (!to) return { error: "Hoy no es su cumpleaños" };
  const year = Number(today.slice(0, 4));
  if ((await prisma.birthdayMessage.count({ where: { toUserId, fromUserId: me.id, year } })) >= 3) return { error: "Ya dejaste varios mensajes. ¡Gracias!" };
  await prisma.birthdayMessage.create({ data: { toUserId, fromUserId: me.id, year, body: text } });
  await notifyUsers([toUserId], { actorId: me.id, kind: "BIRTHDAY_MESSAGE", title: `${me.name} te dejó un mensaje de cumpleaños`, body: text.slice(0, 120), link: "/perfil" });
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Solo su autor o el Administrador borra un mensaje. */
export async function deleteBirthdayMessage(id: string): Promise<Res> {
  const me = await requireUser(STAFF_ROLES);
  const m = /^[0-9a-f-]{36}$/i.test(id) ? await prisma.birthdayMessage.findUnique({ where: { id } }) : null;
  if (!m) return { error: "El mensaje ya no existe" };
  if (m.fromUserId !== me.id && me.role !== "ADMIN") return { error: "Solo quien lo escribió o el Administrador puede borrarlo" };
  await prisma.birthdayMessage.delete({ where: { id } });
  revalidatePath("/", "layout");
  return { ok: true };
}
