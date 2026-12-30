import Link from "next/link";
import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser, reportScope, canWorkReports } from "@/lib/auth";
import { REVIEW_STATUS_LABEL, reviewScope } from "@/lib/reviews";
import { invoiceScope } from "@/lib/invoices";
import { centsToDecimal, dateOnly, decimalToCents, formatCents, formatDecimal, todayMx } from "@/lib/finance";
import { DateTimeCell } from "@/components/date-time-cell";
import { StatusBadge } from "@/components/status-badge";
import { publishedWhere } from "@/lib/task-visibility";

export const metadata = { title: "Inicio | Portal de Operaciones" };

type Tone = "default" | "alert" | "ok";

function Stat({ label, value, href, tone = "default", hint }: { label: string; value: ReactNode; href: string; tone?: Tone; hint?: string }) {
  const color = tone === "alert" ? "text-red-600 dark:text-red-400" : tone === "ok" ? "text-emerald-600 dark:text-emerald-400" : "";
  return (
    <Link href={href} className="card block transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md">
      <p className="meta">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tracking-tight ${color}`}>{value}</p>
      {hint && <p className="meta mt-0.5">{hint}</p>}
    </Link>
  );
}

function Panel({ title, href, empty, children }: { title: string; href?: string; empty: string; children: ReactNode[] }) {
  return (
    <div className="card">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        {href && <Link href={href} className="link text-sm">Ver todo</Link>}
      </div>
      {children.length === 0 ? <p className="meta py-4 text-center">{empty}</p> : <div className="divide-y divide-black/5 dark:divide-white/10">{children}</div>}
    </div>
  );
}

function Row({ href, title, sub, right }: { href: string; title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <Link href={href} className="flex items-center justify-between gap-3 py-2.5 transition-colors duration-200 hover:text-[#007AFF]">
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">{title}</span>
        {sub && <span className="meta block truncate">{sub}</span>}
      </span>
      {right && <span className="shrink-0 text-sm">{right}</span>}
    </Link>
  );
}

const Chip = ({ children, cls = "bg-[#007AFF]/10 text-[#0066CC] dark:text-[#4DA3FF]" }: { children: ReactNode; cls?: string }) => (
  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{children}</span>
);
const RED = "bg-red-500/10 text-red-600 dark:text-red-400";
const AMBER = "bg-amber-500/10 text-amber-700 dark:text-amber-400";

export default async function HomePage() {
  const user = await requireUser();
  const now = new Date();
  const today = todayMx();
  const t = dateOnly(today);
  const first = user.name.split(" ")[0];
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: "America/Mexico_City" }).format(now)) % 24;
  const greeting = hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";
  const dateText = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Mexico_City" }).format(now);

  const isAdmin = user.role === "ADMIN";
  const isOps = isAdmin || user.role === "EDITOR";
  const isClient = user.role === "CLIENTE";
  const isTeam = user.role === "TEAM_311";
  const isProject = user.role === "PROJECT_311";

  // ---- Tareas (equipo interno) ----
  const taskVisible: Prisma.TaskWhereInput = isTeam
    ? { AND: [{ assignees: { some: { userId: user.id } } }, publishedWhere(), { status: { not: "BORRADOR" } }] }
    : { status: { not: "BORRADOR" } };
  const mineTask: Prisma.TaskWhereInput = { assignees: { some: { userId: user.id } } };
  const open: Prisma.TaskWhereInput = { status: { in: ["PENDIENTE", "EN_PROCESO"] } };
  const endOfDay = new Date(new Date(`${today}T00:00:00-06:00`).getTime() + 86_400_000);

  const taskBlock = !isClient
    ? await Promise.all([
        prisma.task.count({ where: { AND: [taskVisible, isTeam ? {} : mineTask, open, { dueAt: { lt: endOfDay } }] } }), // para hoy (o atrasadas)
        prisma.task.count({ where: { AND: [taskVisible, isTeam ? {} : mineTask, open, { dueAt: { lt: now } }] } }), // vencidas
        prisma.task.count({ where: { AND: [taskVisible, { status: "PARA_REVISAR" }] } }),
        prisma.task.findMany({
          where: { AND: [taskVisible, isTeam || isOps ? mineTask : {}, open] },
          orderBy: { dueAt: "asc" },
          take: 5,
          select: { id: true, title: true, dueAt: true, client: { select: { companyName: true } } },
        }),
      ])
    : [0, 0, 0, []];
  const [tasksToday, tasksLate, tasksReview, nextTasks] = taskBlock as [number, number, number, { id: string; title: string; dueAt: Date; client: { companyName: string } }[]];

  // ---- Revisiones ----
  const rScope = isProject ? {} : reviewScope(user);
  const [reviewsWaiting, reviewsAdjust, reviewList] = await Promise.all([
    prisma.review.count({ where: { AND: [rScope, { status: "PUBLICADA" }] } }),
    prisma.review.count({ where: { AND: [rScope, { status: "EN_AJUSTES" }] } }),
    prisma.review.findMany({
      where: { AND: [rScope, { status: { in: isClient ? ["PUBLICADA"] : ["EN_AJUSTES", "PUBLICADA"] } }] },
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
      take: 5,
      select: { id: true, title: true, status: true, respondBy: true, client: { select: { companyName: true } } },
    }),
  ]);

  // ---- Reportes ----
  const reportCount = isProject ? 0 : await prisma.report.count({ where: { AND: [reportScope(user), isClient ? {} : { status: "EN_PROCESO" }] } });
  const recentReports = isProject
    ? []
    : await prisma.report.findMany({
        where: { AND: [reportScope(user), isClient ? {} : { status: { in: ["EN_PROCESO", "RECHAZADO"] } }] },
        orderBy: { updatedAt: "desc" },
        take: 5,
        select: { id: true, folio: true, status: true, updatedAt: true, client: { select: { companyName: true } }, project: { select: { projectName: true } } },
      });

  // ---- Facturas (admin, editor y cliente) ----
  let pending = 0, overdue = 0, overdueCount = 0;
  let overdueList: { id: string; label: string; client: string; due: Date; saldo: number }[] = [];
  if (isOps || isClient) {
    const rows = await prisma.invoice.findMany({
      where: { AND: [invoiceScope(user), { status: "ENVIADA" }] },
      select: { id: true, number: true, description: true, dueDate: true, total: true, client: { select: { companyName: true } }, payments: { where: { voidedAt: null }, select: { amount: true } } },
      orderBy: { dueDate: "asc" },
    });
    for (const r of rows) {
      const saldo = decimalToCents(r.total) - r.payments.reduce((a, p) => a + decimalToCents(p.amount), 0);
      if (r.dueDate < t) { overdue += saldo; overdueCount++; } else pending += saldo;
      if (overdueList.length < 5 && (isOps ? r.dueDate < t : true)) overdueList.push({ id: r.id, label: r.number || r.description, client: r.client.companyName, due: r.dueDate, saldo });
    }
  }

  // ---- Solo administrador ----
  const [delPending, reimbPending] = isAdmin
    ? await Promise.all([prisma.deletionRequest.count({ where: { status: "PENDIENTE" } }), prisma.reimbursement.count({ where: { status: "SOLICITADO" } })])
    : [0, 0];

  const shortcuts: { href: string; label: string; primary?: boolean }[] = [
    ...(canWorkReports(user.role) ? [{ href: "/reportes/nuevo", label: "Nuevo reporte", primary: true }] : []),
    ...(isOps || isProject ? [{ href: "/tareas", label: "Nueva tarea", primary: !canWorkReports(user.role) }] : []),
    ...(isOps || isProject ? [{ href: "/revisiones", label: "Revisiones" }] : []),
    ...(isOps ? [{ href: "/facturas", label: "Facturas" }] : []),
    ...(!isClient ? [{ href: "/notas", label: "Notas" }] : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">{greeting}, {first} 👋</h1>
          <p className="meta capitalize">{dateText}</p>
        </div>
        {shortcuts.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {shortcuts.map((s) => (
              <Link key={s.href + s.label} href={s.href} className={s.primary ? "btn" : "btn-outline"}>
                {s.primary && <Plus size={16} />} {s.label}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Indicadores por rol */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {isAdmin && (
          <>
            <Stat label="Por cobrar" value={formatCents(pending)} href="/facturas?estado=ENVIADA" />
            <Stat label="Vencido" value={formatCents(overdue)} href="/facturas?estado=VENCIDA" tone={overdue > 0 ? "alert" : "default"} hint={overdueCount ? `${overdueCount} documento(s)` : undefined} />
            <Stat label="Revisiones esperando al cliente" value={reviewsWaiting} href="/revisiones" />
            <Stat label="Por aprobar" value={delPending + reimbPending + tasksReview} href={delPending ? "/eliminaciones" : reimbPending ? "/reembolsos" : "/tareas"} hint={`${delPending} eliminaciones · ${reimbPending} reembolsos · ${tasksReview} tareas`} />
          </>
        )}
        {user.role === "EDITOR" && (
          <>
            <Stat label="Mis tareas para hoy" value={tasksToday} href="/tareas" />
            <Stat label="Mis tareas vencidas" value={tasksLate} href="/tareas" tone={tasksLate > 0 ? "alert" : "default"} />
            <Stat label="Reportes en proceso" value={reportCount} href="/reportes?status=EN_PROCESO" />
            <Stat label="Revisiones con ajustes" value={reviewsAdjust} href="/revisiones" />
          </>
        )}
        {isTeam && (
          <>
            <Stat label="Mis tareas para hoy" value={tasksToday} href="/tareas" />
            <Stat label="Tareas vencidas" value={tasksLate} href="/tareas" tone={tasksLate > 0 ? "alert" : "default"} />
            <Stat label="Ajustes de revisión por hacer" value={reviewsAdjust} href="/revisiones" />
            <Stat label="Reportes en proceso" value={reportCount} href="/reportes?status=EN_PROCESO" />
          </>
        )}
        {isProject && (
          <>
            <Stat label="Tareas por revisar" value={tasksReview} href="/tareas" />
            <Stat label="Tareas vencidas" value={tasksLate} href="/tareas" tone={tasksLate > 0 ? "alert" : "default"} />
            <Stat label="Ajustes de revisión por hacer" value={reviewsAdjust} href="/revisiones" />
            <Stat label="Revisiones esperando al cliente" value={reviewsWaiting} href="/revisiones" />
          </>
        )}
        {isClient && (
          <>
            <Stat label="Revisiones por aprobar" value={reviewsWaiting} href="/revisiones" tone={reviewsWaiting > 0 ? "alert" : "default"} />
            <Stat label="Reportes disponibles" value={reportCount} href="/reportes" />
            <Stat label="Saldo pendiente" value={formatCents(pending + overdue)} href="/facturas" />
            {overdue > 0 && <Stat label="Saldo vencido" value={formatCents(overdue)} href="/facturas?estado=VENCIDA" tone="alert" />}
          </>
        )}
      </div>

      {/* Listas "requiere tu atención" */}
      <div className="grid gap-4 lg:grid-cols-2">
        {!isClient && (
          <Panel title={isTeam ? "Mis pendientes" : isOps ? "Mis tareas próximas" : "Tareas por vencer"} href="/tareas" empty="No tienes tareas pendientes 🎉">
            {nextTasks.map((tk) => (
              <Row key={tk.id} href={`/tareas?tarea=${tk.id}`} title={tk.title} sub={tk.client.companyName}
                right={<Chip cls={tk.dueAt < now ? RED : tk.dueAt < endOfDay ? AMBER : undefined}>{tk.dueAt < now ? "Vencida" : tk.dueAt < endOfDay ? "Hoy" : <DateTimeCell date={tk.dueAt} />}</Chip>} />
            ))}
          </Panel>
        )}
        <Panel title={isClient ? "Revisiones por aprobar" : "Revisiones que requieren atención"} href="/revisiones" empty="Sin revisiones pendientes">
          {reviewList.map((r) => (
            <Row key={r.id} href={`/revisiones/${r.id}`} title={r.title} sub={r.client.companyName}
              right={<Chip cls={r.status === "EN_AJUSTES" ? AMBER : undefined}>{REVIEW_STATUS_LABEL[r.status]}</Chip>} />
          ))}
        </Panel>
        {!isProject && (
          <Panel title={isClient ? "Reportes recientes" : "Reportes en proceso"} href="/reportes" empty="Sin reportes por mostrar">
            {recentReports.map((r) => (
              <Row key={r.id} href={`/reportes/${r.id}`} title={r.folio} sub={`${r.client.companyName} · ${r.project.projectName}`} right={<StatusBadge status={r.status} />} />
            ))}
          </Panel>
        )}
        {(isOps || isClient) && (
          <Panel title={isClient ? "Facturas por pagar" : "Facturas vencidas"} href="/facturas" empty={isClient ? "Sin facturas pendientes" : "No hay facturas vencidas 🎉"}>
            {overdueList.map((i) => (
              <Row key={i.id} href="/facturas" title={i.label} sub={`${i.client} · vence ${i.due.toLocaleDateString("es-MX", { day: "2-digit", month: "short", timeZone: "UTC" })}`}
                right={<span className={i.due < t ? "font-semibold text-red-600 dark:text-red-400" : "font-semibold"}>{formatDecimal(centsToDecimal(i.saldo))}</span>} />
            ))}
          </Panel>
        )}
      </div>
    </div>
  );
}
