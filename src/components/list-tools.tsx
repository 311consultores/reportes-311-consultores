"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bookmark, Check, Columns3, Rows3, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDialogs } from "@/components/dialogs";
import { deleteView, saveView } from "@/app/actions/views";

type TableInfo = { id: string; labels: string[]; rows: number };
type View = { id: string; name: string; query: string };

const LS = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } },
};

// Parámetros que solo ordenan o abren algo: no cuentan como filtros
const NOT_FILTERS = new Set(["sort", "dir", "orden", "pagina", "page", "tarea", "nota", "historial", "slide"]);
const KEY_LABEL: Record<string, string> = {
  estado: "Estado", status: "Estado", tipo: "Tipo", cliente: "Cliente", proyecto: "Proyecto", fecha: "Fecha por", mes: "Mes", q: "Búsqueda",
  periodo: "Periodo", desde: "Desde", hasta: "Hasta", cuenta: "Cuenta", rol: "Rol", persona: "Persona",
};
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function valueLabel(key: string, value: string): string {
  const field = typeof document === "undefined" ? null : document.querySelector<HTMLSelectElement>(`select[name="${CSS.escape(key)}"]`);
  const opt = field && [...field.options].find((o) => o.value === value);
  if (opt?.text.trim()) return opt.text.trim();
  if (/^\d{4}-\d{2}$/.test(value)) return `${MONTHS[Number(value.slice(5)) - 1] ?? value.slice(5)} ${value.slice(0, 4)}`;
  if (/^[A-Z_]+$/.test(value)) { const t = value.replace(/_/g, " ").toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); }
  return value.length > 30 ? value.slice(0, 29) + "…" : value;
}

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, " ");

/** Barra de herramientas de las listas: columnas, modo compacto, vistas guardadas, filtros activos y conteo.
 *  Además prepara todas las tablas del sistema (encabezado fijo, texto largo con «…», tarjetas en celular). */
export function ListTools() {
  const path = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const { askReason, confirm } = useDialogs();
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [hidden, setHidden] = useState<string[]>([]); // columnas ocultas de la tabla principal (por nombre)
  const [compact, setCompact] = useState(false);
  const [menu, setMenu] = useState<"" | "cols" | "views">("");
  const [views, setViews] = useState<View[] | null>(null);
  const [msg, setMsg] = useState("");
  const wrap = useRef<HTMLDivElement>(null);
  const hiddenRef = useRef<string[]>([]);
  const query = search.toString();

  const primary = tables.length ? tables.reduce((a, b) => (b.labels.length > a.labels.length ? b : a)) : null;
  const storeKey = `tabla_cols:${path}`;

  // Modo compacto (se recuerda)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- se restauran las preferencias guardadas del navegador
    setCompact(LS.get("tabla_compacto") === "1");
  }, []);
  useEffect(() => { document.documentElement.dataset.density = compact ? "compact" : "normal"; }, [compact]);

  // Columnas ocultas de esta pantalla
  useEffect(() => {
    let saved: string[] = [];
    try { const v = JSON.parse(LS.get(storeKey) ?? "[]"); if (Array.isArray(v)) saved = v.filter((x) => typeof x === "string"); } catch { /* dañado */ }
    hiddenRef.current = saved;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- se restauran las preferencias guardadas del navegador
    setHidden(saved);
    setViews(null);
    setMenu("");
  }, [storeKey]);
  useEffect(() => { hiddenRef.current = hidden; }, [hidden]);

  // Preparar las tablas de la pantalla (y volver a hacerlo cuando cambia el contenido)
  const scan = useCallback(() => {
    const main = document.querySelector("main");
    if (!main) return;
    const found = [...main.querySelectorAll<HTMLTableElement>("table")].filter(
      (t) => !t.hasAttribute("data-notools") && (t.tHead?.rows[0]?.cells.length ?? 0) >= 2 && !t.closest('[role="dialog"]'),
    );
    const infos: TableInfo[] = [];
    let css = "";
    found.forEach((t, i) => {
      const id = `t${i}`;
      t.setAttribute("data-tid", id);
      const head = [...t.tHead!.rows[0].cells];
      const labels = head.map((th) => (th.textContent ?? "").replace(/[↕↑↓]/g, "").replace(/\s+/g, " ").trim());
      const cards = head.length >= 3 && !t.hasAttribute("data-nocards");
      t.toggleAttribute("data-cards", cards);
      // Encabezado fijo: si la tabla está en un contenedor con desplazamiento, ese contenedor limita su alto
      const parent = t.parentElement;
      const scrolls = !!parent && /auto|scroll/.test(getComputedStyle(parent).overflowX);
      if (parent) parent.classList.toggle("tbl-scroll", scrolls);
      t.toggleAttribute("data-wrap", scrolls);
      // Texto largo: se corta con «…» y se ve completo al pasar el cursor
      [...t.tBodies].forEach((b) => [...b.rows].forEach((r) => [...r.cells].forEach((c) => {
        const txt = (c.textContent ?? "").replace(/\s+/g, " ").trim();
        if (c.childElementCount === 0 && txt.length > 48 && c.colSpan === 1) {
          if (!c.classList.contains("tbl-cut")) c.classList.add("tbl-cut");
          if (c.title !== txt) c.title = txt;
        }
      })));
      const sel = `table[data-tid="${id}"]`;
      labels.forEach((l, k) => { if (l && hiddenRef.current.includes(l)) css += `${sel} :is(th,td):not([colspan]):nth-child(${k + 1}){display:none}\n`; });
      if (cards) {
        css += `@media (max-width:767px){\n`;
        labels.forEach((l, k) => { if (k > 0 && l) css += `${sel} td:nth-child(${k + 1})::before{content:"${esc(l)}"}\n`; });
        css += `}\n`;
      }
      const rows = [...(t.tBodies[0]?.rows ?? [])].filter((r) => !r.querySelector("td[colspan]")).length;
      infos.push({ id, labels, rows });
    });
    let style = document.getElementById("list-tools-css");
    if (!style) { style = document.createElement("style"); style.id = "list-tools-css"; document.head.appendChild(style); }
    if (style.textContent !== css) style.textContent = css;
    setTables((prev) => (JSON.stringify(prev) === JSON.stringify(infos) ? prev : infos));
  }, []);

  useEffect(() => {
    scan();
    const main = document.querySelector("main");
    if (!main) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const obs = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(scan, 120); });
    obs.observe(main, { childList: true, subtree: true });
    return () => { obs.disconnect(); clearTimeout(timer); };
  }, [scan, path, query, hidden]);

  // Cerrar menús al hacer clic fuera
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setMenu(""); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const loadViews = useCallback(async () => {
    try {
      const res = await fetch(`/api/vistas?path=${encodeURIComponent(path)}`);
      setViews(res.ok ? await res.json() : []);
    } catch { setViews([]); }
  }, [path]);

  const toggleCol = (label: string) => {
    const visible = primary!.labels.filter((l) => l && !hidden.includes(l));
    if (!hidden.includes(label) && visible.length <= 1) return; // siempre debe quedar una columna
    const next = hidden.includes(label) ? hidden.filter((h) => h !== label) : [...hidden, label];
    setHidden(next);
    LS.set(storeKey, JSON.stringify(next));
  };
  const toggleCompact = () => { const n = !compact; setCompact(n); LS.set("tabla_compacto", n ? "1" : "0"); };

  const chips = [...search.entries()].filter(([k, v]) => v && !NOT_FILTERS.has(k)).map(([k, v]) => ({ key: k, text: `${KEY_LABEL[k] ?? k.charAt(0).toUpperCase() + k.slice(1)}: ${valueLabel(k, v)}` }));
  const without = (keys: string[]) => {
    const p = new URLSearchParams(query);
    keys.forEach((k) => p.delete(k));
    const s = p.toString();
    router.push(s ? `${path}?${s}` : path);
  };
  const clearAll = () => without(chips.map((c) => c.key));

  const onSave = async () => {
    setMenu("");
    const name = await askReason({ title: "Guardar vista", message: "Se guardan los filtros que tienes ahora para abrirlos con un clic. Solo tú la ves.", reasonLabel: "Nombre de la vista", minLength: 2, confirmLabel: "Guardar" });
    if (!name) return;
    const res = await saveView(path, name, query);
    if (!res.ok) { setMsg(res.error); setTimeout(() => setMsg(""), 4000); return; }
    setMsg("Vista guardada ✓");
    setTimeout(() => setMsg(""), 2500);
    loadViews();
  };
  const onDelete = async (v: View) => {
    if (!(await confirm({ title: "Borrar vista", message: `¿Borrar la vista «${v.name}»?`, confirmLabel: "Borrar", danger: true }))) return;
    await deleteView(v.id);
    loadViews();
  };

  const isDetail = /\/[0-9a-f-]{20,}/i.test(path); // en una pantalla de detalle no se muestran las herramientas de lista
  if (!primary || isDetail || primary.labels.length < 4) return null;
  const pill = "glass inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium text-zinc-600 transition-all duration-200 ease-out hover:bg-black/5 dark:text-zinc-300 dark:hover:bg-white/10";
  const hasFilters = chips.length > 0;
  const hiddenCount = primary.labels.filter((l) => l && hidden.includes(l)).length;

  return (
    <div className="mb-4 space-y-2" ref={wrap}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <button type="button" className={pill} onClick={() => setMenu(menu === "cols" ? "" : "cols")} aria-expanded={menu === "cols"}>
            <Columns3 size={15} /> Columnas{hiddenCount > 0 && <span className="rounded-full bg-[#007AFF] px-1.5 text-xs text-white">{hiddenCount} ocultas</span>}
          </button>
          {menu === "cols" && (
            <div className="card absolute left-0 z-30 mt-1 max-h-72 w-60 space-y-0.5 overflow-y-auto p-2 shadow-xl">
              {primary.labels.map((l, i) => l && (
                <button key={i} type="button" onClick={() => toggleCol(l)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-black/5 dark:hover:bg-white/10">
                  <span className={cn("flex h-4 w-4 items-center justify-center rounded border", hidden.includes(l) ? "border-zinc-400" : "border-[#007AFF] bg-[#007AFF] text-white")}>{!hidden.includes(l) && <Check size={12} />}</span>
                  {l}
                </button>
              ))}
              {hiddenCount > 0 && <button type="button" onClick={() => { setHidden([]); LS.set(storeKey, "[]"); }} className="link w-full px-2 pt-1 text-left text-sm">Mostrar todas</button>}
            </div>
          )}
        </div>
        <button type="button" className={cn(pill, compact && "!bg-[#007AFF]/10 text-[#0066CC] dark:text-[#4DA3FF]")} onClick={() => { setMenu(""); toggleCompact(); }} aria-pressed={compact}>
          <Rows3 size={15} /> Compacto
        </button>
        <div className="relative">
          <button type="button" className={pill} onClick={() => { const o = menu === "views" ? "" : "views"; setMenu(o); if (o && views === null) loadViews(); }} aria-expanded={menu === "views"}>
            <Bookmark size={15} /> Vistas
          </button>
          {menu === "views" && (
            <div className="card absolute left-0 z-30 mt-1 w-72 space-y-0.5 p-2 shadow-xl">
              {views === null && <p className="meta px-2 py-1">Cargando…</p>}
              {views?.length === 0 && <p className="meta px-2 py-1">Aún no tienes vistas guardadas en esta pantalla.</p>}
              {views?.map((v) => (
                <div key={v.id} className="flex items-center gap-1">
                  <button type="button" onClick={() => { setMenu(""); router.push(`${path}?${v.query}`); }} className="min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 text-left text-sm hover:bg-black/5 dark:hover:bg-white/10">{v.name}</button>
                  <button type="button" aria-label={`Borrar la vista ${v.name}`} onClick={() => onDelete(v)} className="rounded-lg p-1.5 text-zinc-400 hover:bg-black/5 hover:text-red-500 dark:hover:bg-white/10"><Trash2 size={14} /></button>
                </div>
              ))}
              <div className="mt-1 border-t border-black/5 pt-1 dark:border-white/10">
                <button type="button" disabled={!hasFilters} onClick={onSave} className="w-full rounded-lg px-2 py-1.5 text-left text-sm font-medium text-[#0066CC] dark:text-[#4DA3FF] hover:bg-black/5 disabled:cursor-not-allowed disabled:text-zinc-400 disabled:hover:bg-transparent dark:hover:bg-white/10">
                  + Guardar filtros actuales
                </button>
                {!hasFilters && <p className="meta px-2 pb-1 text-xs">Aplica algún filtro para poder guardarlo.</p>}
              </div>
            </div>
          )}
        </div>
        <span className="meta ml-auto">{primary.rows} {primary.rows === 1 ? "resultado" : "resultados"}</span>
        {msg && <span className="text-sm font-medium text-[#0066CC] dark:text-[#4DA3FF]" role="status">{msg}</span>}
      </div>

      {hasFilters && (
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((c) => (
            <span key={c.key} className="inline-flex items-center gap-1 rounded-full bg-[#007AFF]/10 px-3 py-1 text-xs font-medium text-[#0066CC] dark:text-[#4DA3FF]">
              {c.text}
              <button type="button" aria-label={`Quitar filtro ${c.text}`} onClick={() => without([c.key])} className="rounded-full p-0.5 hover:bg-[#007AFF]/20"><X size={12} /></button>
            </span>
          ))}
          {chips.length > 1 && <button type="button" onClick={clearAll} className="link text-xs">Limpiar todo</button>}
        </div>
      )}
      {hasFilters && primary.rows === 0 && (
        <p className="meta rounded-xl bg-amber-500/10 px-3 py-2 text-amber-800 dark:text-amber-300">
          No hay resultados con estos filtros. Quita alguno con la ✕ de arriba o <button type="button" onClick={clearAll} className="link">limpia todos los filtros</button>.
        </p>
      )}
    </div>
  );
}
