import { TZ } from "@/lib/finance";

/** Fecha y hora en dos líneas (fecha arriba, hora abajo) para las tablas. Hora de México. */
export function DateTimeCell({ date, className }: { date: Date; className?: string }) {
  const d = date.toLocaleDateString("es-MX", { dateStyle: "short", timeZone: TZ });
  const t = date.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
  return <span className={className}><span className="block whitespace-nowrap">{d}</span><span className="block whitespace-nowrap text-xs text-zinc-500">{t}</span></span>;
}
