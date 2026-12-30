"use client";

import { useEffect, useRef, useState } from "react";

/** Un «?» que al tocarlo (o al pasar el cursor) explica en una frase qué significa algo. Funciona en celular. */
export function HelpTip({ text, label = "¿Qué mide esto?" }: { text: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <span ref={ref} className="relative inline-block align-middle" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen((v) => !v)} className="relative ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-black/10 text-[10px] font-bold text-zinc-700 hover:bg-black/20 dark:bg-white/15 dark:text-zinc-300">?</button>
      {open && <span role="tooltip" className="absolute left-1/2 top-full z-30 mt-1.5 w-56 -translate-x-1/2 rounded-xl bg-zinc-900 px-3 py-2 text-left text-xs font-normal normal-case leading-snug text-white shadow-lg">{text}</span>}
    </span>
  );
}
