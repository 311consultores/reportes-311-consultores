/** Avisos flotantes (toasts). Se pueden lanzar desde cualquier parte del navegador. */
export type ToastKind = "success" | "error" | "info";
export type ToastInput = { message: string; kind?: ToastKind; actionLabel?: string; onAction?: () => void | Promise<void>; duration?: number };

const EVENT = "app-toast";

function emit(t: ToastInput) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<ToastInput>(EVENT, { detail: t }));
}

export const toast = {
  success: (message: string) => emit({ message, kind: "success" }),
  /** Los errores se quedan hasta que se cierran. */
  error: (message: string) => emit({ message, kind: "error" }),
  info: (message: string) => emit({ message, kind: "info" }),
  /** Aviso con botón, por ejemplo «Deshacer» (dura unos segundos más). */
  action: (message: string, actionLabel: string, onAction: () => void | Promise<void>, duration = 8000) => emit({ message, kind: "info", actionLabel, onAction, duration }),
};
export const TOAST_EVENT = EVENT;
