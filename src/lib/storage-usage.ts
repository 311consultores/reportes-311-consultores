import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { localSize, usesLocalStorage } from "@/lib/storage";
import { pickCurrent } from "@/lib/reviews";

export type ModuleUsage = { name: string; files: number; bytes: number };
export type ReviewUsage = { id: string; title: string; client: string; status: string; bytes: number; oldBytes: number; oldFiles: number; files: number };

/** Tamaños de varios archivos, de a 40 para no saturar el disco. */
async function sizes(keys: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  for (let i = 0; i < keys.length; i += 40) {
    await Promise.all(keys.slice(i, i + 40).map(async (k) => { const s = await localSize(k); if (s != null) out.set(k, s); }));
  }
  return out;
}

/** Cuánto ocupan los archivos por módulo y las revisiones más pesadas. Solo con almacenamiento en disco (con S3 no se mide aquí). */
export async function storageUsage() {
  if (!usesLocalStorage()) return null;
  const [assets, evidences, attachments, invoiceFiles, reimb] = await Promise.all([
    prisma.reviewAsset.findMany({ select: { key: true, version: true, format: true, slideId: true, slide: { select: { artVersion: true, review: { select: { id: true, title: true, status: true, client: { select: { companyName: true } } } } } } } }),
    prisma.taskEvidence.findMany({ select: { url: true } }),
    prisma.taskAttachment.aggregate({ _sum: { size: true }, _count: true }),
    prisma.invoiceFile.aggregate({ _sum: { size: true }, _count: true }),
    prisma.reimbursement.findMany({ where: { receiptKey: { not: null } }, select: { receiptKey: true } }),
  ]);
  const sz = await sizes([...assets.map((a) => a.key), ...evidences.map((e) => e.url), ...reimb.map((r) => r.receiptKey!)]);
  const sum = (keys: string[]) => keys.reduce((s, k) => s + (sz.get(k) ?? 0), 0);

  // Por revisión: lo vigente y lo que son versiones anteriores
  const bySlide = new Map<string, typeof assets>();
  for (const a of assets) bySlide.set(a.slideId, [...(bySlide.get(a.slideId) ?? []), a]);
  const reviews = new Map<string, ReviewUsage>();
  for (const list of bySlide.values()) {
    const keep = new Set(pickCurrent(list, list[0].slide.artVersion).map((a) => a.key));
    const r = list[0].slide.review;
    const u = reviews.get(r.id) ?? { id: r.id, title: r.title, client: r.client.companyName, status: r.status, bytes: 0, oldBytes: 0, oldFiles: 0, files: 0 };
    for (const a of list) {
      const b = sz.get(a.key) ?? 0;
      u.bytes += b; u.files++;
      if (!keep.has(a.key)) { u.oldBytes += b; u.oldFiles++; }
    }
    reviews.set(r.id, u);
  }

  const modules: ModuleUsage[] = [
    { name: "Revisiones (arte)", files: assets.length, bytes: sum(assets.map((a) => a.key)) },
    { name: "Evidencias de reportes", files: evidences.length, bytes: sum(evidences.map((e) => e.url)) },
    { name: "Adjuntos de tareas", files: attachments._count, bytes: attachments._sum.size ?? 0 },
    { name: "Facturas y recibos", files: invoiceFiles._count, bytes: invoiceFiles._sum.size ?? 0 },
    { name: "Comprobantes de reembolsos", files: reimb.length, bytes: sum(reimb.map((r) => r.receiptKey!)) },
  ];

  // Espacio del disco donde se guardan los archivos (el plan de hosting puede tener una cuota menor)
  let disk: { total: number; free: number } | null = null;
  try {
    const st = await fs.statfs(path.resolve(process.env.UPLOADS_DIR || path.join(process.cwd(), ".uploads")));
    disk = { total: st.blocks * st.bsize, free: st.bavail * st.bsize };
  } catch { /* no disponible */ }

  return { modules, reviews: [...reviews.values()].sort((a, b) => b.bytes - a.bytes).slice(0, 20), disk };
}
