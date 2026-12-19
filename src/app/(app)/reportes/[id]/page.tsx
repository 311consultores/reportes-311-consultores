import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser, reportScope, canWorkReports } from "@/lib/auth";
import { StatusBadge } from "@/components/status-badge";
import { AvatarChip } from "@/components/avatar";
import { parseConsultants } from "@/lib/consultants";
import { getLogo311Key } from "@/lib/branding";
import { TaskList } from "./task-list";
import { StatusControls } from "./status-controls";
import { ReportActions } from "./report-actions";
import { EditRequestPanel } from "./edit-request-panel";
import { ChangeClientButton } from "./change-client";

const fmt = (d: Date) => d.toLocaleDateString("es-MX", { day: "2-digit", month: "long", year: "numeric" });

const STATUS_ES: Record<string, string> = {
  EN_PROCESO: "En proceso",
  TERMINADO: "Terminado",
  RECHAZADO: "Rechazado",
  APROBADO: "Aprobado",
  ENVIADO: "Enviado",
};

function actionLabel(action: string) {
  const num = action.match(/_(\d+)$/)?.[1];
  if (action === "CREATED_REPORT") return "Reporte creado";
  if (action.startsWith("STATUS_CHANGE_")) return `Estado: ${STATUS_ES[action.slice(14)] ?? action.slice(14)}`;
  if (action.startsWith("EDITED_TASK_")) return `Editó la actividad ${num}`;
  if (action.startsWith("ADDED_TASK_")) return `Agregó la actividad ${num}`;
  if (action.startsWith("DELETED_TASK_")) return `Eliminó la actividad ${num}`;
  if (action.startsWith("UPLOADED_EVIDENCE_TASK_")) return `Subió evidencia a la actividad ${num}`;
  if (action.startsWith("REMOVED_EVIDENCE_TASK_")) return `Quitó la evidencia de la actividad ${num}`;
  if (action === "REORDERED_TASKS") return "Reordenó las actividades";
  if (action === "CHANGED_CLIENT") return "Cambió el cliente del reporte";
  if (action === "EDIT_REQUESTED") return "Solicitó permiso de edición";
  if (action === "EDIT_REQUEST_REJECTED") return "Rechazó la solicitud de edición";
  return action;
}

/** Texto de detalle del historial: motivo, o nota (p. ej. folio anterior y nuevo en un cambio de cliente). */
function detailReason(details: string | null): string | null {
  if (!details) return null;
  try {
    const v = JSON.parse(details) as { reason?: unknown; note?: unknown };
    return typeof v.reason === "string" ? v.reason : typeof v.note === "string" ? v.note : null;
  } catch {
    return null;
  }
}

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["ADMIN", "EDITOR", "CLIENTE", "TEAM_311"]);
  const { id } = await params;
  const report = await prisma.report.findFirst({
    where: { id, ...reportScope(user) },
    include: {
      client: true,
      project: true,
      createdBy: { select: { id: true, name: true, photoUrl: true } },
      tasks: { orderBy: { sequentialNum: "asc" }, include: { evidences: { orderBy: { createdAt: "asc" } } } },
    },
  });
  if (!report) notFound();

  const editable =
    canWorkReports(user.role) && (report.status === "EN_PROCESO" || report.status === "RECHAZADO");
  const isAdmin = user.role === "ADMIN";
  const isTeam = user.role === "TEAM_311";

  // Consultores: los reportes nuevos guardan los ids de los usuarios TEAM 311 (foto); los anteriores, solo nombres
  const names = parseConsultants(report.consultants);
  let ids: string[] = [];
  try {
    const v = report.consultantIds ? JSON.parse(report.consultantIds) : [];
    ids = Array.isArray(v) ? v.map(String) : [];
  } catch {
    ids = [];
  }
  const people = ids.length
    ? new Map((await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, photoUrl: true } })).map((u) => [u.id, u]))
    : new Map<string, { id: string; name: string; photoUrl: string | null }>();

  const pendingEdit = await prisma.editRequest.findFirst({
    where: { reportId: report.id, status: "PENDIENTE" },
    include: { requestedBy: { select: { name: true } } },
  });

  const logo311Key = await getLogo311Key();
  const hasLogo311 = !!logo311Key;

  const history =
    user.role === "CLIENTE"
      ? []
      : await prisma.auditLog.findMany({
          where: { reportId: report.id },
          include: { user: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: 100,
        });

  const canChangeClient = user.role === "ADMIN" || user.role === "EDITOR";
  const clientOptions = canChangeClient
    ? (await prisma.client.findMany({ orderBy: { companyName: "asc" }, include: { projects: { orderBy: { projectName: "asc" }, select: { id: true, projectName: true } } } })).map((c) => ({
        id: c.id, name: c.companyName, prefix: c.folioPrefix, mainEmails: c.mainEmails, projects: c.projects.map((p) => ({ id: p.id, name: p.projectName })),
      }))
    : [];

  const pending = await prisma.deletionRequest.findMany({
    where: {
      status: "PENDIENTE",
      OR: [
        { targetType: "REPORT", targetId: report.id },
        { targetType: "TASK", targetId: { in: report.tasks.map((t) => t.id) } },
      ],
    },
    select: { targetType: true, targetId: true },
  });

  return (
    <div className="max-w-4xl space-y-6">
      <Link href="/reportes" className="btn-outline inline-flex">
        <ArrowLeft size={16} /> Reportes
      </Link>

      <div className="card space-y-3">
        {(hasLogo311 || report.client.logoUrl) && (
          <div className="flex items-center justify-between gap-4 border-b border-black/5 pb-4 dark:border-white/10">
            {hasLogo311 ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/branding/logo?v=${encodeURIComponent(logo311Key ?? "")}`} alt="311 Consultores" className="max-h-12 max-w-[180px] object-contain" />
            ) : <span />}
            {report.client.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/clients/${report.client.id}/logo?v=${encodeURIComponent(report.client.logoUrl)}`} alt={report.client.companyName} className="max-h-12 max-w-[180px] object-contain" />
            ) : <span />}
          </div>
        )}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="page-title">{report.folio}</h1>
            <p className="meta">{report.client.companyName} · {report.project.projectName}</p>
          </div>
          <StatusBadge status={report.status} />
        </div>
        <dl className="grid gap-2 text-sm md:grid-cols-3">
          <div><dt className="text-muted-foreground">Periodo</dt><dd>{fmt(report.startDate)} – {fmt(report.endDate)}</dd></div>
          <div>
            <dt className="mb-1 text-muted-foreground">Consultores</dt>
            <dd className="flex flex-wrap gap-1.5">
              {names.map((n, i) => {
                const p = people.get(ids[i] ?? "");
                return <AvatarChip key={`${n}-${i}`} name={p?.name ?? n} userId={p?.id} photoKey={p?.photoUrl} size={26} />;
              })}
            </dd>
          </div>
          <div>
            <dt className="mb-1 text-muted-foreground">Creado por</dt>
            <dd><AvatarChip name={report.createdBy.name} userId={report.createdBy.id} photoKey={report.createdBy.photoUrl} size={26} /></dd>
          </div>
        </dl>
        {report.status === "RECHAZADO" && report.rejectionComment && (
          <p className="rounded-xl bg-[#FF3B30]/10 p-4 text-sm text-[#D70015] dark:text-[#FF453A]">
            <strong>Motivo del rechazo:</strong> {report.rejectionComment}
          </p>
        )}
        {user.role !== "CLIENTE" && (
          <StatusControls reportId={report.id} status={report.status} isAdmin={isAdmin} />
        )}
        <ReportActions
          reportId={report.id}
          status={report.status}
          role={user.role}
          deletionPending={pending.some((p) => p.targetType === "REPORT")}
          extra={canChangeClient ? <ChangeClientButton reportId={report.id} folio={report.folio} status={report.status} currentClientId={report.clientId} clients={clientOptions} /> : undefined}
        />
      </div>

      {user.role !== "CLIENTE" && (
        <EditRequestPanel
          reportId={report.id}
          role={user.role}
          status={report.status}
          pending={pendingEdit ? { id: pendingEdit.id, reason: pendingEdit.reason, by: pendingEdit.requestedBy.name } : null}
        />
      )}

      <TaskList
        reportId={report.id}
        editable={editable}
        canDelete={user.role !== "CLIENTE" && (isAdmin || editable)}
        directDelete={isTeam}
        isAdmin={isAdmin}
        pendingTaskIds={pending.filter((p) => p.targetType === "TASK").map((p) => p.targetId)}
        initialTasks={report.tasks.map((t) => ({
          id: t.id,
          sequentialNum: t.sequentialNum,
          title: t.title,
          executedAt: t.executedAt,
          descriptionHtml: t.descriptionHtml,
          evidences: t.evidences.map((e) => ({ id: e.id, url: e.url, type: e.type })),
        }))}
      />

      {history.length > 0 && (
        <details className="card">
          <summary className="cursor-pointer font-medium">Historial de cambios ({history.length})</summary>
          <ul className="mt-3 divide-y divide-black/5 text-sm dark:divide-white/10">
            {history.map((h) => (
              <li key={h.id} className="flex justify-between gap-4 py-2">
                <span>
                  <span className="font-medium">{actionLabel(h.action)}</span>
                  <span className="text-muted-foreground"> · {h.user.name}</span>
                  {detailReason(h.details) && (
                    <span className="block text-xs text-zinc-500">{h.action === "CHANGED_CLIENT" ? "" : "Motivo: "}{detailReason(h.details)}</span>
                  )}
                </span>
                <time className="shrink-0 text-muted-foreground">
                  {h.createdAt.toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" })}
                </time>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
