"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const MAX_PER_PATH = 20;
const clean = (path: string) => (/^\/[a-z0-9/_-]{0,118}$/i.test(path) ? path : null);
/** Solo se guardan filtros en formato de dirección; se quitan el orden y las páginas no, el orden sí se conserva. */
const cleanQuery = (q: string) => {
  const p = new URLSearchParams(q.replace(/^\?/, ""));
  return p.toString().slice(0, 500);
};

export async function saveView(path: string, name: string, query: string): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Tu sesión terminó. Vuelve a entrar." };
  const p = clean(path);
  const n = name.trim().slice(0, 60);
  const q = cleanQuery(query);
  if (!p) return { ok: false, error: "Pantalla no válida." };
  if (!n) return { ok: false, error: "Escribe un nombre para la vista." };
  if (!q) return { ok: false, error: "Primero aplica algún filtro para poder guardarlo." };
  const count = await prisma.savedView.count({ where: { userId: user.id, path: p } });
  if (count >= MAX_PER_PATH) return { ok: false, error: `Ya tienes ${MAX_PER_PATH} vistas en esta pantalla. Borra alguna para guardar otra.` };
  const row = await prisma.savedView.create({ data: { userId: user.id, path: p, name: n, query: q } });
  return { ok: true, id: row.id };
}

export async function deleteView(id: string): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false };
  await prisma.savedView.deleteMany({ where: { id, userId: user.id } }); // solo borra las propias
  return { ok: true };
}
