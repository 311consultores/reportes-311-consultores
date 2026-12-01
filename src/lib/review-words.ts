/**
 * Vocabulario del panel de Revisiones que ve el CLIENTE (Evolutivo 23).
 * Los clientes del piloto (casilla «Nuevo diseño de Revisiones» en su ficha) ven las palabras nuevas; los demás, las de siempre.
 */
import type { SlideStatus } from "@prisma/client";

export type ReviewWords = {
  slide: string; // «Slide» / «Publicación»
  slides: string; // plural
  slideN: (pos: number, total: number, title?: string | null) => string;
  copy: string; art: string; history: string;
  approve: string; sendBtn: (n: number) => string; commentCopy: string; commentArt: string; addCommentCopy: string; addCommentArt: string; addAnother: string;
  yourComment: string; sentComments: string;
  round: (n: number) => string;
  slideStatus: Record<SlideStatus, string>;
  reviewSub: (n: number, round: number, status: string) => string;
  simulate: (channel: string) => string; simulateMany: string;
  seeChanges: (from: number, to: number) => string; hideChanges: string; seePrevArt: string; seeCurrentArt: string; prevArtTag: string;
  resolved: (note?: string | null) => string;
  bannerAdjust: string; bannerApproved: (by?: string | null) => string;
  noticeApproved: string; noticeAllApproved: string;
  approveTitle: string; approveBody: [string, string, string]; approveYes: string;
  sentTitle: string; sentBody: [string, string, string];
  introTitle: string;
  commentsTitle: string; noComments: string; noCommentsSlide: string;
  draftsWarn: string;
};

const OLD: ReviewWords = {
  slide: "Slide", slides: "slide(s)",
  slideN: (p, t, title) => `Slide ${p} de ${t}${title ? ` · ${title}` : ""}`,
  copy: "Copy", art: "Arte", history: "Historial",
  approve: "Aprobar slide", sendBtn: (n) => `Enviar ajustes${n ? ` (${n})` : ""}`, commentCopy: "Comentar copy", commentArt: "Comentar arte", addCommentCopy: "Comentar el copy", addCommentArt: "Comentar el arte", addAnother: "Agregar otro comentario",
  yourComment: "Tu comentario", sentComments: "Comentarios enviados",
  round: (n) => `Ronda ${n}`,
  slideStatus: { PENDIENTE: "Pendiente de revisión", CAMBIOS: "Cambios solicitados", AJUSTADO: "Ajustado · por revisar", APROBADO: "Aprobado" },
  reviewSub: (n, round, status) => `· Ronda ${round} · ${n} slide(s) · ${status}`,
  simulate: (ch) => `Simular vista en ${ch}`, simulateMany: "Simular vista en redes",
  seeChanges: (a, b) => `Ver qué cambió (versión ${a} → ${b})`, hideChanges: "Ocultar los cambios", seePrevArt: "Ver el arte anterior", seeCurrentArt: "Ver el arte actual", prevArtTag: "versión anterior",
  resolved: (note) => `✔ Resuelto por el equipo${note ? `: ${note}` : ""}`,
  bannerAdjust: "Estamos trabajando en tus ajustes. Te avisaremos por correo cuando estén listos para que los revises.",
  bannerApproved: (by) => `Revisión aprobada${by ? ` por ${by}` : ""}. ¡Gracias!`,
  noticeApproved: "Slide aprobado.", noticeAllApproved: "¡Listo! Aprobaste todos los slides. Gracias por tu revisión.",
  approveTitle: "Aprobar este slide",
  approveBody: ["Una vez aprobado, ", "ya no podrás enviar más ajustes", " sobre este slide. Si más adelante necesitas un cambio, solicítalo en el grupo de trabajo por WhatsApp."],
  approveYes: "Sí, aprobar",
  sentTitle: "¡Recibimos tus ajustes!",
  sentBody: ["El tiempo promedio de corrección y ajuste es de ", "24 a 48 horas", ", y buscaremos optimizar el tiempo de entrega. Te avisaremos por correo cuando estén listos para que los revises."],
  introTitle: "¡Gracias por dedicarle tiempo a esta revisión!",
  commentsTitle: "Comentarios", noComments: "Sin comentarios.", noCommentsSlide: "Todavía no hay comentarios en este slide.",
  draftsWarn: "Este slide tiene comentarios sin enviar. Elimínalos para poder aprobarlo, o envía tus ajustes.",
};

const NEW: ReviewWords = {
  slide: "Publicación", slides: "publicaciones",
  slideN: (p, t, title) => `Publicación ${p} de ${t}${title ? ` · ${title}` : ""}`,
  copy: "Texto", art: "Imagen o video", history: "Conversación",
  approve: "Aprobar esta publicación", sendBtn: (n) => (n ? `Enviar mis ${n} ${n === 1 ? "cambio" : "cambios"} al equipo` : "Enviar mis cambios"), commentCopy: "Pedir cambio en el texto", commentArt: "Pedir cambio en la imagen o el video", addCommentCopy: "Pedir un cambio en el texto", addCommentArt: "Pedir un cambio en la imagen o el video", addAnother: "Agregar otro cambio",
  yourComment: "Tu cambio", sentComments: "Cambios que pediste",
  round: (n) => (n === 2 ? "Segunda revisión" : `Revisión ${n}`),
  slideStatus: { PENDIENTE: "Falta tu respuesta", CAMBIOS: "Pediste cambios", AJUSTADO: "Ya hicimos tus cambios", APROBADO: "Aprobada" },
  reviewSub: (n, round, status) => `· ${round > 1 ? `${NEW.round(round)} · ` : ""}${n} ${n === 1 ? "publicación" : "publicaciones"} · ${status}`,
  simulate: (ch) => `Ver cómo se verá en ${ch}`, simulateMany: "Ver cómo se verá en redes",
  seeChanges: () => "Ver qué cambió", hideChanges: "Ocultar los cambios", seePrevArt: "Ver la imagen anterior", seeCurrentArt: "Ver la imagen actual", prevArtTag: "versión anterior",
  resolved: (note) => `✔ Lo hicimos${note ? `: ${note}` : ""}`,
  bannerAdjust: "Estamos haciendo tus cambios. Te avisaremos por correo cuando estén listos para que los veas.",
  bannerApproved: (by) => `Revisión aprobada${by ? ` por ${by}` : ""}. ¡Gracias!`,
  noticeApproved: "Publicación aprobada.", noticeAllApproved: "¡Listo! Aprobaste todas las publicaciones. Gracias por tu revisión.",
  approveTitle: "Aprobar esta publicación",
  approveBody: ["Una vez aprobada, ", "ya no podrás pedir más cambios", " en esta publicación. Si más adelante necesitas un cambio, pídelo en el grupo de trabajo por WhatsApp."],
  approveYes: "Sí, aprobar",
  sentTitle: "¡Recibimos tus cambios!",
  sentBody: ["Hacer los cambios toma en promedio ", "24 a 48 horas", ", y buscaremos entregártelos antes. Te avisaremos por correo cuando estén listos para que los veas."],
  introTitle: "¡Gracias por dedicarle tiempo a esta revisión!",
  commentsTitle: "Cambios", noComments: "Sin cambios pedidos.", noCommentsSlide: "Todavía no has pedido cambios en esta publicación.",
  draftsWarn: "Pediste un cambio en esta publicación. Para aprobarla, quita ese cambio; o continúa y envíalo al final.",
};

export const wordsFor = (newUx: boolean): ReviewWords => (newUx ? NEW : OLD);

/** Tiempo estimado para revisar: 1 minuto por publicación, con mínimo de 2. */
export const estimateMinutes = (slideCount: number) => Math.max(2, Math.round(slideCount));

/** «quedan 3 días» / «vence hoy» / «venció hace 2 días» a partir de la fecha límite (AAAA-MM-DD) y el día de hoy (AAAA-MM-DD). */
export function daysLeftText(respondBy: string, today: string): { text: string; urgent: boolean } {
  const d = Math.round((new Date(`${respondBy}T00:00:00Z`).getTime() - new Date(`${today}T00:00:00Z`).getTime()) / 86_400_000);
  if (d < 0) return { text: `venció hace ${-d} ${-d === 1 ? "día" : "días"}`, urgent: true };
  if (d === 0) return { text: "vence hoy", urgent: true };
  if (d === 1) return { text: "queda 1 día", urgent: true };
  return { text: `quedan ${d} días`, urgent: d <= 2 };
}

/** Estados de una revisión, en palabras del cliente del piloto. */
export function reviewStateNew(r: { status: "PUBLICADA" | "EN_AJUSTES" | "APROBADA" | "BORRADOR"; round: number; startedAt: Date | string | null }) {
  if (r.status === "APROBADA") return { label: "Aprobada", tone: "g", button: "Ver revisión", action: "view" as const };
  if (r.status === "EN_AJUSTES") return { label: "Estamos haciendo tus cambios", tone: "o", button: "Ver avance", action: "view" as const };
  if (r.round > 1) return { label: "Ya hicimos tus cambios", tone: "b", button: "Ver mis cambios", action: "go" as const };
  if (r.startedAt) return { label: "Falta tu respuesta", tone: "o", button: "Continuar", action: "go" as const };
  return { label: "Falta tu respuesta", tone: "o", button: "Empezar", action: "go" as const };
}
