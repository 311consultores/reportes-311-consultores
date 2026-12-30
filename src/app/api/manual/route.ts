import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { manualsFor, MANUALS } from "@/lib/manuals";

export const runtime = "nodejs";

/** Descarga del manual de uso en PDF. Solo con sesión iniciada y solo los manuales que corresponden al rol. */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Inicia sesión para descargar el manual" }, { status: 401 });
  const tipo = new URL(req.url).searchParams.get("tipo") ?? "";
  const m = MANUALS.find((x) => x.id === tipo);
  if (!m || !manualsFor(user.role).some((x) => x.id === tipo)) return NextResponse.json({ error: "Ese manual no está disponible para tu perfil" }, { status: 403 });
  const candidates = [path.join(process.cwd(), "manuales", m.file), path.join(process.cwd(), "manual", m.file)];
  const file = candidates.find((p) => fs.existsSync(p));
  if (!file) return NextResponse.json({ error: "El manual todavía no está disponible en este servidor. Avisa al administrador." }, { status: 404 });
  return new NextResponse(new Uint8Array(fs.readFileSync(file)), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${m.file}"`, "Cache-Control": "private, max-age=300" },
  });
}
