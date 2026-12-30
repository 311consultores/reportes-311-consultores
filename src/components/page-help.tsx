"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { CircleHelp, Download, PlayCircle } from "lucide-react";
import { Modal } from "@/components/modal";
import { helpFor } from "@/lib/page-help";
import { manualsFor } from "@/lib/manuals";
import { TOUR_EVENT } from "@/components/welcome-tour";

/** Botón «?» de cada pantalla: explica para qué sirve, cómo se usa, y ofrece el recorrido de bienvenida y el manual. */
export function PageHelp({ role, className }: { role: string; className?: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const help = helpFor(path);
  const manuals = manualsFor(role);
  return (
    <>
      <button type="button" data-tour="help" onClick={() => setOpen(true)} aria-label="Ayuda de esta pantalla" title="Ayuda de esta pantalla"
        className={className ?? "flex h-10 w-10 items-center justify-center rounded-xl text-zinc-600 transition-all duration-200 ease-out hover:bg-black/5 active:scale-[0.95] dark:text-zinc-300 dark:hover:bg-white/10"}>
        <CircleHelp size={20} />
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={help ? `Ayuda: ${help.title}` : "Ayuda"}>
        {help ? (
          <div className="space-y-3 text-sm">
            <p>{help.what}</p>
            <div>
              <p className="font-semibold">Cómo se usa</p>
              <ul className="mt-1 list-disc space-y-1 pl-5">{help.steps.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
            {help.tip && <p className="rounded-xl bg-[#007AFF]/10 p-3 text-[#0058C7] dark:text-[#64A8FF]"><b>Tip:</b> {help.tip}</p>}
          </div>
        ) : (
          <p className="text-sm">Esta pantalla todavía no tiene una ayuda escrita. Si tienes dudas, pregunta a quien administra el portal.</p>
        )}
        <div className="flex flex-wrap gap-2 border-t border-black/5 pt-3 dark:border-white/10">
          <button type="button" className="btn-outline" onClick={() => { setOpen(false); setTimeout(() => window.dispatchEvent(new Event(TOUR_EVENT)), 250); }}>
            <PlayCircle size={16} /> Ver el recorrido de bienvenida
          </button>
          {manuals.map((m) => (
            <a key={m.id} className="btn-outline" href={`/api/manual?tipo=${m.id}`}><Download size={16} /> {m.label} (PDF)</a>
          ))}
        </div>
      </Modal>
    </>
  );
}
