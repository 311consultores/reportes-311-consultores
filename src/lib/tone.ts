import { cn } from "@/lib/utils";

/** Una sola regla de color para todos los estatus del sistema (Evolutivo 37):
 *  azul = en proceso · ámbar = pendiente o por revisar · verde = terminado, aprobado o pagado · rojo = vencido o rechazado · gris = borrador o cancelado. */
export type Tone = "info" | "warn" | "ok" | "danger" | "neutral";

export const TONE: Record<Tone, string> = {
  info: "bg-[#007AFF]/10 text-[#0062CC] dark:text-[#4DA3FF]",
  warn: "bg-[#FF9500]/15 text-[#C93400] dark:text-[#FF9F0A]",
  ok: "bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]",
  danger: "bg-[#FF3B30]/10 text-[#D70015] dark:text-[#FF453A]",
  neutral: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-300",
};

/** Hex de cada tono (para lugares que solo aceptan un color, como los puntos del tablero). */
export const TONE_HEX: Record<Tone, string> = { info: "#007AFF", warn: "#FF9500", ok: "#34C759", danger: "#FF3B30", neutral: "#8E8E93" };

/** Forma y tamaño únicos de toda etiqueta de estatus. */
export const PILL = "inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium";
export const pill = (tone: Tone, extra?: string) => cn(PILL, TONE[tone], extra);
