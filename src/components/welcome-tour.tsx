"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { GuidedTour, type TourStep } from "@/components/guided-tour";

export const TOUR_EVENT = "abrir-recorrido";
const KEY = (role: string) => `tour_bienvenida_v1_${role}`;

const GROUP_TEXT: Record<string, string> = {
  operacion: "Tu trabajo del día a día.",
  administracion: "Cobros, documentos y control de la empresa.",
  configuracion: "Tu app, tus avisos y los ajustes del portal.",
};

/**
 * Recorrido de bienvenida por rol: se muestra solo la primera vez que alguien entra a Inicio y se puede repetir
 * desde el botón «?». Los pasos se arman con el menú real de cada perfil, así que nunca habla de algo que la persona no ve.
 */
export function WelcomeTour({ role, groups }: { role: string; groups: { id: string; title: string; items: { label: string }[] }[] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  // En celular el menú lateral está fuera de pantalla: esos pasos se omiten y se explica la barra inferior
  const desktop = useSyncExternalStore((cb) => { const m = matchMedia("(min-width: 1024px)"); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); }, () => matchMedia("(min-width: 1024px)").matches, () => true);

  const steps: TourStep[] = useMemo(() => {
    const s: TourStep[] = !desktop ? [] : [
      { id: "menu", title: "Tu menú", text: "Desde aquí llegas a todo lo que tu perfil puede hacer. Los números rojos son pendientes que necesitan tu atención." },
    ];
    for (const g of desktop ? groups.filter((g) => g.title) : []) {
      s.push({ id: `group-${g.id}`, title: g.title, text: `${GROUP_TEXT[g.id] ?? ""} Aquí encontrarás: ${g.items.map((i) => i.label).join(", ")}.`.trim() });
    }
    s.push(
      { id: "search", title: "Buscador", text: "Encuentra reportes, clientes, tareas, revisiones, facturas y notas desde cualquier pantalla. Atajo: ⌘K (Ctrl+K en Windows)." },
      { id: "help", title: "Ayuda de cada pantalla", text: "Este botón explica la pantalla en la que estás, y desde ahí puedes repetir este recorrido y descargar el manual." },
      { id: "mobile-nav", title: "Barra inferior", text: "En el celular, tus accesos principales están aquí abajo. «Más» abre el menú completo." },
    );
    return s;
  }, [groups, desktop]);

  // Primera vez: solo en Inicio, con un pequeño retraso para que la pantalla termine de cargar
  useEffect(() => {
    if (path !== "/") return;
    let seen = true;
    try { seen = localStorage.getItem(KEY(role)) === "1"; } catch { /* sin almacenamiento: no se muestra solo */ }
    if (seen) return;
    const t = setTimeout(() => setOpen(true), 1200);
    return () => clearTimeout(t);
  }, [path, role]);

  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener(TOUR_EVENT, on);
    return () => window.removeEventListener(TOUR_EVENT, on);
  }, []);

  const done = () => { try { localStorage.setItem(KEY(role), "1"); } catch { /* sin almacenamiento */ } };
  return <GuidedTour steps={steps} open={open} onClose={() => { done(); setOpen(false); }} onFinish={done} />;
}
