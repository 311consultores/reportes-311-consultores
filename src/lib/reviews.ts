import type { Prisma, ReviewStatus, Role, SlideStatus } from "@prisma/client";
import type { CurrentUser } from "@/lib/auth";

// ---------- Textos y límites ----------
export const REVIEW_STATUS_LABEL: Record<ReviewStatus, string> = {
  BORRADOR: "Borrador",
  PUBLICADA: "Esperando al cliente",
  EN_AJUSTES: "Ajustes por hacer",
  APROBADA: "Aprobada",
};

export const SLIDE_STATUS_LABEL: Record<SlideStatus, string> = {
  PENDIENTE: "Pendiente de revisión",
  CAMBIOS: "Cambios solicitados",
  AJUSTADO: "Ajustado · por revisar",
  APROBADO: "Aprobado",
};

/** Colores de cada estado de slide (texto y fondo), iguales en todas las pantallas. */
export const SLIDE_STATUS_STYLE: Record<SlideStatus, string> = {
  PENDIENTE: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-300",
  CAMBIOS: "bg-[#FF9500]/15 text-[#C93400] dark:text-[#FF9F0A]",
  AJUSTADO: "bg-[#007AFF]/10 text-[#0062CC] dark:text-[#4DA3FF]",
  APROBADO: "bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]",
};

export const CHANNELS = [
  { value: "FACEBOOK", label: "Facebook" },
  { value: "INSTAGRAM", label: "Instagram" },
] as const;
/** Los canales de un slide se guardan separados por coma: «FACEBOOK,INSTAGRAM». */
export const channelsOf = (v: string): string[] => v.split(",").map((x) => x.trim()).filter((x) => CHANNELS.some((c) => c.value === x));
export const channelLabel = (v: string) => channelsOf(v).map((c) => CHANNELS.find((x) => x.value === c)!.label).join(" + ") || v;

/** Tipo de publicación de un slide (etiqueta informativa; no se valida contra el arte). Colores: BANNER verde, VIDEO morado, CARRUSEL (ÁLBUM) naranja y AD azul. */
export const SLIDE_KINDS = [
  { value: "BANNER", label: "BANNER", style: "bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]" },
  { value: "VIDEO", label: "VIDEO", style: "bg-[#AF52DE]/15 text-[#8944AB] dark:text-[#BF5AF2]" },
  { value: "CARRUSEL", label: "ÁLBUM", style: "bg-[#FF9500]/15 text-[#C93400] dark:text-[#FF9F0A]" },
  { value: "AD", label: "AD", style: "bg-[#007AFF]/15 text-[#0062CC] dark:text-[#4DA3FF]" },
] as const;
/** Medidas del arte de un anuncio (AD) que pide Meta. SQUARE es el arte principal (feed y carrusel). */
export const AD_FORMATS = [
  { value: "SQUARE", label: "1:1", size: "1080 × 1080", ratio: 1, where: "Feed de Facebook e Instagram" },
  { value: "STORY", label: "9:16", size: "1080 × 1920", ratio: 9 / 16, where: "Historias y Reels" },
  { value: "LANDSCAPE", label: "1200 × 628", size: "1200 × 628", ratio: 1200 / 628, where: "Columna derecha" },
] as const;
export type AdFormat = (typeof AD_FORMATS)[number]["value"];
export const isAdFormat = (v: unknown): v is AdFormat => AD_FORMATS.some((f) => f.value === v);
export const formatLabel = (v: string | null | undefined) => AD_FORMATS.find((f) => f.value === v)?.label ?? "";
/** ¿La imagen tiene la proporción de la medida? Acepta un margen de ±2 %. */
export const ratioOk = (w: number, h: number, format: AdFormat) => {
  const want = AD_FORMATS.find((f) => f.value === format)!.ratio;
  return h > 0 && Math.abs(w / h - want) / want <= 0.02;
};

/** El arte vigente por medida: de cada medida, la versión más alta que ya se aplicó (≤ artVersion). */
export function pickCurrent<T extends { format: string; version: number }>(assets: T[], artVersion: number): T[] {
  const best = new Map<string, number>();
  for (const a of assets) if (a.version <= artVersion) best.set(a.format, Math.max(best.get(a.format) ?? 0, a.version));
  return assets.filter((a) => a.version === best.get(a.format));
}
/** El arte de la versión anterior de cada medida (para comparar «antes y ahora»). */
export function pickPrev<T extends { format: string; version: number }>(assets: T[], artVersion: number): T[] {
  const cur = new Map<string, number>();
  for (const a of assets) if (a.version <= artVersion) cur.set(a.format, Math.max(cur.get(a.format) ?? 0, a.version));
  const prev = new Map<string, number>();
  for (const a of assets) if (a.version < (cur.get(a.format) ?? 0)) prev.set(a.format, Math.max(prev.get(a.format) ?? 0, a.version));
  return assets.filter((a) => a.version === prev.get(a.format));
}

/** Botones de llamada a la acción de un anuncio (los de Meta más usados). */
export const AD_CTAS = [
  { value: "LEARN_MORE", label: "Más información" },
  { value: "SHOP_NOW", label: "Comprar ahora" },
  { value: "SEND_MESSAGE", label: "Enviar mensaje" },
  { value: "SIGN_UP", label: "Registrarse" },
  { value: "BOOK_NOW", label: "Reservar" },
  { value: "DOWNLOAD", label: "Descargar" },
  { value: "CONTACT_US", label: "Contactar" },
] as const;
export const ctaLabel = (v: string | null | undefined) => AD_CTAS.find((c) => c.value === v)?.label ?? null;
export const isAdCta = (v: unknown): v is (typeof AD_CTAS)[number]["value"] => AD_CTAS.some((c) => c.value === v);
export const kindLabel = (v: string | null | undefined) => SLIDE_KINDS.find((k) => k.value === v)?.label ?? v ?? "";
/** Campos propios de un anuncio (todos opcionales). */
export type AdFields = { title: string; description: string; cta: string; domain: string };
export const EMPTY_AD: AdFields = { title: "", description: "", cta: "", domain: "" };

export const isSlideKind = (v: unknown): v is (typeof SLIDE_KINDS)[number]["value"] => SLIDE_KINDS.some((k) => k.value === v);

/** Texto para nombrar un slide: «Slide 3» o «Slide 3 · Título». */
export const slideName = (position: number, title: string | null | undefined) => (title?.trim() ? `Slide ${position} · ${title.trim()}` : `Slide ${position}`);

export const MAX_COPY = 2200; // límite de caracteres de Instagram
export const MAX_ASSETS = 10; // imágenes de un carrusel
export const MAX_COMMENT = 2000;
export const MB = 1024 * 1024;
export const ASSET_TYPES: Record<string, { type: "IMAGE" | "VIDEO"; ext: string; max: number }> = {
  "image/jpeg": { type: "IMAGE", ext: "jpg", max: 8 * MB },
  "image/png": { type: "IMAGE", ext: "png", max: 8 * MB },
  "video/mp4": { type: "VIDEO", ext: "mp4", max: 100 * MB },
  "video/webm": { type: "VIDEO", ext: "webm", max: 100 * MB },
  "video/quicktime": { type: "VIDEO", ext: "mov", max: 100 * MB },
};

/** Segundos → «0:12». */
export const fmtSec = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** «1:05» o «65» → segundos (null si no es válido). */
export function parseSec(text: string): number | null {
  const t = text.trim();
  if (!t) return null;
  const m = t.match(/^(\d{1,3}):([0-5]\d)$/);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  return /^\d{1,5}$/.test(t) ? Number(t) : null;
}

// ---------- Permisos ----------
export const REVIEW_STAFF: Role[] = ["ADMIN", "EDITOR", "PROJECT_311", "TEAM_311"];
/** Quién puede quedar como responsable de ajustes de copy o arte. */
export const REVIEW_OWNER_ROLES: Role[] = ["TEAM_311", "EDITOR", "PROJECT_311"];
export const REVIEW_CREATORS: Role[] = ["ADMIN", "EDITOR", "PROJECT_311"];

/** Revisiones que puede ver cada persona: el cliente, solo las publicadas de su empresa; el TEAM 311, las de sus proyectos. */
export function reviewScope(user: CurrentUser): Prisma.ReviewWhereInput {
  if (user.role === "CLIENTE") return { clientId: { in: user.clientAccess.map((c) => c.clientId) }, status: { not: "BORRADOR" } };
  // El TEAM 311 ve las revisiones de sus proyectos y las que le tocan atender (copy o arte)
  if (user.role === "TEAM_311") return { OR: [{ projectId: { in: user.projectAccess.map((p) => p.projectId) } }, { copyUserId: user.id }, { artUserId: user.id }] };
  return {};
}

/** Tipo de arte de un slide según sus archivos. */
export function artKind(assets: { type: string }[]): "NONE" | "IMAGE" | "VIDEO" | "CAROUSEL" {
  if (assets.length === 0) return "NONE";
  if (assets[0].type === "VIDEO") return "VIDEO";
  return assets.length > 1 ? "CAROUSEL" : "IMAGE";
}

export const ART_KIND_LABEL = { NONE: "Sin arte", IMAGE: "Imagen", VIDEO: "Video", CAROUSEL: "Carrusel" } as const;

export const assetUrl = (id: string) => `/api/revisiones/archivo/${id}`;

export const REVIEW_STATUS_STYLE: Record<ReviewStatus, string> = {
  BORRADOR: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-300",
  PUBLICADA: "bg-[#007AFF]/10 text-[#0062CC] dark:text-[#4DA3FF]",
  EN_AJUSTES: "bg-[#FF9500]/15 text-[#C93400] dark:text-[#FF9F0A]",
  APROBADA: "bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]",
};

/** Cómo ve el cliente el estado de una revisión: etiqueta y botón. */
export function clientView(r: { status: ReviewStatus; round: number; startedAt: Date | null }): { label: string; style: string; button: string } {
  if (r.status === "APROBADA") return { label: "Aprobada", style: REVIEW_STATUS_STYLE.APROBADA, button: "Ver revisión" };
  if (r.status === "EN_AJUSTES") return { label: "En ajustes", style: REVIEW_STATUS_STYLE.EN_AJUSTES, button: "Ver avance" };
  if (r.round > 1) return { label: "Ajustado · por revisar", style: SLIDE_STATUS_STYLE.AJUSTADO, button: "Revisar ajustes" };
  if (r.startedAt) return { label: "Revisión en curso", style: REVIEW_STATUS_STYLE.PUBLICADA, button: "Continuar revisión" };
  return { label: "Pendiente de revisión", style: SLIDE_STATUS_STYLE.PENDIENTE, button: "Iniciar revisión" };
}

/** Mensaje de WhatsApp para avisar al grupo del cliente que los ajustes están listos. */
export function reviewWhatsappMessage(clientName: string, types: { copy: boolean; art: boolean }, title: string, link: string) {
  const what = types.copy && types.art ? "COPY y ARTE" : types.copy ? "COPY" : "ARTE";
  return `¡Hola Equipo ${clientName}! Los ajustes de ${what} de ${title} están listos, puede revisarlo en el siguiente link: ${link}`;
}
