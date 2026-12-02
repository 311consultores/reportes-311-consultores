"use client";

import { useState } from "react";
import { diffWords } from "@/lib/text-diff";
import { assetUrl } from "@/lib/reviews";
import { cn } from "@/lib/utils";

type A = { id: string; type: string; name?: string };

const Tag = ({ children, tone }: { children: React.ReactNode; tone: "before" | "now" | "new" }) => (
  <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", tone === "before" ? "bg-black/10 text-zinc-700 dark:bg-white/15 dark:text-zinc-200" : tone === "new" ? "bg-[#FF9500]/20 text-[#B25E00] dark:text-[#FFB340]" : "bg-[#34C759]/20 text-[#1E7B3A] dark:text-[#6EE7A0]")}>{children}</span>
);

/** En celular: una sola imagen con una barra para pasar del «Antes» al «Ahora». */
function Slider({ before, now }: { before: A; now: A }) {
  const [pos, setPos] = useState(50);
  return (
    <div className="space-y-2 sm:hidden">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-black/5 dark:bg-white/10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={assetUrl(now.id)} alt="Imagen de ahora" className="absolute inset-0 h-full w-full object-contain" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={assetUrl(before.id)} alt="Imagen de antes" className="absolute inset-0 h-full w-full object-contain" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} />
        <span className="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.25)]" style={{ left: `${pos}%` }} />
        <span className="absolute left-2 top-2"><Tag tone="before">Antes</Tag></span>
        <span className="absolute right-2 top-2"><Tag tone="now">Ahora</Tag></span>
      </div>
      <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="Desliza para comparar el antes y el ahora" className="w-full accent-[#007AFF]" />
      <p className="text-center text-xs text-zinc-500">Desliza para ver el antes y el ahora.</p>
    </div>
  );
}

function Media({ a }: { a: A }) {
  return a.type === "VIDEO"
    ? <video src={assetUrl(a.id)} controls playsInline className="aspect-square w-full rounded-2xl bg-black object-contain" />
    // eslint-disable-next-line @next/next/no-img-element
    : <img src={assetUrl(a.id)} alt="" className="aspect-square w-full rounded-2xl bg-black/5 object-contain dark:bg-white/10" />;
}

function Pair({ before, now, n, total }: { before?: A; now?: A; n: number; total: number }) {
  const label = total > 1 ? `Imagen ${n}` : "";
  if (before && now && before.type === "IMAGE" && now.type === "IMAGE") {
    return (
      <div className="space-y-2">
        {label && <p className="text-sm font-semibold">{label}</p>}
        <Slider before={before} now={now} />
        <div className="hidden grid-cols-2 gap-3 sm:grid">
          <div className="space-y-1.5"><Tag tone="before">Antes</Tag><Media a={before} /></div>
          <div className="space-y-1.5"><Tag tone="now">Ahora</Tag><Media a={now} /></div>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      {label && <p className="text-sm font-semibold">{label}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {before ? <div className="space-y-1.5"><Tag tone="before">Antes</Tag><Media a={before} /></div> : <div className="flex items-center justify-center rounded-2xl bg-black/[0.04] p-6 text-center text-sm text-zinc-500 dark:bg-white/[0.06]">No había una imagen aquí.</div>}
        {now ? <div className="space-y-1.5"><Tag tone={before ? "now" : "new"}>{before ? "Ahora" : "Nueva"}</Tag><Media a={now} /></div> : <div className="flex items-center justify-center rounded-2xl bg-black/[0.04] p-6 text-center text-sm text-zinc-500 dark:bg-white/[0.06]">Esta imagen ya no está.</div>}
      </div>
    </div>
  );
}

/** Compara lo que había antes con lo que hay ahora: texto con las palabras cambiadas e imágenes lado a lado (o deslizables en celular). */
export function BeforeAfter({ prevCopy, copy, prevAssets, assets }: { prevCopy: string | null; copy: string; prevAssets: A[]; assets: A[] }) {
  const copyChanged = prevCopy !== null && prevCopy.trim() !== copy.trim();
  const hasVideo = [...prevAssets, ...assets].some((a) => a.type === "VIDEO");
  const total = Math.max(prevAssets.length, assets.length);
  const parts = copyChanged ? diffWords(prevCopy!, copy) : [];
  return (
    <section className="card space-y-5" aria-label="Antes y ahora">
      <h3 className="text-base font-semibold tracking-tight">Antes y ahora</h3>
      {copyChanged && (
        <div className="space-y-2">
          <p className="text-sm font-semibold">Texto</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Tag tone="before">Antes</Tag>
              <p className="whitespace-pre-wrap rounded-2xl bg-black/[0.04] p-3 text-[15px] leading-relaxed dark:bg-white/[0.06]">{parts.filter((p) => p.op !== "ins").map((p, i) => p.op === "del" ? <del key={i} className="rounded bg-[#FF3B30]/15 text-[#D70015] dark:text-[#FF6961]">{p.text}</del> : <span key={i}>{p.text}</span>)}</p>
            </div>
            <div className="space-y-1.5"><Tag tone="now">Ahora</Tag>
              <p className="whitespace-pre-wrap rounded-2xl bg-black/[0.04] p-3 text-[15px] leading-relaxed dark:bg-white/[0.06]">{parts.filter((p) => p.op !== "del").map((p, i) => p.op === "ins" ? <ins key={i} className="rounded bg-[#34C759]/20 no-underline">{p.text}</ins> : <span key={i}>{p.text}</span>)}</p>
            </div>
          </div>
        </div>
      )}
      {prevAssets.length > 0 && hasVideo && <VideoChanged before={prevAssets.filter((a) => a.type === "VIDEO")[0]} now={assets.filter((a) => a.type === "VIDEO")[0]} />}
      {prevAssets.length > 0 && !hasVideo && Array.from({ length: total }, (_, i) => <Pair key={i} before={prevAssets[i]} now={assets[i]} n={i + 1} total={total} />)}
      {!copyChanged && prevAssets.length === 0 && <p className="text-sm text-zinc-500">En esta publicación no hay nada que comparar.</p>}
    </section>
  );
}

/** Videos: solo se avisa que cambió y se puede ver cada versión. */
function VideoChanged({ before, now }: { before?: A; now?: A }) {
  const [which, setWhich] = useState<"before" | "now">("now");
  const shown = which === "before" ? before : now;
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">🎬 El video cambió</p>
      <div className="flex gap-2">
        {before && <button type="button" onClick={() => setWhich("before")} aria-pressed={which === "before"} className={cn("rounded-full border px-4 py-2 text-sm font-medium", which === "before" ? "border-transparent bg-foreground text-background" : "border-black/10 dark:border-white/15")}>Ver el anterior</button>}
        {now && <button type="button" onClick={() => setWhich("now")} aria-pressed={which === "now"} className={cn("rounded-full border px-4 py-2 text-sm font-medium", which === "now" ? "border-transparent bg-foreground text-background" : "border-black/10 dark:border-white/15")}>Ver el nuevo</button>}
      </div>
      {shown && <div className="mx-auto max-w-sm"><Media key={shown.id} a={shown} /></div>}
    </div>
  );
}
