"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SearchHit } from "@/app/api/busqueda/route";

export type Shortcut = { label: string; href: string };

const OPEN_EVENT = "abrir-buscador";
const TYPE_LABEL: Record<SearchHit["type"], string> = { REPORTE: "Reportes", CLIENTE: "Clientes", PROYECTO: "Proyectos", TAREA: "Tareas", REVISION: "Revisiones", FACTURA: "Facturas", NOTA: "Notas" };

/** Botón que abre el buscador global (⌘K). */
export function SearchButton({ compact = false, className }: { compact?: boolean; className?: string }) {
  const isMac = useSyncExternalStore(() => () => {}, () => /Mac|iPhone|iPad/.test(navigator.platform), () => false);
  const hint = isMac ? "⌘K" : "Ctrl K";
  return (
    <button type="button" data-tour="search" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))} aria-label="Buscar"
      className={cn(compact ? "rounded-xl p-2 transition-all duration-200 ease-out hover:bg-black/5 active:scale-[0.95] dark:hover:bg-white/10" : "glass flex w-full max-w-xs items-center gap-2 rounded-xl px-3 py-2 text-sm text-zinc-500 transition-all duration-200 ease-out hover:bg-black/5 dark:hover:bg-white/10", className)}>
      <Search size={compact ? 20 : 16} />
      {!compact && <><span className="flex-1 text-left">Buscar…</span><kbd className="rounded border border-black/10 px-1.5 text-xs dark:border-white/20">{hint}</kbd></>}
    </button>
  );
}

/** Buscador global: ⌘K / Ctrl+K. Sin texto muestra atajos; con texto, resultados según el perfil. */
export function CommandPalette({ shortcuts, canSearch = true }: { shortcuts: Shortcut[]; canSearch?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [done, setDone] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const query = q.trim();
  const searching = canSearch && query.length >= 2;
  const loading = searching && done !== query;

  const close = useCallback(() => { setOpen(false); setQ(""); setHits([]); setDone(""); setActive(0); }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener(OPEN_EVENT, onOpen); };
  }, []);

  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 30); }, [open]);

  useEffect(() => {
    if (!searching) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/busqueda?q=${encodeURIComponent(query)}`, { signal: ctrl.signal });
        if (!res.ok) return;
        setHits(await res.json());
        setActive(0);
        setDone(query);
      } catch { /* cancelada */ }
    }, 250);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [query, searching]);

  if (!open) return null;

  const filteredShortcuts = shortcuts.filter((s) => !query || s.label.toLowerCase().includes(query.toLowerCase()));
  const items: { key: string; label: string; sub?: string; href: string; group: string }[] = [
    ...(searching ? hits.map((h) => ({ key: `${h.type}-${h.id}`, label: h.title, sub: h.sub, href: h.href, group: TYPE_LABEL[h.type] })) : []),
    ...filteredShortcuts.map((s) => ({ key: `s-${s.href}-${s.label}`, label: s.label, href: s.href, group: "Atajos" })),
  ];
  const go = (href: string) => { close(); router.push(href); };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") close();
    else if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter" && items[active]) go(items[active].href);
  };

  let lastGroup = "";
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 p-4 pt-[12vh] backdrop-blur-sm" onClick={close} role="dialog" aria-modal aria-label="Buscador">
      <div className="glass w-full max-w-xl overflow-hidden rounded-2xl shadow-2xl" onClick={(e) => e.stopPropagation()} onKeyDown={onKeyDown}>
        <div className="flex items-center gap-2 border-b border-black/5 px-4 dark:border-white/10">
          <Search size={18} className="text-zinc-500" />
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }} placeholder={canSearch ? "Buscar reportes, clientes, tareas, facturas… o ir a una pantalla" : "Ir a una pantalla…"}
            className="w-full bg-transparent py-3.5 text-sm outline-none" />
          <kbd className="rounded border border-black/10 px-1.5 text-xs text-zinc-500 dark:border-white/20">Esc</kbd>
        </div>
        <div className="max-h-[55vh] overflow-y-auto p-2">
          {loading && <p className="meta px-3 py-2">Buscando…</p>}
          {!loading && searching && hits.length === 0 && <p className="meta px-3 py-2">Sin resultados para «{query}».</p>}
          {items.map((it, i) => {
            const header = it.group !== lastGroup ? it.group : null;
            lastGroup = it.group;
            return (
              <div key={it.key}>
                {header && <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">{header}</p>}
                <button type="button" onClick={() => go(it.href)} onMouseMove={() => setActive(i)}
                  className={cn("flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm", i === active ? "bg-[#007AFF]/10 text-[#0066CC] dark:text-[#4DA3FF]" : "")}>
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{it.label}</span>
                    {it.sub && <span className="meta block truncate">{it.sub}</span>}
                  </span>
                  {i === active && <CornerDownLeft size={14} className="shrink-0" />}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
