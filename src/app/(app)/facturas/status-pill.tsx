import { STATUS_LABEL, type DisplayStatus } from "@/lib/finance";
import { pill, TONE, type Tone } from "@/lib/tone";

const TONE_OF: Record<DisplayStatus, Tone> = { ENVIADA: "warn", PAGADA: "ok", VENCIDA: "danger", CANCELADA: "neutral" };
/** Solo el color: la forma y el tamaño salen de PILL en lib/tone. */
export const PILL_STYLE: Record<DisplayStatus, string> = {
  ENVIADA: TONE.warn,
  PAGADA: TONE.ok,
  VENCIDA: TONE.danger,
  CANCELADA: TONE.neutral,
};

export function StatusPill({ status, className }: { status: DisplayStatus; className?: string }) {
  return <span className={pill(TONE_OF[status], className)}>{STATUS_LABEL[status]}</span>;
}
