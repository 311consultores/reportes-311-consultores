import { getSetting } from "@/lib/branding";

export const WHATSAPP_KEY = "revisiones_whatsapp";

/** Convierte lo capturado en Configuración (número o enlace de grupo) en un enlace de WhatsApp; null si no es válido. */
export function whatsappLink(raw: string, text?: string): string | null {
  const t = raw.trim();
  if (!t) return null;
  if (/^https:\/\/(chat\.whatsapp\.com|wa\.me|api\.whatsapp\.com)\/[^\s]+$/i.test(t)) {
    if (/^https:\/\/wa\.me\/\d+/i.test(t) && text && !t.includes("?")) return `${t}?text=${encodeURIComponent(text)}`;
    return t; // enlace de grupo: WhatsApp no permite mensaje precargado
  }
  const digits = t.replace(/[\s\-().+]/g, "");
  if (/^\d{10,15}$/.test(digits)) return `https://wa.me/${digits.length === 10 ? `52${digits}` : digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
  return null;
}

/** Enlace del botón «¿Dudas? Escríbenos» (null si todavía no se captura en Configuración). */
export async function getHelpWhatsapp(text?: string): Promise<string | null> {
  try {
    return whatsappLink((await getSetting(WHATSAPP_KEY)) ?? "", text);
  } catch {
    return null;
  }
}
