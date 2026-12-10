"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { STAFF_ROLES } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import { validateLogo, replaceLogo311, setSetting } from "@/lib/branding";
import { whatsappLink, WHATSAPP_KEY } from "@/lib/review-help";

type State = { error?: string; ok?: boolean } | undefined;

/** Configuración (solo Admin): logo de 311 CONSULTORES. */
export async function uploadLogo311(_p: State, fd: FormData): Promise<State> {
  await requireUser(["ADMIN"]);
  const file = fd.get("logo");
  if (!(file instanceof File) || file.size === 0) return { error: "Selecciona una imagen PNG o JPG" };
  const v = await validateLogo(file);
  if (!v.ok) return { error: v.error };
  await replaceLogo311(v);
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Modo claro/oscuro del usuario (Admin, Editor y TEAM 311). El rol Cliente siempre usa claro. */
export async function setTheme(theme: "light" | "dark") {
  const user = await requireUser(STAFF_ROLES);
  if (theme !== "light" && theme !== "dark") return;
  await prisma.user.update({ where: { id: user.id }, data: { theme } });
}

/** Configuración (solo Admin): número o enlace de grupo de WhatsApp para el botón «¿Dudas? Escríbenos» del cliente. Vacío = el botón no aparece. */
export async function saveReviewsWhatsapp(_p: State, fd: FormData): Promise<State> {
  await requireUser(["ADMIN"]);
  const v = String(fd.get("whatsapp") ?? "").trim().slice(0, 300);
  if (v && !whatsappLink(v)) return { error: "Escribe un número de 10 dígitos (con o sin lada de país) o un enlace de WhatsApp (https://chat.whatsapp.com/… o https://wa.me/…)" };
  await setSetting(WHATSAPP_KEY, v);
  revalidatePath("/configuracion");
  revalidatePath("/revisiones", "layout");
  return { ok: true };
}

