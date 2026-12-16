"use client";

import { useState, type Ref } from "react";
import { Bookmark, ChevronLeft, ChevronRight, Heart, Globe, MessageCircle, MoreHorizontal, Send, Share2, ThumbsUp, Volume2 } from "lucide-react";
import { assetUrl, channelsOf, ctaLabel, type AdFields } from "@/lib/reviews";
import { cn } from "@/lib/utils";

export type AdAsset = { id: string; type: string; adTitle?: string | null; adCta?: string | null; format?: string };
type Placement = "FB_FEED" | "IG_FEED" | "STORY" | "RIGHT";

const PLACEMENTS: { value: Placement; label: string }[] = [
  { value: "FB_FEED", label: "Feed de Facebook" },
  { value: "IG_FEED", label: "Feed de Instagram" },
  { value: "STORY", label: "Historias y Reels" },
  { value: "RIGHT", label: "Columna derecha" },
];

const handle = (name: string) => name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 28) || "tumarca";
const slug = (name: string) => `${handle(name)}.com`;

/** Marca el texto de ejemplo para que nadie lo confunda con el real. */
const Sample = ({ children }: { children: React.ReactNode }) => <span className="italic opacity-60">{children}</span>;

/**
 * Vista previa de un anuncio con el aspecto del Administrador de anuncios de Meta: feed de Facebook, feed de Instagram,
 * historias y reels, y columna derecha. Si faltan título, botón o dominio se muestran textos de ejemplo (en cursiva).
 * Es referencial: el aspecto final depende de Meta y del dispositivo.
 */
export function AdPreview({ clientId, clientName, hasLogo, copy, assets, altAssets, ad, channel, videoRef }: {
  altAssets?: AdAsset[]; clientId: string; clientName: string; hasLogo: boolean; copy: string; assets: AdAsset[]; ad?: Partial<AdFields> | null; channel: string; videoRef?: Ref<HTMLVideoElement>;
}) {
  const [placement, setPlacement] = useState<Placement>(channelsOf(channel)[0] === "INSTAGRAM" ? "IG_FEED" : "FB_FEED");
  const [more, setMore] = useState(false);
  const [idx, setIdx] = useState(0);
  const [logoFailed, setLogoFailed] = useState(false);
  const isVideo = assets[0]?.type === "VIDEO";
  const carousel = assets.length > 1 && !isVideo;
  const user = handle(clientName);
  const initials = clientName.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const long = copy.length > 125;
  const text = !long || more ? copy : `${copy.slice(0, 125).trimEnd()}… `;
  const domain = (ad?.domain || "").trim();
  const shownDomain = (domain || slug(clientName)).toUpperCase();
  const story = altAssets?.find((a) => a.format === "STORY");
  const land = altAssets?.find((a) => a.format === "LANDSCAPE");
  const cur = assets[Math.min(idx, Math.max(assets.length - 1, 0))];
  // Título y botón: los de la tarjeta en un carrusel; los del anuncio en lo demás
  const titleOf = (a?: AdAsset) => (carousel ? a?.adTitle?.trim() : ad?.title?.trim()) || "";
  const ctaOf = (a?: AdAsset) => (carousel ? ctaLabel(a?.adCta) : ctaLabel(ad?.cta)) ?? "";
  const desc = (ad?.description ?? "").trim();
  const btn = (a?: AdAsset, cls?: string) => (
    <span className={cn("inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md bg-[#e4e6eb] px-3 py-1.5 text-[13px] font-semibold text-[#050505]", cls)}>{ctaOf(a) || <Sample>Más información</Sample>}</span>
  );

  const avatar = (size: number) =>
    hasLogo && !logoFailed ? (
      // eslint-disable-next-line @next/next/no-img-element -- logo protegido de la propia app
      <img src={`/api/clients/${clientId}/logo`} alt="" onError={() => setLogoFailed(true)} style={{ width: size, height: size }} className="shrink-0 rounded-full border border-black/10 bg-white object-contain" />
    ) : (
      <span style={{ width: size, height: size }} className="flex shrink-0 items-center justify-center rounded-full bg-[#007AFF] text-xs font-bold text-white">{initials}</span>
    );

  const mediaOf = (a: AdAsset | undefined, ratio: string, video: boolean, missing = "Sin arte") => (
    <div className={cn("relative w-full overflow-hidden bg-black/5", ratio)}>
      {!a ? <div className="flex h-full items-center justify-center px-3 text-center text-sm font-medium text-zinc-500">{missing}</div>
        : video ? <video ref={videoRef} key={a.id} src={assetUrl(a.id)} controls playsInline className="h-full w-full object-cover" />
        // eslint-disable-next-line @next/next/no-img-element -- archivo protegido de la propia app
        : <img src={assetUrl(a.id)} alt="Arte del anuncio" className="h-full w-full object-cover" />}
    </div>
  );

  /** Tarjeta de llamada a la acción bajo el arte (feed de Facebook y columna derecha). */
  const fbCta = (a?: AdAsset) => (
    <div className="flex items-center gap-3 bg-[#f0f2f5] px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11.5px] uppercase text-[#65676b]">{shownDomain}{!domain && <Sample> (ejemplo)</Sample>}</p>
        <p className="line-clamp-2 text-[15px] font-semibold leading-tight">{titleOf(a) || <Sample>Título del anuncio</Sample>}</p>
        {!carousel && desc && <p className="truncate text-[13px] text-[#65676b]">{desc}</p>}
      </div>
      {btn(a)}
    </div>
  );

  const arrows = (
    <>
      <button type="button" aria-label="Tarjeta anterior" disabled={idx === 0} onClick={() => setIdx((i) => i - 1)} className="absolute left-2 top-1/3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-black shadow disabled:opacity-30"><ChevronLeft size={16} /></button>
      <button type="button" aria-label="Tarjeta siguiente" disabled={idx === assets.length - 1} onClick={() => setIdx((i) => i + 1)} className="absolute right-2 top-1/3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-black shadow disabled:opacity-30"><ChevronRight size={16} /></button>
    </>
  );

  const textBlock = (cls: string) => (
    <p className={cn("whitespace-pre-wrap leading-snug", cls)}>
      {text}
      {long && <button type="button" className="font-medium text-[#65676b]" onClick={() => setMore((v) => !v)}>{more ? " Ver menos" : "Ver más"}</button>}
    </p>
  );

  let card: React.ReactNode;
  if (placement === "FB_FEED") {
    card = (
      <div className="w-full max-w-[460px] overflow-hidden rounded-xl border border-[#dadde1] bg-white text-[14px]">
        <div className="flex items-center gap-2.5 px-3 py-2.5">
          {avatar(40)}
          <div className="min-w-0"><p className="truncate font-semibold">{clientName}</p><p className="flex items-center gap-1 text-xs text-[#65676b]">Publicidad · <Globe size={11} /></p></div>
          <MoreHorizontal size={20} className="ml-auto text-[#65676b]" />
        </div>
        {textBlock("px-3 pb-2.5")}
        <div className="relative">
          {mediaOf(cur, "aspect-square", isVideo, "Falta el arte 1:1")}
          {carousel && arrows}
        </div>
        {fbCta(cur)}
        {carousel && <div className="flex justify-center gap-1.5 bg-white py-1.5">{assets.map((a, i) => <i key={a.id} className={cn("h-1.5 w-1.5 rounded-full", i === idx ? "bg-[#1877f2]" : "bg-zinc-300")} />)}</div>}
        <div className="flex items-center justify-around border-t border-[#e4e6eb] py-2 text-[13px] font-semibold text-[#65676b]">
          <span className="flex items-center gap-1.5"><ThumbsUp size={16} /> Me gusta</span><span className="flex items-center gap-1.5"><MessageCircle size={16} /> Comentar</span><span className="flex items-center gap-1.5"><Share2 size={16} /> Compartir</span>
        </div>
      </div>
    );
  } else if (placement === "IG_FEED") {
    card = (
      <div className="w-full max-w-[420px] overflow-hidden rounded-xl border border-[#dbdbdb] bg-white text-[14px]">
        <div className="flex items-center gap-2.5 px-3 py-2.5">
          {avatar(34)}
          <div className="min-w-0"><p className="truncate font-semibold leading-tight">{user}</p><p className="text-xs leading-tight text-[#737373]">Publicidad</p></div>
          <MoreHorizontal size={20} className="ml-auto" />
        </div>
        <div className="relative">
          {mediaOf(cur, "aspect-square", isVideo, "Falta el arte 1:1")}
          {carousel && arrows}
        </div>
        <div className="flex items-center justify-between bg-[#0095f6] px-3 py-2.5 text-[14px] font-semibold text-white">
          <span>{ctaOf(cur) || <Sample>Más información</Sample>}</span><ChevronRight size={18} />
        </div>
        <div className="flex items-center gap-3.5 px-3 pt-2.5"><Heart size={22} /><MessageCircle size={22} /><Send size={22} />{carousel && <span className="mx-auto flex gap-1">{assets.map((a, i) => <i key={a.id} className={cn("h-1.5 w-1.5 rounded-full", i === idx ? "bg-[#0095f6]" : "bg-zinc-300")} />)}</span>}<Bookmark size={22} className={carousel ? "" : "ml-auto"} /></div>
        <p className="px-3 pb-3 pt-1.5 leading-snug"><strong>{user}</strong>{" "}<span className="whitespace-pre-wrap">{text}</span>{long && <button type="button" className="text-[#737373]" onClick={() => setMore((v) => !v)}>{more ? " menos" : "más"}</button>}</p>
      </div>
    );
  } else if (placement === "STORY") {
    card = (
      <div className="relative w-full max-w-[280px] overflow-hidden rounded-3xl bg-black">
        {mediaOf(story, "aspect-[9/16]", story?.type === "VIDEO", "Falta el arte 9:16")}
        <div className="pointer-events-none absolute inset-x-0 top-0 space-y-2 bg-gradient-to-b from-black/60 to-transparent p-3">
          <div className="flex gap-1"><i className="h-0.5 flex-1 rounded bg-white" /><i className="h-0.5 flex-1 rounded bg-white/40" /></div>
          <div className="flex items-center gap-2 text-white">{avatar(28)}<span className="min-w-0 flex-1 truncate text-sm font-semibold">{user}</span><Volume2 size={15} /><MoreHorizontal size={18} /></div>
          <p className="pl-9 text-xs text-white/80">Publicidad</p>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-1 bg-gradient-to-t from-black/70 to-transparent px-4 pb-4 pt-12 text-white">
          <ChevronRight size={18} className="-rotate-90" />
          <span className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black">{ctaLabel(ad?.cta) || <Sample>Más información</Sample>}</span>
        </div>
      </div>
    );
  } else {
    card = (
      <div className="w-full max-w-[300px] overflow-hidden rounded-lg border border-[#dadde1] bg-white text-[13px]">
        {mediaOf(land, "aspect-[1200/628]", land?.type === "VIDEO", "Falta el arte 1200 × 628")}
        <div className="space-y-0.5 px-3 py-2.5">
          <p className="line-clamp-2 text-[14px] font-semibold leading-tight">{ad?.title?.trim() || <Sample>Título del anuncio</Sample>}</p>
          <p className="truncate text-xs text-[#65676b]">{shownDomain.toLowerCase()}{!domain && <Sample> (ejemplo)</Sample>}</p>
          {desc && <p className="line-clamp-2 text-xs text-[#65676b]">{desc}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {PLACEMENTS.map((p) => (
          <button key={p.value} type="button" aria-pressed={placement === p.value} onClick={() => { setPlacement(p.value); setIdx(0); }} className={cn("rounded-full border px-3 py-1.5 text-sm", placement === p.value ? "border-transparent bg-foreground text-background" : "border-black/10 dark:border-white/15")}>{p.label}</button>
        ))}
      </div>
      <div className="flex justify-center rounded-2xl bg-[#f0f2f5] p-3 text-[#050505] sm:p-4 dark:bg-[#18191a]">{card}</div>
      <p className="text-xs text-zinc-500">
        {placement === "STORY" ? "En historias y reels el texto principal no se muestra: debe ir dentro del arte. " : placement === "RIGHT" ? "La columna derecha usa el arte 1200 × 628 y muestra solo el título y el dominio. " : ""}
        Simulación referencial: el aspecto final depende de Meta y del dispositivo.
      </p>
    </div>
  );
}
