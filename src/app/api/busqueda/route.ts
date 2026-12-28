import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, reportScope } from "@/lib/auth";
import { reviewScope } from "@/lib/reviews";
import { invoiceScope } from "@/lib/invoices";
import { publishedWhere } from "@/lib/task-visibility";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export type SearchHit = { type: "REPORTE" | "CLIENTE" | "PROYECTO" | "TAREA" | "REVISION" | "FACTURA" | "NOTA"; id: string; title: string; sub: string; href: string };

/** Búsqueda global (⌘K): solo devuelve lo que el perfil puede ver. Máximo 5 por tipo. */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json([], { status: 401 });
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 100);
  if (q.length < 2) return Response.json([]);

  const isClient = user.role === "CLIENTE";
  const isOps = user.role === "ADMIN" || user.role === "EDITOR";
  const canSeeClients = isOps || user.role === "PROJECT_311";
  const hasInvoices = isOps || isClient;
  const take = 5;

  const taskWhere: Prisma.TaskWhereInput =
    user.role === "TEAM_311"
      ? { AND: [{ assignees: { some: { userId: user.id } } }, publishedWhere(), { status: { not: "BORRADOR" } }] }
      : { status: { not: "BORRADOR" } };

  const [reports, clients, projects, tasks, reviews, invoices, notes] = await Promise.all([
    user.role === "PROJECT_311"
      ? []
      : prisma.report.findMany({
          where: { AND: [reportScope(user), { OR: [{ folio: { contains: q } }, { client: { companyName: { contains: q } } }, { project: { projectName: { contains: q } } }] }] },
          select: { id: true, folio: true, client: { select: { companyName: true } }, project: { select: { projectName: true } } },
          orderBy: { createdAt: "desc" }, take,
        }),
    canSeeClients ? prisma.client.findMany({ where: { companyName: { contains: q } }, select: { id: true, companyName: true }, orderBy: { companyName: "asc" }, take }) : [],
    canSeeClients ? prisma.project.findMany({ where: { projectName: { contains: q } }, select: { id: true, projectName: true, client: { select: { companyName: true } } }, take }) : [],
    isClient ? [] : prisma.task.findMany({
      where: { AND: [taskWhere, { OR: [{ title: { contains: q } }, { client: { companyName: { contains: q } } }] }] },
      select: { id: true, title: true, status: true, client: { select: { companyName: true } } },
      orderBy: { dueAt: "desc" }, take,
    }),
    prisma.review.findMany({
      where: { AND: [reviewScope(user), { OR: [{ title: { contains: q } }, { client: { companyName: { contains: q } } }, ...(isClient ? [] : [{ accessCode: q }])] }] },
      select: { id: true, title: true, client: { select: { companyName: true } } },
      orderBy: { updatedAt: "desc" }, take,
    }),
    hasInvoices
      ? prisma.invoice.findMany({
          where: { AND: [invoiceScope(user), { OR: [{ number: { contains: q } }, { description: { contains: q } }, { client: { companyName: { contains: q } } }] }] },
          select: { id: true, number: true, description: true, client: { select: { companyName: true } } },
          orderBy: { sentAt: "desc" }, take,
        })
      : [],
    isClient ? [] : prisma.note.findMany({
      where: { trashedAt: null, OR: [{ ownerId: user.id }, { shares: { some: { userId: user.id } } }], AND: [{ OR: [{ title: { contains: q } }, { bodyHtml: { contains: q } }] }] },
      select: { id: true, title: true, bodyHtml: true },
      orderBy: { updatedAt: "desc" }, take,
    }),
  ]);

  const strip = (h: string) => h.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const hits: SearchHit[] = [
    ...reports.map((r): SearchHit => ({ type: "REPORTE", id: r.id, title: r.folio, sub: `${r.client.companyName} · ${r.project.projectName}`, href: `/reportes/${r.id}` })),
    ...clients.map((c): SearchHit => ({ type: "CLIENTE", id: c.id, title: c.companyName, sub: "Cliente", href: "/clientes" })),
    ...projects.map((p): SearchHit => ({ type: "PROYECTO", id: p.id, title: p.projectName, sub: p.client.companyName, href: "/clientes" })),
    ...tasks.map((t): SearchHit => ({ type: "TAREA", id: t.id, title: t.title, sub: t.client.companyName, href: `/tareas?tarea=${t.id}` })),
    ...reviews.map((r): SearchHit => ({ type: "REVISION", id: r.id, title: r.title, sub: r.client.companyName, href: `/revisiones/${r.id}` })),
    ...invoices.map((i): SearchHit => ({ type: "FACTURA", id: i.id, title: i.number || i.description, sub: i.client.companyName, href: `/facturas/${i.id}` })),
    ...notes.map((n): SearchHit => ({ type: "NOTA", id: n.id, title: n.title || strip(n.bodyHtml).slice(0, 50) || "Nota sin título", sub: "Notas", href: `/notas?nota=${n.id}` })),
  ];
  return Response.json(hits);
}
