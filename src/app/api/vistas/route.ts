import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Vistas guardadas de la persona que entró, para una pantalla (?path=/facturas). */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json([], { status: 401 });
  const path = new URL(req.url).searchParams.get("path") ?? "";
  if (!/^\/[a-z0-9/_-]{0,118}$/i.test(path)) return Response.json([]);
  const rows = await prisma.savedView.findMany({ where: { userId: user.id, path }, orderBy: { createdAt: "asc" }, select: { id: true, name: true, query: true } });
  return Response.json(rows);
}
