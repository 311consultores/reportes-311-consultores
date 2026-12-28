import type { ReportStatus } from "@prisma/client";
import { pill, type Tone } from "@/lib/tone";

export const STATUS_LABEL: Record<ReportStatus, string> = {
  EN_PROCESO: "En proceso",
  TERMINADO: "Terminado",
  RECHAZADO: "Rechazado",
  APROBADO: "Aprobado",
  ENVIADO: "Enviado",
};

const TONE_OF: Record<ReportStatus, Tone> = {
  EN_PROCESO: "info",
  TERMINADO: "warn", // espera su aprobación
  RECHAZADO: "danger",
  APROBADO: "ok",
  ENVIADO: "ok",
};

export function StatusBadge({ status }: { status: ReportStatus }) {
  return <span className={pill(TONE_OF[status])}>{STATUS_LABEL[status]}</span>;
}
