"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast, TOAST_EVENT, type ToastInput } from "@/lib/toast";

type Item = ToastInput & { id: number; kind: NonNullable<ToastInput["kind"]> };

/** Contenedor de avisos flotantes (esquina inferior derecha). Éxitos y avisos se quitan solos; los errores esperan a que los cierres. */
export function Toaster() {
  const [items, setItems] = useState<Item[]>([]);
  const seq = useRef(0);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = (id: number) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setItems((l) => l.filter((x) => x.id !== id));
  };

  useEffect(() => {
    const onToast = (e: Event) => {
      const t = (e as CustomEvent<ToastInput>).detail;
      if (!t?.message) return;
      const kind = t.kind ?? "info";
      const id = ++seq.current;
      setItems((l) => [...l.filter((x) => !(x.message === t.message && x.kind === kind)), { ...t, kind, id }].slice(-4));
      if (kind !== "error") timers.current.set(id, setTimeout(() => dismiss(id), t.duration ?? 4000));
    };
    window.addEventListener(TOAST_EVENT, onToast);
    const map = timers.current;
    return () => { window.removeEventListener(TOAST_EVENT, onToast); map.forEach(clearTimeout); };
  }, []);

  if (items.length === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[70] flex flex-col items-center gap-2 px-4 lg:inset-x-auto lg:bottom-6 lg:right-6 lg:items-end" aria-live="polite">
      {items.map((t) => {
        const Icon = t.kind === "success" ? CheckCircle2 : t.kind === "error" ? AlertCircle : Info;
        return (
          <div key={t.id} role={t.kind === "error" ? "alert" : "status"}
            className={cn("glass pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-2xl px-4 py-3 text-sm shadow-xl", t.kind === "error" && "border-[#FF3B30]/40")}>
            <Icon size={18} className={cn("mt-0.5 shrink-0", t.kind === "success" ? "text-[#34C759]" : t.kind === "error" ? "text-[#FF3B30]" : "text-[#0066CC] dark:text-[#4DA3FF]")} />
            <span className="min-w-0 flex-1 break-words">{t.message}</span>
            {t.actionLabel && (
              <button type="button" onClick={async () => { dismiss(t.id); await t.onAction?.(); }} className="shrink-0 font-semibold text-[#0066CC] dark:text-[#4DA3FF] hover:underline">{t.actionLabel}</button>
            )}
            <button type="button" aria-label="Cerrar aviso" onClick={() => dismiss(t.id)} className="shrink-0 rounded-lg p-0.5 text-zinc-400 hover:bg-black/5 dark:hover:bg-white/10"><X size={14} /></button>
          </div>
        );
      })}
    </div>
  );
}

/** Lanza un aviso cuando cambia el mensaje (reemplaza los textos sueltos de «guardado» o «error»). No dibuja nada. */
export function Notice({ msg, error }: { msg?: { ok: boolean; text: string } | null; error?: string | null }) {
  useEffect(() => {
    if (msg?.text) (msg.ok ? toast.success : toast.error)(msg.text);
  }, [msg]);
  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);
  return null;
}
