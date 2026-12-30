"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

export type TourStep = { id: string; title: string; text: string };

type Box = { top: number; left: number; width: number; height: number };

/** Primer elemento visible con ese ancla (`data-tour="…"`): así el mismo paso sirve en escritorio y en celular. */
function findTarget(id: string): HTMLElement | null {
  const all = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${id}"]`));
  return all.find((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden") ?? null;
}

/**
 * Recorrido guiado dinámico: resalta de verdad cada parte de la pantalla (no es una imagen), se adapta al tamaño de la ventana,
 * se salta los pasos cuyo elemento no está en pantalla y se puede cerrar o repetir en cualquier momento.
 * Teclado: → o Enter avanza, ← regresa, Esc cierra.
 */
export function GuidedTour({ steps, open, onClose, onFinish }: { steps: TourStep[]; open: boolean; onClose: () => void; onFinish?: () => void }) {
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [vp, setVp] = useState({ w: 0, h: 0 });
  const nextBtn = useRef<HTMLButtonElement>(null);

  // Solo los pasos cuyo elemento existe y se ve en esta pantalla
  const [visible, setVisible] = useState<TourStep[]>([]);
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => { setVisible(steps.filter((s) => findTarget(s.id))); setI(0); }, 60);
    return () => clearTimeout(t);
  }, [open, steps]);

  const step = visible[i];

  const measure = useCallback(() => {
    if (!step) return;
    const el = findTarget(step.id);
    if (!el) return setBox(null);
    const r = el.getBoundingClientRect();
    setBox({ top: r.top, left: r.left, width: r.width, height: r.height });
    setVp({ w: window.innerWidth, h: window.innerHeight });
  }, [step]);

  // Lleva el elemento a la vista y mide su posición; se vuelve a medir al cambiar el tamaño o al desplazarse
  useLayoutEffect(() => {
    if (!open || !step) return;
    findTarget(step.id)?.scrollIntoView({ block: "center", behavior: "smooth" });
    const t = setTimeout(measure, 350);
    let raf = 0;
    const again = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measure); };
    window.addEventListener("resize", again);
    window.addEventListener("scroll", again, true);
    return () => { clearTimeout(t); cancelAnimationFrame(raf); window.removeEventListener("resize", again); window.removeEventListener("scroll", again, true); };
  }, [open, step, measure]);

  const finish = useCallback(() => { onFinish?.(); onClose(); }, [onClose, onFinish]);
  const next = useCallback(() => (i >= visible.length - 1 ? finish() : setI((n) => n + 1)), [i, visible.length, finish]);
  const prev = () => setI((n) => Math.max(0, n - 1));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, next, finish]);

  useEffect(() => { if (open && step) nextBtn.current?.focus(); }, [open, step]);

  if (!open || !step || !box) return open && visible.length === 0 ? null : open ? <div className="fixed inset-0 z-[70] bg-black/50" /> : null;

  const pad = 8;
  const hole = { top: box.top - pad, left: box.left - pad, width: box.width + pad * 2, height: box.height + pad * 2 };
  // El globo va debajo del elemento si cabe; si no, arriba; y siempre dentro de la pantalla
  const TW = Math.min(340, vp.w - 24);
  const below = hole.top + hole.height + 12 + 190 < vp.h;
  const top = below ? hole.top + hole.height + 12 : Math.max(12, hole.top - 12 - 190);
  const left = Math.min(Math.max(12, hole.left + hole.width / 2 - TW / 2), vp.w - TW - 12);

  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Recorrido guiado">
      <div className="absolute inset-0" onClick={(e) => e.stopPropagation()} />
      <div className="pointer-events-none absolute rounded-2xl ring-4 ring-[#007AFF] transition-all duration-300" style={{ ...hole, boxShadow: "0 0 0 9999px rgba(0,0,0,.6)" }} />
      <div className="absolute rounded-2xl bg-white p-4 text-[#1d1d1f] shadow-2xl dark:bg-zinc-900 dark:text-zinc-100" style={{ top, left, width: TW }}>
        <p className="text-[11px] font-bold uppercase tracking-wide text-[#0066CC] dark:text-[#4DA3FF]">Paso {i + 1} de {visible.length}</p>
        <h3 className="mt-0.5 text-base font-semibold">{step.title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">{step.text}</p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <button type="button" onClick={finish} className="text-sm font-medium text-zinc-500 hover:underline">Saltar</button>
          <span className="flex gap-2">
            {i > 0 && <button type="button" onClick={prev} className="btn-outline px-3.5 py-2 text-sm">Atrás</button>}
            <button ref={nextBtn} type="button" onClick={next} className="btn px-4 py-2 text-sm">{i >= visible.length - 1 ? "¡Listo!" : "Siguiente"}</button>
          </span>
        </div>
      </div>
    </div>
  );
}
