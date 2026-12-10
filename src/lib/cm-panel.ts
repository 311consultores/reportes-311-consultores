import { getSetting } from "@/lib/branding";

/** Personas del equipo que ya usan el nuevo panel del Content Manager (piloto por persona; se activa en Configuración). */
export const CM_KEY = "cm_panel_users";

export async function cmPanelIds(): Promise<string[]> {
  try {
    return ((await getSetting(CM_KEY)) ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  } catch {
    return [];
  }
}

export async function hasCmPanel(userId: string): Promise<boolean> {
  return (await cmPanelIds()).includes(userId);
}

/** Hora actual en milisegundos (para cálculos de días de espera). */
export const nowMs = () => Date.now();
