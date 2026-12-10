import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getBaseUrl } from "@/lib/base-url";
import { getPass, grantPass } from "@/lib/review-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Enlace directo que se manda por correo o WhatsApp: da el pase de esa revisión y abre la pantalla de revisión. */
export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const base = await getBaseUrl();
  const review = /^[A-Za-z0-9_-]{20,64}$/.test(token) ? await prisma.review.findFirst({ where: { accessToken: token, status: { not: "BORRADOR" } }, select: { id: true, accessToken: true } }) : null;
  if (!review) return NextResponse.redirect(`${base}/r`);
  const prev = await getPass(review.id);
  await grantPass(review, prev?.name ?? null);
  return NextResponse.redirect(`${base}/r/ver/${review.id}`);
}
