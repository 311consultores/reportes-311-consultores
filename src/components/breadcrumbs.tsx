"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";

const LABELS: Record<string, string> = {
  reportes: "Reportes", nuevo: "Nuevo", tareas: "Tareas", revisiones: "Revisiones", notas: "Notas", facturas: "Facturas", documentos: "Documentos",
  registros: "Registro de clientes", clientes: "Clientes y proyectos", finanzas: "Finanzas", desempeno: "Desempeño", reembolsos: "Reembolsos",
  configuracion: "Configuración", eliminaciones: "Log", usuarios: "Usuarios", aplicacion: "App y avisos", almacenamiento: "Almacenamiento",
  novedades: "Novedades", perfil: "Mi perfil", retas: "Las Retas", editar: "Editar", persona: "Persona", caja: "Caja",
};

type Ctx = { labels: Record<string, string>; set: (path: string, label: string) => void };
const CrumbContext = createContext<Ctx>({ labels: {}, set: () => {} });

export function BreadcrumbProvider({ children }: { children: React.ReactNode }) {
  const [labels, setLabels] = useState<Record<string, string>>({});
  const set = (path: string, label: string) => setLabels((l) => (l[path] === label ? l : { ...l, [path]: label }));
  return <CrumbContext.Provider value={{ labels, set }}>{children}</CrumbContext.Provider>;
}

/** Lo coloca una pantalla de detalle para dar nombre a su miga de pan (por ejemplo el folio del reporte). */
export function BreadcrumbLabel({ text }: { text: string }) {
  const path = usePathname();
  const { set } = useContext(CrumbContext);
  useEffect(() => { set(path, text); });
  return null;
}

/** Migas de pan: Inicio › Reportes › 311CEM014. Solo en pantallas internas (dos o más niveles). */
export function Breadcrumbs() {
  const path = usePathname();
  const { labels } = useContext(CrumbContext);
  const parts = path.split("/").filter(Boolean);
  if (parts.length < 2) return <span />;
  const crumbs = parts.map((seg, i) => {
    const href = "/" + parts.slice(0, i + 1).join("/");
    const known = labels[href] ?? LABELS[seg];
    const label = known ?? (/^[0-9a-f-]{20,}$/i.test(seg) ? "Detalle" : decodeURIComponent(seg).replace(/^./, (c) => c.toUpperCase()));
    return { href, label, last: i === parts.length - 1 };
  });
  return (
    <nav aria-label="Ruta" className="flex min-w-0 flex-wrap items-center gap-1 text-sm text-zinc-500">
      <Link href="/" className="transition-colors hover:text-[#007AFF]">Inicio</Link>
      {crumbs.map((c) => (
        <span key={c.href} className="flex min-w-0 items-center gap-1">
          <ChevronRight size={14} className="shrink-0 opacity-60" />
          {c.last ? <span className="truncate font-medium text-zinc-800 dark:text-zinc-100" aria-current="page">{c.label}</span> : <Link href={c.href} className="truncate transition-colors hover:text-[#007AFF]">{c.label}</Link>}
        </span>
      ))}
    </nav>
  );
}
