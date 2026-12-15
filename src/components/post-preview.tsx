"use client";

import { useState, type Ref } from "react";
import { Bookmark, ChevronLeft, ChevronRight, Heart, MessageCircle, Send, Share2, ThumbsUp } from "lucide-react";
import { assetUrl } from "@/lib/reviews";
import { cn } from "@/lib/utils";

export type Network = "FACEBOOK" | "INSTAGRAM";
export type Format = "SQUARE" | "PORTRAIT" | "STORY";
export type PreviewAsset = { id: string; type: string };

export const FORMATS: { value: Format; label: string; ratio: string }[] = [
  { value: "SQUARE", label: "Cuadrado", ratio: "aspect-square" },
  { value: "PORTRAIT", label: "Vertical", ratio: "aspect-[4/5]" },
  { value: "STORY", label: "Historia", ratio: "aspect-[9/16]" },
];
export const NETWORK_LABEL: Record<Network, string> = { FACEBOOK: "Facebook", INSTAGRAM: "Instagram" };

/** Mosaico de un álbum de Facebook: 2 fotos lado a lado, 3 (una grande), 4 en cuadrícula y 5 o más con «+N» en la última. */
export function FbMosaic({ assets }: { assets: PreviewAsset[] }) {
  const n = assets.length;
  const shown = assets.slice(0, 5);
  const extra = n - shown.length;
  const cell = (a: PreviewAsset, cls: string, more?: number) => (
    <div key={a.id} className={cn("relative overflow-hidden bg-black/5", cls)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- archivo protegido de la propia app */}
      <img src={assetUrl(a.id)} alt="Foto del álbum" className="h-full w-full object-cover" />
      {!!more && <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-3xl font-semibold text-white">+{more}</span>}
    </div>
  );
  if (n === 1) return <div className="aspect-square w-full">{cell(shown[0], "h-full w-full")}</div>;
  if (n === 2) return <div className="grid aspect-square w-full grid-cols-2 gap-0.5">{shown.map((a) => cell(a, "h-full"))}</div>;
  if (n === 3) return <div className="grid aspect-square w-full grid-cols-2 grid-rows-2 gap-0.5">{cell(shown[0], "col-span-2")}{cell(shown[1], "")}{cell(shown[2], "")}</div>;
  if (n === 4) return <div className="grid aspect-square w-full grid-cols-2 grid-rows-2 gap-0.5">{shown.map((a) => cell(a, ""))}</div>;
  return (
    <div className="grid aspect-square w-full grid-cols-6 grid-rows-5 gap-0.5">
      {cell(shown[0], "col-span-3 row-span-3")}{cell(shown[1], "col-span-3 row-span-3")}
      {cell(shown[2], "col-span-2 row-span-2")}{cell(shown[3], "col-span-2 row-span-2")}{cell(shown[4], "col-span-2 row-span-2", extra)}
    </div>
  );
}

const handle = (name: string) => name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 28) || "tumarca";

/**
 * La publicación tal como se verá en Facebook o Instagram (cuadrada, vertical o historia), dentro de la página.
 * Es referencial: el aspecto final puede variar ligeramente según el dispositivo.
 */
export function PostPreview({ clientId, clientName, hasLogo, copy, assets, network, format, idx, onIdx, videoRef, kind }: {
  kind?: string | null;
  clientId: string; clientName: string; hasLogo: boolean; copy: string; assets: PreviewAsset[]; network: Network; format: Format; idx: number; onIdx: (i: number) => void; videoRef?: Ref<HTMLVideoElement>;
}) {
  const [more, setMore] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const ratio = FORMATS.find((f) => f.value === format)!.ratio;
  const isVideo = assets[0]?.type === "VIDEO";
  const user = handle(clientName);
  const initials = clientName.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const long = copy.length > 125;

  const avatar = (size: number) =>
    hasLogo && !logoFailed ? (
      // eslint-disable-next-line @next/next/no-img-element -- logo protegido de la propia app
      <img src={`/api/clients/${clientId}/logo`} alt="" onError={() => setLogoFailed(true)} style={{ width: size, height: size }} className="shrink-0 rounded-full border border-black/10 bg-white object-contain" />
    ) : (
      <span style={{ width: size, height: size }} className="flex shrink-0 items-center justify-center rounded-full bg-[#007AFF] text-xs font-bold text-white">{initials}</span>
    );

  const media = () => (
    <div className={cn("relative w-full overflow-hidden bg-black/5", ratio)}>
      {assets.length === 0 ? <div className="flex h-full items-center justify-center text-sm text-zinc-500">Sin imagen</div>
        : isVideo ? <video ref={videoRef} key={assets[0].id} src={assetUrl(assets[0].id)} controls playsInline className="h-full w-full object-cover" />
        // eslint-disable-next-line @next/next/no-img-element -- archivo protegido de la propia app
        : <img src={assetUrl(assets[Math.min(idx, assets.length - 1)].id)} alt="Imagen de la publicación" className="h-full w-full object-cover" />}
      {assets.length > 1 && !isVideo && (
        <>
          <button type="button" aria-label="Imagen anterior" disabled={idx === 0} onClick={() => onIdx(idx - 1)} className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white disabled:opacity-30"><ChevronLeft size={18} /></button>
          <button type="button" aria-label="Imagen siguiente" disabled={idx === assets.length - 1} onClick={() => onIdx(idx + 1)} className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white disabled:opacity-30"><ChevronRight size={18} /></button>
          <span className="absolute right-2 top-2 rounded-full bg-black/55 px-2.5 py-0.5 text-xs text-white">Imagen {idx + 1} de {assets.length}</span>
        </>
      )}
    </div>
  );

  const dots = () => assets.length > 1 && !isVideo ? (
    <div className="flex justify-center gap-1.5 py-2">{assets.map((a, i) => <button key={a.id} type="button" aria-label={`Ir a la imagen ${i + 1}`} onClick={() => onIdx(i)} className={cn("h-2 w-2 rounded-full", i === idx ? "bg-[#1877f2]" : "bg-zinc-300")} />)}</div>
  ) : null;

  const album = kind === "CARRUSEL" && assets.length > 1 && !isVideo; // tipo ÁLBUM: mosaico en Facebook, carrusel en Instagram
  const text = !long || more ? copy : `${copy.slice(0, 125).trimEnd()}… `;

  return (
    <div className="flex justify-center rounded-2xl bg-[#f0f2f5] p-3 text-[#050505] sm:p-4 dark:bg-[#18191a]">
      {format === "STORY" ? (
        <div className="relative w-full max-w-[280px] overflow-hidden rounded-3xl bg-black">
          {media()}
          <div className="absolute inset-x-0 top-0 space-y-2 bg-gradient-to-b from-black/60 to-transparent p-3 pointer-events-none">
            <div className="flex gap-1"><i className="h-0.5 flex-1 rounded bg-white" /><i className="h-0.5 flex-1 rounded bg-white/40" /></div>
            <div className="flex items-center gap-2 text-white">{avatar(28)}<span className="text-sm font-semibold">{network === "INSTAGRAM" ? user : clientName}</span><span className="text-xs text-white/70">Ahora</span></div>
          </div>
        </div>
      ) : network === "FACEBOOK" ? (
        <div className="w-full max-w-[460px] overflow-hidden rounded-xl border border-[#dadde1] bg-white text-[14px]">
          <div className="flex items-center gap-2.5 px-3 py-2.5">
            {avatar(40)}
            <div className="min-w-0"><p className={cn("font-semibold", !album && "truncate")}>{clientName}{album && <span className="font-normal text-[#65676b]"> agregó {assets.length} fotos nuevas al álbum</span>}</p><p className="text-xs text-[#65676b]">Ahora · 🌐</p></div>
            <span className="ml-auto text-lg text-[#65676b]">⋯</span>
          </div>
          <p className="whitespace-pre-wrap px-3 pb-2.5 leading-snug">
            {text}
            {long && <button type="button" className="font-medium text-[#65676b]" onClick={() => setMore((v) => !v)}>{more ? " Ver menos" : "Ver más"}</button>}
          </p>
          {album ? <FbMosaic assets={assets} /> : media()}
          {album ? null : dots()}
          <div className="flex items-center justify-around border-t border-[#e4e6eb] py-2 text-[13px] font-semibold text-[#65676b]">
            <span className="flex items-center gap-1.5"><ThumbsUp size={16} /> Me gusta</span><span className="flex items-center gap-1.5"><MessageCircle size={16} /> Comentar</span><span className="flex items-center gap-1.5"><Share2 size={16} /> Compartir</span>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-[420px] overflow-hidden rounded-xl border border-[#dbdbdb] bg-white text-[14px]">
          <div className="flex items-center gap-2.5 px-3 py-2.5">
            {avatar(34)}
            <p className="font-semibold">{user}</p>
            <span className="ml-auto text-lg">⋯</span>
          </div>
          <div className="relative">
            {media()}
            {album && <span className="absolute left-2 top-2 rounded-full bg-black/55 px-2.5 py-0.5 text-xs text-white">Carrusel</span>}
          </div>
          <div className="flex items-center gap-3.5 px-3 pt-2.5"><Heart size={22} /><MessageCircle size={22} /><Send size={22} /><Bookmark size={22} className="ml-auto" /></div>
          {dots()}
          <p className="px-3 pb-3 pt-1.5 leading-snug"><strong>{user}</strong>{" "}
            <span className="whitespace-pre-wrap">{text}</span>
            {long && <button type="button" className="text-[#737373]" onClick={() => setMore((v) => !v)}>{more ? " menos" : "más"}</button>}
          </p>
        </div>
      )}
    </div>
  );
}
