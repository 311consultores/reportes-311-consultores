"use client";

import { useEffect, useState } from "react";
import { HelpCircle, MessageCircle, X } from "lucide-react";
import { Modal } from "@/components/modal";

const KEY = "revisiones_guia_cerrada";

const STEPS = [
  { n: 1, t: "Mira cada publicación", d: "La verás como saldrá en tu red social: con su texto y su imagen o video." },
  { n: 2, t: "Apruébala o pide un cambio", d: "Si te gusta, apruébala. Si algo no te convence, dinos qué cambiar." },
  { n: 3, t: "Al final, envía tus cambios", d: "Los hacemos en 24 a 48 horas y te avisamos por correo para que los veas." },
];

/** Botón «¿Dudas? Escríbenos»: abre WhatsApp. Solo se muestra si el administrador capturó un número o grupo en Configuración. */
export function WhatsappButton({ url, className }: { url: string | null; className?: string }) {
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={className ?? "inline-flex items-center gap-1.5 rounded-full bg-[#25D366]/15 px-3.5 py-2 text-sm font-semibold text-[#128C4A] transition-all hover:bg-[#25D366]/25 dark:text-[#4ADE80]"}>
      <MessageCircle size={16} /> ¿Dudas? Escríbenos
    </a>
  );
}

function Steps() {
  return (
    <ol className="space-y-2.5">
      {STEPS.map((s) => (
        <li key={s.n} className="flex items-start gap-3 rounded-xl bg-black/[0.03] p-3 dark:bg-white/[0.05]">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#007AFF] text-sm font-bold text-white">{s.n}</span>
          <span className="text-sm"><strong className="block">{s.t}</strong><span className="text-zinc-600 dark:text-zinc-300">{s.d}</span></span>
        </li>
      ))}
    </ol>
  );
}

/** Botón «?» con la guía de 3 pasos (siempre disponible) y el botón de WhatsApp. */
export function HelpButton({ whatsapp, onTour }: { whatsapp: string | null; onTour?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="¿Cómo funciona?" title="¿Cómo funciona?" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/10 text-zinc-600 transition-all hover:bg-black/5 active:scale-95 dark:border-white/15 dark:text-zinc-300 dark:hover:bg-white/10">
        <HelpCircle size={20} />
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="¿Cómo funciona?" subtitle="Revisar tus publicaciones toma pocos minutos">
        <div className="space-y-4">
          <Steps />
          <p className="text-xs text-zinc-500">Tus respuestas se guardan solas: puedes dejarlo a la mitad y continuar después.</p>
          {onTour && <button type="button" className="btn-outline w-full justify-center" onClick={() => { setOpen(false); setTimeout(onTour, 150); }}>▶ Ver el recorrido guiado de esta pantalla</button>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <WhatsappButton url={whatsapp} />
            <button type="button" className="btn ml-auto" onClick={() => setOpen(false)}>Entendido</button>
          </div>
        </div>
      </Modal>
    </>
  );
}

/** Guía de 3 pasos en la primera visita; se puede cerrar y el navegador recuerda que ya se cerró. */
export function GuideStrip() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    // Se lee en el navegador (no se puede en el servidor): por eso la guía aparece un instante después de cargar
    let visible = true;
    try { visible = localStorage.getItem(KEY) !== "1"; } catch { /* sin almacenamiento: se muestra */ }
    const t = setTimeout(() => setShow(visible), 0);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;
  const close = () => {
    setShow(false);
    try { localStorage.setItem(KEY, "1"); } catch { /* sin almacenamiento: reaparecerá */ }
  };
  return (
    <section className="relative rounded-2xl bg-[#FF9500]/10 p-4 pr-12" aria-label="Cómo funciona">
      <p className="mb-2 text-sm font-semibold">¿Cómo funciona?</p>
      <div className="grid gap-2 sm:grid-cols-3">
        {STEPS.map((s) => (
          <p key={s.n} className="flex items-start gap-2 text-sm"><span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FF9500] text-xs font-bold text-white">{s.n}</span><span>{s.t}</span></p>
        ))}
      </div>
      <button type="button" onClick={close} aria-label="Cerrar la guía" className="absolute right-3 top-3 rounded-full p-1.5 text-zinc-500 hover:bg-black/5 dark:hover:bg-white/10"><X size={16} /></button>
    </section>
  );
}
