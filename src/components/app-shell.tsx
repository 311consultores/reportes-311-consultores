"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2, ChevronDown, ChevronsLeft, ChevronsRight, Home, MoreHorizontal, FileSignature, HandCoins, Presentation, FileText, Gamepad2, Gauge, HardDrive, KanbanSquare, Menu, Smartphone, StickyNote, Receipt, ScrollText, Settings, Sparkles, Users, UserPlus, Wallet, X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollToTop } from "@/components/scroll-to-top";
import { CommandPalette, SearchButton, type Shortcut } from "@/components/command-palette";
import { BreadcrumbProvider, Breadcrumbs } from "@/components/breadcrumbs";
import { ListTools } from "@/components/list-tools";
import { PageHelp } from "@/components/page-help";
import { WelcomeTour } from "@/components/welcome-tour";

const ICONS = { inicio: Home, notas: StickyNote, app: Smartphone, tareas: KanbanSquare, reportes: FileText, clientes: Building2, registros: UserPlus, facturas: Receipt, finanzas: Wallet, desempeno: Gauge, retas: Gamepad2, documentos: FileSignature, revisiones: Presentation, reembolsos: HandCoins, general: Settings, log: ScrollText, usuarios: Users, novedades: Sparkles, almacenamiento: HardDrive };
export type IconName = keyof typeof ICONS;

export type NavItem = { href: string; label: string; icon: IconName; badge?: number; dot?: boolean; more?: boolean };
export type NavGroup = { id: string; title: string; items: NavItem[] };

const isActive = (path: string, href: string) =>
  href === "/" ? path === "/" : path === href || path.startsWith(href + "/");

const Badge = ({ n, className }: { n: number; className?: string }) => (
  <span className={cn("rounded-full bg-[#FF3B30] px-2 py-0.5 text-xs font-semibold text-white", className)}>{n}</span>
);

function NavLink({ it, path, collapsed }: { it: NavItem; path: string; collapsed: boolean }) {
  const Icon = ICONS[it.icon];
  const active = isActive(path, it.href);
  return (
    <Link
      href={it.href}
      title={collapsed ? it.label : undefined}
      aria-label={it.label}
      className={cn(
        "relative flex items-center rounded-xl text-sm font-medium transition-all duration-200 ease-out active:scale-[0.98]",
        collapsed ? "justify-center p-2.5" : "gap-2.5 px-3 py-2.5",
        active ? "bg-[#007AFF]/10 text-[#007AFF]" : "text-zinc-600 hover:bg-black/5 dark:text-zinc-300 dark:hover:bg-white/10",
      )}
    >
      <Icon size={18} />
      {!collapsed && <>{it.label}</>}
      {!!it.badge && (collapsed ? <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-[#FF3B30]" /> : <Badge n={it.badge} className="ml-auto" />)}
      {it.dot && !active && (collapsed ? <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-[#007AFF]" /> : <span className="ml-auto h-2.5 w-2.5 rounded-full bg-[#007AFF]" aria-label="Hay novedades" />)}
    </Link>
  );
}

function Group({ group, open, onToggle, path, collapsed }: { group: NavGroup; open: boolean; onToggle: () => void; path: string; collapsed: boolean }) {
  const total = group.items.reduce((s, i) => s + (i.badge ?? 0), 0);
  const main = group.items.filter((i) => !i.more);
  const extra = group.items.filter((i) => i.more);
  const extraActive = extra.some((i) => isActive(path, i.href));
  const [moreOpen, setMoreOpen] = useState(false);
  const showMore = moreOpen || extraActive;
  const expanded = collapsed || open || !group.title; // en modo íconos se ven todas las opciones
  return (
    <div>
      {group.title && !collapsed && (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          data-tour={`group-${group.id}`}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold uppercase tracking-wide text-zinc-500 transition-all duration-200 ease-out hover:bg-black/5 dark:hover:bg-white/10"
        >
          <span className="flex-1 text-left">{group.title}</span>
          {!open && total > 0 && <Badge n={total} />}
          {!open && group.items.some((i) => i.dot) && <span className="h-2 w-2 rounded-full bg-[#007AFF]" aria-label="Hay novedades" />}
          <ChevronDown size={14} className={cn("transition-transform duration-200 ease-out", !open && "-rotate-90")} />
        </button>
      )}
      {collapsed && group.title && <div className="mx-3 my-1 border-t border-black/5 dark:border-white/10" />}
      {expanded && (
        <div className="mt-0.5 space-y-0.5">
          {main.map((it) => <NavLink key={it.href} it={it} path={path} collapsed={collapsed} />)}
          {extra.length > 0 && !collapsed && (
            <>
              <button
                type="button"
                onClick={() => setMoreOpen((m) => !m)}
                aria-expanded={showMore}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-500 transition-all duration-200 ease-out hover:bg-black/5 dark:hover:bg-white/10"
              >
                <MoreHorizontal size={16} /> {showMore ? "Menos" : "Más"}
                {!showMore && extra.some((i) => i.badge) && <Badge n={extra.reduce((s, i) => s + (i.badge ?? 0), 0)} className="ml-auto" />}
              </button>
              {showMore && extra.map((it) => <NavLink key={it.href} it={it} path={path} collapsed={false} />)}
            </>
          )}
          {extra.length > 0 && collapsed && extra.map((it) => <NavLink key={it.href} it={it} path={path} collapsed />)}
        </div>
      )}
    </div>
  );
}

const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };

/** Estructura de la aplicación: menú lateral (grupos que se recuerdan, modo íconos), buscador ⌘K, migas de pan y barra inferior en celular. */
export function AppShell({
  brand, groups, bottomGroups, footer, mobileTabs, actions = [], canSearch = true, role, children,
}: {
  brand: React.ReactNode;
  groups: NavGroup[];
  bottomGroups: NavGroup[];
  footer: React.ReactNode;
  mobileTabs: NavItem[];
  actions?: Shortcut[];
  canSearch?: boolean;
  role: string;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const all = [...groups, ...bottomGroups];
  const activeGroup = all.filter((g) => g.title).find((g) => g.items.some((i) => isActive(path, i.href)))?.id;
  const [openMap, setOpenMap] = useState<Record<string, boolean>>(() => Object.fromEntries(all.map((g) => [g.id, g.id === activeGroup])));
  const [drawer, setDrawer] = useState(false);
  const [savedCollapsed, setCollapsed] = useState(false);
  const [desktop, setDesktop] = useState(false);
  const collapsed = savedCollapsed && desktop; // el modo íconos solo aplica en computadora; el menú de celular siempre es completo

  // Se recuerdan los grupos abiertos y el modo íconos (por navegador)
  useEffect(() => {
    try {
      const saved = JSON.parse(read("nav_open") ?? "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- se restauran las preferencias guardadas del navegador
      if (saved && typeof saved === "object") setOpenMap((m) => ({ ...m, ...saved }));
    } catch { /* valor dañado */ }
    setCollapsed(read("nav_collapsed") === "1");
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const saveOpen = (m: Record<string, boolean>) => write("nav_open", JSON.stringify(m));

  // Al entrar a una pantalla nueva: su grupo se abre (sin cerrar los demás) y el menú móvil se cierra
  const [seenPath, setSeenPath] = useState(path);
  if (seenPath !== path) {
    setSeenPath(path);
    setDrawer(false);
    if (activeGroup && !openMap[activeGroup]) {
      const next = { ...openMap, [activeGroup]: true };
      setOpenMap(next);
      saveOpen(next);
    }
  }

  const toggle = (id: string) => {
    const next = { ...openMap, [id]: !openMap[id] };
    setOpenMap(next);
    saveOpen(next);
  };
  const toggleCollapsed = () => { setCollapsed(!savedCollapsed); write("nav_collapsed", savedCollapsed ? "0" : "1"); };

  // Atajos del buscador: ir a cada pantalla del menú + acciones frecuentes
  const shortcuts: Shortcut[] = [...actions, ...all.flatMap((g) => g.items).map((i) => ({ label: `Ir a ${i.label}`, href: i.href }))];
  const moreBadge = all.flatMap((g) => g.items).filter((i) => !mobileTabs.some((t) => t.href === i.href)).reduce((s, i) => s + (i.badge ?? 0), 0);

  return (
    <BreadcrumbProvider>
      <div className="flex min-h-screen">
        <header className="glass fixed inset-x-0 top-0 z-20 flex h-14 items-center gap-3 border-x-0 border-t-0 px-4 lg:hidden">
          <button type="button" aria-label="Abrir menú" onClick={() => setDrawer(true)} className="rounded-xl p-2 transition-all duration-200 ease-out hover:bg-black/5 active:scale-[0.95] dark:hover:bg-white/10">
            <Menu size={20} />
          </button>
          <span className="flex-1 text-sm font-semibold tracking-tight">Portal de Operaciones</span>
          <SearchButton compact />
          <PageHelp role={role} />
        </header>

        {drawer && <div className="fixed inset-0 z-30 bg-black/30 backdrop-blur-sm lg:hidden" onClick={() => setDrawer(false)} aria-hidden />}

        <aside
          className={cn(
            "glass fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-y-0 border-l-0 p-4 transition-transform duration-200 ease-out",
            "lg:sticky lg:top-0 lg:z-10 lg:h-screen lg:translate-x-0",
            collapsed && "lg:w-[72px] lg:px-2",
            drawer ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className={cn("mb-6 flex items-start justify-between px-3 pt-2", collapsed && "lg:mb-3 lg:justify-center lg:px-0")}>
            <div className={cn(collapsed && "lg:hidden")}>{brand}</div>
            <button type="button" aria-label="Cerrar menú" onClick={() => setDrawer(false)} className="rounded-xl p-1.5 hover:bg-black/5 lg:hidden dark:hover:bg-white/10">
              <X size={18} />
            </button>
            <button type="button" aria-label={collapsed ? "Expandir menú" : "Contraer menú"} title={collapsed ? "Expandir menú" : "Contraer menú"} onClick={toggleCollapsed}
              className="hidden rounded-xl p-1.5 text-zinc-500 transition-all duration-200 ease-out hover:bg-black/5 lg:block dark:hover:bg-white/10">
              {collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
            </button>
          </div>
          <nav data-tour="menu" aria-label="Menú principal" className="flex-1 space-y-2 overflow-y-auto">
            {groups.map((g) => <Group key={g.id} group={g} open={!!openMap[g.id]} onToggle={() => toggle(g.id)} path={path} collapsed={collapsed} />)}
          </nav>
          <div className="space-y-2 border-t border-black/5 pt-3 dark:border-white/10">
            {bottomGroups.map((g) => <Group key={g.id} group={g} open={!!openMap[g.id]} onToggle={() => toggle(g.id)} path={path} collapsed={collapsed} />)}
            <div className={cn(collapsed && "lg:hidden")}>{footer}</div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-4 pb-24 pt-20 lg:p-10 lg:pb-10">
          <div className="mb-5 flex items-center justify-between gap-3">
            <Breadcrumbs />
            <div className="hidden shrink-0 items-center gap-2 lg:flex"><div className="w-64"><SearchButton /></div><PageHelp role={role} /></div>
          </div>
          <Suspense fallback={null}><ListTools /></Suspense>
          {children}
        </main>

        <nav aria-label="Navegación rápida" data-tour="mobile-nav" className="glass fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-x-0 border-b-0 px-1 pb-[env(safe-area-inset-bottom)] lg:hidden">
          {mobileTabs.slice(0, 4).map((t) => {
            const Icon = ICONS[t.icon];
            const active = isActive(path, t.href);
            return (
              <Link key={t.href} href={t.href} className={cn("relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors", active ? "text-[#0066CC] dark:text-[#4DA3FF]" : "text-zinc-500")}>
                <Icon size={22} />
                {t.label}
                {!!t.badge && <span className="absolute right-[22%] top-1 rounded-full bg-[#FF3B30] px-1.5 text-[10px] font-semibold leading-4 text-white">{t.badge}</span>}
              </Link>
            );
          })}
          <button type="button" onClick={() => setDrawer(true)} className="relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-zinc-500">
            <Menu size={22} />
            Más
            {moreBadge > 0 && <span className="absolute right-[22%] top-1 rounded-full bg-[#FF3B30] px-1.5 text-[10px] font-semibold leading-4 text-white">{moreBadge}</span>}
          </button>
        </nav>

        <WelcomeTour role={role} groups={all} />
        <CommandPalette shortcuts={shortcuts} canSearch={canSearch} />
        <ScrollToTop />
      </div>
    </BreadcrumbProvider>
  );
}
