"use client";

import { useState, useTransition } from "react";
import { setTextSize } from "@/app/actions/settings";
import { toast } from "@/lib/toast";

function applyTextSize(size: "normal" | "large") {
  const root = document.documentElement;
  if (size === "large") root.dataset.text = "large";
  else delete root.dataset.text;
}

/** Texto normal o grande para todo el portal. Se aplica al instante y se guarda en tu cuenta. */
export function TextSizeField({ initial }: { initial: "normal" | "large" }) {
  const [size, setSize] = useState(initial);
  const [, start] = useTransition();
  function choose(next: "normal" | "large") {
    setSize(next);
    applyTextSize(next);
    start(async () => {
      try { await setTextSize(next); toast.success(next === "large" ? "Texto grande activado" : "Texto normal activado"); }
      catch { toast.error("No se pudo guardar el tamaño del texto. Revisa tu conexión y vuelve a intentarlo."); }
    });
  }
  return (
    <fieldset>
      <legend className="label">Tamaño del texto</legend>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Tamaño del texto">
        {([["normal", "Normal"], ["large", "Grande"]] as const).map(([v, label]) => (
          <button key={v} type="button" role="radio" aria-checked={size === v} onClick={() => choose(v)} className={size === v ? "btn" : "btn-outline"}>{label}</button>
        ))}
      </div>
      <p className="mt-1 text-xs text-zinc-500">«Grande» agranda todo el texto del portal un 12 %. Se guarda en tu cuenta y te sigue en cualquier dispositivo.</p>
    </fieldset>
  );
}
