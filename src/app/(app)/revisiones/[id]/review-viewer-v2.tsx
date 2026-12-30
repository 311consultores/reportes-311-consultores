"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, FileDown, Pencil, Plus, Send, Trash2, Undo2, X } from "lucide-react";
import { setReviewerName } from "@/app/actions/review-access";
import { approveRemaining, approveSlide, deleteComment, saveComment, sendAdjustments, startReview, undoApproval } from "@/app/actions/reviews";
import { BeforeAfter } from "@/components/before-after";
import { GuidedTour, type TourStep } from "@/components/guided-tour";
import { Modal } from "@/components/modal";
import { AdPreview } from "@/components/ad-preview";
import { PostPreview, FORMATS, NETWORK_LABEL, type Format, type Network } from "@/components/post-preview";
import { HelpButton, WhatsappButton } from "@/components/review-guide";
import { ReviewThumb } from "@/components/review-thumb";
import { AD_FORMATS, artKind, assetUrl, channelsOf, formatLabel, fmtSec, MAX_COMMENT, parseSec } from "@/lib/reviews";
import { estimateMinutes } from "@/lib/review-words";
import { cn } from "@/lib/utils";
import type { CommentData, ReviewData, SlideData } from "./types";
import { Notice } from "@/components/toaster";

type Screen = "review" | "summary" | "sent" | "approved";
type Draft = { key: string; id?: string; target: "COPY" | "ART" | "NOTE"; body: string; imageNo: number | null; videoSec: string; artFormat: string | null };

const UNDO_MS = 10_000;
const TOUR_KEY = "revisiones_recorrido_visto";
/** Notas que escribió el equipo (las del cliente viajan como cambios). */
const isStaffNote = (c: CommentData) => c.target === "NOTE" && c.authorId !== "cliente";
const TARGET_LABEL = { COPY: "Texto", ART: "Imagen o video", NOTE: "Nota" } as const;
const uid = () => Math.random().toString(36).slice(2);
const when = (iso: string) => new Date(iso).toLocaleString("es-MX", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
const dayText = (ymd: string) => new Date(`${ymd}T12:00:00`).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "short" });

const TOUR: TourStep[] = [
  { id: "progress", title: "Tu avance", text: "Cada barrita es una publicación: verde = aprobada, naranja = pediste cambios. Toca una para ir a ella." },
  { id: "preview", title: "Así se verá en tu red social", text: "Mira el texto y la imagen o el video juntos, tal como los verán tus clientes." },
  { id: "format", title: "Cambia la red y el formato", text: "Elige Facebook o Instagram y el formato (cuadrado, vertical o historia) para ver cómo luce. En los anuncios (AD) eliges la ubicación: feed, historias o columna derecha." },
  { id: "decision", title: "Tú decides", text: "Si te gusta, apruébala. Si algo no te convence, pide un cambio. Tienes 10 segundos para deshacer una aprobación." },
  { id: "changes", title: "Tus cambios", text: "Aquí aparecen los cambios que pides y los que ya hicimos. Se guardan solos." },
  { id: "next", title: "Pasa a la siguiente", text: "Usa «Siguiente publicación» (o las flechas ‹ › y la tecla →). Cuando apruebas, te mostramos cuál sigue y pasamos solos." },
  { id: "finish", title: "Al terminar, envía", text: "Entra aquí para ver un resumen y mandarnos tus cambios. Hasta entonces, nada se envía." },
];

/**
 * Visor del cliente, nuevo diseño (piloto): una publicación por pantalla, vista como saldrá en la red social, con «Aprobar» y «Pedir un cambio»,
 * resumen antes de enviar, «Deshacer» tras aprobar y recorrido guiado. Los comentarios se guardan solos, igual que antes.
 */
export function ReviewViewerV2({ data, meId, whatsapp = null, reviewerName = null }: { data: ReviewData; meId: string; whatsapp?: string | null; reviewerName?: string | null }) {
  const router = useRouter();
  // Empieza en la primera publicación que falta por revisar
  const [startIdx] = useState(() => Math.max(0, data.slides.findIndex((s) => s.status !== "APROBADO" && !s.comments.some((c) => !c.sentAt && c.authorId === meId))));
  const [status, setStatus] = useState(data.status);
  const [slides, setSlides] = useState<SlideData[]>(data.slides);
  const [screen, setScreen] = useState<Screen>(data.status === "APROBADA" ? "approved" : data.status === "EN_AJUSTES" ? "sent" : "review");
  const [justSent, setJustSent] = useState(false);
  const [intro, setIntro] = useState(data.status === "PUBLICADA" && !data.startedAt);
  // Sin usuario: se pide el nombre (y, si quiere, el correo) una sola vez, para registrar quién aprueba
  const [askName, setAskName] = useState(!reviewerName && data.status !== "APROBADA");
  const [nameDraft, setNameDraft] = useState({ name: "", email: "" });
  const [nameErr, setNameErr] = useState<string>();
  const [notice, setNotice] = useState<{ ok: boolean; text: string }>();
  const [busy, setBusy] = useState(false);
  const [chooser, setChooser] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [network, setNetwork] = useState<Network>(() => (channelsOf(data.slides[startIdx]?.channel ?? "FACEBOOK")[0] === "INSTAGRAM" ? "INSTAGRAM" : "FACEBOOK"));
  const [format, setFormat] = useState<Format>("SQUARE");
  const [imgIdx, setImgIdx] = useState(0);
  const [showCompare, setShowCompare] = useState(false);
  const [askClear, setAskClear] = useState(false);
  const [askAll, setAskAll] = useState(false);
  const [undo, setUndo] = useState<{ slideId: string; until: number } | null>(null);
  const [nowMs, setNowMs] = useState(0);
  const [tour, setTour] = useState(false);
  const [flash, setFlash] = useState<{ to: number; text: string } | null>(null);
  const video = useRef<HTMLVideoElement>(null);

  const [drafts, setDrafts] = useState<Record<string, Draft[]>>(() => {
    const out: Record<string, Draft[]> = {};
    for (const s of data.slides) out[s.id] = s.comments.filter((c) => !c.sentAt && c.authorId === meId).map((c) => ({ key: c.id, id: c.id, target: c.target, body: c.body, imageNo: c.imageNo, artFormat: c.artFormat ?? null, videoSec: c.videoSec != null ? fmtSec(c.videoSec) : "" }));
    return out;
  });

  const draftsOf = useCallback((sid: string) => (drafts[sid] ?? []).filter((d) => d.body.trim()), [drafts]);
  const reviewed = useCallback((s: SlideData) => s.status === "APROBADO" || draftsOf(s.id).length > 0, [draftsOf]);

  const [idx, setIdx] = useState(startIdx);
  const slide = slides[idx];
  const open = status === "PUBLICADA" && !intro;
  const canComment = open && (slide.status === "PENDIENTE" || slide.status === "AJUSTADO");
  const kind = artKind(slide.assets);
    const channels = channelsOf(slide.channel);
  const totalDrafts = useMemo(() => Object.values(drafts).reduce((n, l) => n + l.filter((d) => d.body.trim()).length, 0), [drafts]);
  const approvedN = slides.filter((s) => s.status === "APROBADO").length;
  const missing = slides.filter((s) => !reviewed(s));
  const slideDrafts = draftsOf(slide.id);
  const sentHere = slide.comments.filter((c) => c.sentAt && !c.resolvedAt && !isStaffNote(c));
  const doneHere = slide.comments.filter((c) => c.sentAt && c.resolvedAt && !isStaffNote(c));
  const teamNotes = slide.comments.filter(isStaffNote);
  const canCompare = slide.prevAssets.length > 0 || (slide.prevCopy !== null && slide.copyVersion > 1);
  const nameOf = (s: SlideData) => `Publicación ${s.position}${s.title ? ` · ${s.title}` : ""}`;

  const go = useCallback((n: number) => {
    setIdx(Math.max(0, Math.min(slides.length - 1, n)));
    setImgIdx(0); setShowCompare(false); setChooser(false); setSheet(false); setScreen("review");
    const s = slides[Math.max(0, Math.min(slides.length - 1, n))];
    const ch = channelsOf(s.channel);
    setNetwork(ch[0] === "INSTAGRAM" ? "INSTAGRAM" : "FACEBOOK");
  }, [slides]);

  // Flechas del teclado (sin interferir al escribir)
  useEffect(() => {
    if (screen !== "review") return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable) return;
      if (e.key === "ArrowRight") go(idx + 1);
      if (e.key === "ArrowLeft") go(idx - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen, idx, go]);

  // Transición tras aprobar: se muestra «¡Aprobada! Siguiente: …» y pasa sola a la publicación que sigue
  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => { go(flash.to); setFlash(null); }, 1800);
    return () => clearTimeout(t);
  }, [flash, go]);

  // Cuenta regresiva de «Deshacer»
  useEffect(() => {
    if (!undo) return;
    const t = setInterval(() => {
      setNowMs(Date.now());
      if (Date.now() >= undo.until) setUndo(null);
    }, 250);
    return () => clearInterval(t);
  }, [undo]);
  const undoLeft = undo ? Math.max(0, Math.ceil((undo.until - nowMs) / 1000)) : 0;

  const patchDraft = useCallback((sid: string, key: string, patch: Partial<Draft>) => {
    setDrafts((d) => ({ ...d, [sid]: (d[sid] ?? []).map((x) => (x.key === key ? { ...x, ...patch } : x)) }));
  }, []);

  function addDraft(target: "COPY" | "ART" | "NOTE") {
    setDrafts((d) => ({ ...d, [slide.id]: [...(d[slide.id] ?? []), { key: uid(), target, body: "", imageNo: target === "ART" && kind === "CAROUSEL" ? imgIdx + 1 : null, artFormat: target === "ART" && slide.kind === "AD" ? "SQUARE" : null, videoSec: "" }] }));
    setChooser(false);
  }
  async function removeDraft(sid: string, dr: Draft) {
    if (dr.id) {
      const r = await deleteComment(dr.id);
      if (r.error) return setNotice({ ok: false, text: r.error });
    }
    setDrafts((d) => ({ ...d, [sid]: (d[sid] ?? []).filter((x) => x.key !== dr.key) }));
  }

  async function saveName() {
    setBusy(true);
    const r = await setReviewerName(data.id, nameDraft.name, nameDraft.email);
    setBusy(false);
    if (r.error) return setNameErr(r.error);
    setAskName(false);
  }

  async function begin() {
    setBusy(true);
    await startReview(data.id);
    setBusy(false);
    setIntro(false);
    let seen = false;
    try { seen = localStorage.getItem(TOUR_KEY) === "1"; } catch { /* sin almacenamiento */ }
    if (!seen) setTimeout(() => setTour(true), 400);
  }

  /** Siguiente publicación que todavía no se revisa (da la vuelta); -1 si ya no falta ninguna. */
  const nextMissing = (from: number, list: SlideData[], dr: Record<string, Draft[]>) => {
    for (let k = 1; k <= list.length; k++) {
      const j = (from + k) % list.length;
      const s = list[j];
      if (s.status !== "APROBADO" && !(dr[s.id] ?? []).some((d) => d.body.trim())) return j;
    }
    return -1;
  };

  async function approve(clear = false) {
    setNotice(undefined);
    setBusy(true);
    if (clear) for (const dr of drafts[slide.id] ?? []) if (dr.id) await deleteComment(dr.id);
    const dr2 = clear ? { ...drafts, [slide.id]: [] } : drafts;
    const r = await approveSlide(slide.id);
    setBusy(false);
    setAskClear(false);
    if (r.error) return setNotice({ ok: false, text: r.error });
    if (clear) setDrafts(dr2);
    const list = slides.map((s) => (s.id === slide.id ? { ...s, status: "APROBADO" as const, approvedByName: "ti", approvedAt: new Date().toISOString() } : s));
    setSlides(list);
    setUndo({ slideId: slide.id, until: Date.now() + UNDO_MS });
    setNowMs(Date.now());
    if (r.allApproved) { setStatus("APROBADA"); setScreen("approved"); return; }
    const j = nextMissing(idx, list, dr2);
    if (j >= 0) setFlash({ to: j, text: `Siguiente: publicación ${list[j].position} de ${list.length}` }); // pantalla de transición; pasa sola en un momento
    else setScreen("summary");
  }

  async function doUndo() {
    if (!undo) return;
    setFlash(null);
    setBusy(true);
    const r = await undoApproval(undo.slideId);
    setBusy(false);
    if (r.error) { setUndo(null); return setNotice({ ok: false, text: r.error }); }
    const at = slides.findIndex((s) => s.id === undo.slideId);
    setSlides((all) => all.map((s) => (s.id === undo.slideId ? { ...s, status: s.copyVersion > 1 || s.artVersion > 1 ? "AJUSTADO" : "PENDIENTE", approvedByName: null, approvedAt: null } : s)));
    setStatus("PUBLICADA");
    setUndo(null);
    setNotice({ ok: true, text: "Listo: la aprobación se deshizo." });
    if (at >= 0) go(at);
    router.refresh();
  }

  async function doApproveRemaining() {
    setBusy(true);
    const r = await approveRemaining(data.id);
    setBusy(false);
    setAskAll(false);
    if (r.error) return setNotice({ ok: false, text: r.error });
    const ids = new Set(missing.map((s) => s.id));
    setSlides((all) => all.map((s) => (ids.has(s.id) ? { ...s, status: "APROBADO", approvedByName: "ti", approvedAt: new Date().toISOString() } : s)));
    setNotice({ ok: true, text: `${r.count} ${r.count === 1 ? "publicación aprobada" : "publicaciones aprobadas"}.` });
    if (r.allApproved) { setStatus("APROBADA"); setScreen("approved"); }
  }

  async function send() {
    setNotice(undefined);
    setBusy(true);
    const r = await sendAdjustments(data.id);
    setBusy(false);
    if (r.error) return setNotice({ ok: false, text: r.error });
    const now = new Date().toISOString();
    setSlides((all) => all.map((s) => {
      const mine = draftsOf(s.id);
      if (mine.length === 0) return s;
      const sent: CommentData[] = mine.map((d) => ({ id: d.id ?? d.key, target: d.target, round: data.round, authorId: meId, authorName: "Tú", body: d.body, imageNo: d.imageNo, artFormat: d.artFormat, videoSec: parseSec(d.videoSec), sentAt: now, createdAt: now, resolvedAt: null, resolvedNote: null }));
      return { ...s, status: "CAMBIOS", comments: [...s.comments.filter((c) => c.sentAt), ...sent] };
    }));
    setDrafts({});
    setStatus("EN_AJUSTES");
    setJustSent(true);
    setUndo(null);
    setScreen("sent");
  }

  const finishTour = () => { try { localStorage.setItem(TOUR_KEY, "1"); } catch { /* ignorar */ } };
  const publishLine = slide.publishOn ? `Se publica el ${dayText(slide.publishOn)}` : null;
  const progress = (
    <div data-tour="progress" className="space-y-1.5">
      <div className="flex gap-1">
        {slides.map((s, i) => {
          const has = (drafts[s.id] ?? []).some((d) => d.body.trim()) || s.comments.some((c) => c.sentAt && s.status === "CAMBIOS");
          return <button key={s.id} type="button" onClick={() => go(i)} aria-label={`${nameOf(s)}: ${s.status === "APROBADO" ? "aprobada" : has ? "con cambios pedidos" : "falta tu respuesta"}`} className={cn("h-3 flex-1 rounded-full transition-colors", s.status === "APROBADO" ? "bg-[#34C759]" : has ? "bg-[#FF9500]" : i === idx && screen === "review" ? "bg-[#007AFF]" : "bg-black/10 dark:bg-white/15")} />;
        })}
      </div>
      <p className="text-sm text-zinc-600 dark:text-zinc-300"><strong className="text-foreground">Publicación {slide.position} de {slides.length}</strong> · {approvedN} {approvedN === 1 ? "aprobada" : "aprobadas"}</p>
    </div>
  );

  // ---------- Pantallas de cierre ----------
  if (screen === "sent" || screen === "approved") {
    const approved = screen === "approved";
    const changesDone = slides.reduce((n, s) => n + s.comments.filter((c) => c.sentAt && c.resolvedAt).length, 0);
    const nextDate = slides.map((s) => s.publishOn).filter((d): d is string => !!d).sort()[0];
    return (
      <div className="relative mx-auto max-w-2xl space-y-6 py-4 text-center">
        {approved && <Celebration />}
        <div className={cn("mx-auto flex h-20 w-20 items-center justify-center rounded-full text-4xl text-white", approved ? "bg-[#34C759]" : "bg-[#007AFF]")}>{approved ? "🎉" : <Check size={40} strokeWidth={3} />}</div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{approved ? "¡Revisión aprobada!" : justSent ? "¡Recibimos tus cambios!" : "Estamos haciendo tus cambios"}</h1>
          <p className="meta mt-1">{data.title}{approved ? ` · ${slides.length} ${slides.length === 1 ? "publicación" : "publicaciones"}` : ""}</p>
        </div>
        {approved && (
          <div className="grid grid-cols-3 gap-2 text-center" aria-label="Resumen de la revisión">
            {[[String(slides.length), slides.length === 1 ? "publicación aprobada" : "publicaciones aprobadas"], [String(changesDone), changesDone === 1 ? "cambio que hicimos" : "cambios que hicimos"], [String(data.round > 1 ? data.round : 1), data.round > 1 ? "revisiones" : "revisión"]].map(([n, t]) => (
              <div key={t} className="card !p-3"><p className="text-2xl font-bold tracking-tight">{n}</p><p className="text-xs text-zinc-500">{t}</p></div>
            ))}
          </div>
        )}
        {approved ? (
          <div className="card space-y-1 text-left"><p className="text-sm font-semibold">Qué sigue</p><p className="text-sm text-zinc-600 dark:text-zinc-300">Publicaremos cada una el día indicado{nextDate ? <>: la primera, el <strong className="text-foreground">{dayText(nextDate)}</strong></> : ""}. Gracias por tu revisión{data.approvedByName ? `, ${data.approvedByName}` : ""}.</p></div>
        ) : (
          <ol className="space-y-2 text-left">
            {[["Recibimos tus cambios", justSent ? "Hoy" : "Listo"], ["Los hacemos", "24 a 48 horas"], ["Te avisamos por correo", "Para que los veas"], ["Los revisas y apruebas", "Tú decides"]].map(([t, d], n) => (
              <li key={t} className={cn("flex items-center gap-3 rounded-2xl p-3.5 text-[15px]", n <= 1 ? "bg-[#34C759]/10" : "bg-black/[0.04] dark:bg-white/[0.06]")}>
                <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white", n <= 1 ? "bg-[#34C759]" : "bg-zinc-400")}>{n + 1}</span>
                <strong className="flex-1">{t}</strong><span className="text-sm text-zinc-500">{d}</span>
              </li>
            ))}
          </ol>
        )}
        {approved && undo && undoLeft > 0 && (
          <p className="rounded-2xl bg-[#FF9500]/10 px-4 py-3 text-sm">¿Fue un error? <button type="button" onClick={doUndo} disabled={busy} className="font-semibold text-[#0058C7] underline dark:text-[#64A8FF]">Deshacer</button> <span className="text-zinc-500">({undoLeft} s)</span></p>
        )}
        <Notice msg={notice} />
        <div className="flex flex-wrap justify-center gap-2">
          {approved && <a href={`/api/revisiones/${data.id}/pdf`} className="btn"><FileDown size={16} /> Descargar PDF resumen</a>}
          <button type="button" className="btn-outline" onClick={() => setScreen("review")}>Ver mis publicaciones</button>
        </div>
        <WhatsappButton url={whatsapp} />
      </div>
    );
  }

  // ---------- Resumen «Revisa y envía» ----------
  if (screen === "summary") {
    const missingNames = missing.map((s) => s.position);
    return (
      <div className="mx-auto max-w-3xl space-y-5 pb-28 lg:pb-6">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn-outline px-3 py-1.5 text-sm" onClick={() => go(missing[0] ? slides.indexOf(missing[0]) : idx)}><ArrowLeft size={15} /> Seguir revisando</button>
          <div className="min-w-0 flex-1"><h1 className="text-xl font-semibold tracking-tight">Revisa y envía</h1><p className="meta truncate">{data.title}</p></div>
        </div>
        <div className="flex flex-wrap gap-2 text-sm font-semibold">
          <span className="rounded-full bg-[#34C759]/15 px-3 py-1 text-[#1E7B3A] dark:text-[#6EE7A0]">✅ {approvedN} {approvedN === 1 ? "aprobada" : "aprobadas"}</span>
          <span className="rounded-full bg-[#FF9500]/15 px-3 py-1 text-[#B25E00] dark:text-[#FFB340]">✏️ {slides.filter((s) => s.status !== "APROBADO" && draftsOf(s.id).length > 0).length} con cambios</span>
          <span className="rounded-full bg-black/5 px-3 py-1 text-zinc-600 dark:bg-white/10 dark:text-zinc-300">⏳ {missing.length} sin revisar</span>
        </div>
        <Notice msg={notice} />
        <ul className="space-y-2">
          {slides.map((s, i) => {
            const d = draftsOf(s.id);
            const st = s.status === "APROBADO" ? { t: "Aprobada", c: "bg-[#34C759]/15 text-[#1E7B3A] dark:text-[#6EE7A0]" } : d.length ? { t: `${d.length} ${d.length === 1 ? "cambio pedido" : "cambios pedidos"}`, c: "bg-[#FF9500]/15 text-[#B25E00] dark:text-[#FFB340]" } : { t: "Falta revisar", c: "bg-black/5 text-zinc-600 dark:bg-white/10 dark:text-zinc-300" };
            return (
              <li key={s.id} className={cn("card flex items-center gap-3 p-3", !reviewed(s) && "ring-2 ring-[#FF9500]/60")}>
                <ReviewThumb asset={s.assets[0]} index={i} className="h-14 w-14 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{nameOf(s)}</p>
                  {d.length > 0 && <p className="truncate text-xs text-zinc-500">{d.map((x) => `${TARGET_LABEL[x.target]}: ${x.body.trim().slice(0, 40)}`).join(" · ")}</p>}
                </div>
                <span className={cn("hidden rounded-full px-3 py-1 text-sm font-semibold sm:inline-block", st.c)}>{st.t}</span>
                <button type="button" onClick={() => go(i)} className={cn("px-3.5 py-2 text-sm", reviewed(s) ? "btn-outline" : "btn")}>{reviewed(s) ? "Ver" : "Revisar →"}</button>
              </li>
            );
          })}
        </ul>
        {missing.length > 0 && (
          <div className="card space-y-3 bg-[#FF9500]/10 text-sm">
            <p>Te {missing.length === 1 ? "falta 1 publicación" : `faltan ${missing.length} publicaciones`} por revisar: {missingNames.length === 1 ? `la ${missingNames[0]}` : `${missingNames.slice(0, -1).map((n) => `la ${n}`).join(", ")} y la ${missingNames[missingNames.length - 1]}`}. Tócala{missing.length === 1 ? "" : "s"} para verla{missing.length === 1 ? "" : "s"}, o si todo está bien:</p>
            <button type="button" className="btn-outline" onClick={() => setAskAll(true)}><Check size={16} /> Aprobar {missing.length === 1 ? "la publicación que falta" : `las ${missing.length} publicaciones que faltan`}</button>
          </div>
        )}
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-black/10 bg-background/95 p-3 backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0">
          <button type="button" className="btn w-full justify-center py-3.5 text-base lg:w-auto" disabled={busy || missing.length > 0 || totalDrafts === 0} onClick={send}><Send size={18} /> {totalDrafts ? `Enviar mis ${totalDrafts} ${totalDrafts === 1 ? "cambio" : "cambios"} al equipo` : "Enviar mis cambios al equipo"}</button>
          {missing.length === 0 && totalDrafts === 0 && <p className="mt-1.5 text-xs text-zinc-500">No pediste cambios. Si todo está bien, aprueba las publicaciones.</p>}
        </div>
        <Modal open={askAll} onClose={() => setAskAll(false)} title="Aprobar sin pedir cambios" subtitle={`${missing.length} ${missing.length === 1 ? "publicación" : "publicaciones"}`}>
          <p className="text-sm leading-relaxed">Vas a aprobar {missing.length === 1 ? "la publicación que falta" : `las ${missing.length} publicaciones que faltan`}. <strong>Una vez aprobadas, ya no podrás pedir cambios</strong> en ellas. Si más adelante necesitas un cambio, pídelo en el grupo de trabajo por WhatsApp.</p>
          <div className="flex justify-end gap-2"><button type="button" className="btn-outline" onClick={() => setAskAll(false)}>Cancelar</button><button type="button" className="btn bg-[#34C759]" disabled={busy} onClick={doApproveRemaining}>Sí, aprobar</button></div>
        </Modal>
      </div>
    );
  }

  // ---------- Revisión: una publicación por pantalla ----------
  const changesBody = (
    <>
      {canComment && chooser && (
        <div className="space-y-2.5 rounded-2xl border-2 border-[#007AFF]/40 p-3.5">
          <p className="text-sm font-semibold">¿Qué quieres cambiar?</p>
          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={() => addDraft("COPY")} className="rounded-2xl bg-[#007AFF]/10 px-2 py-4 text-[15px] font-semibold text-[#0058C7] transition-all hover:bg-[#007AFF]/20 active:scale-[0.98] dark:text-[#64A8FF]">✍️ Texto</button>
            <button type="button" onClick={() => addDraft("ART")} className="rounded-2xl bg-[#007AFF]/10 px-2 py-4 text-[15px] font-semibold text-[#0058C7] transition-all hover:bg-[#007AFF]/20 active:scale-[0.98] dark:text-[#64A8FF]">🖼️ Imagen o video</button>
            <button type="button" onClick={() => addDraft("NOTE")} className="rounded-2xl bg-[#007AFF]/10 px-2 py-4 text-[15px] font-semibold text-[#0058C7] transition-all hover:bg-[#007AFF]/20 active:scale-[0.98] dark:text-[#64A8FF]">📝 Nota</button>
          </div>
          <button type="button" className="text-sm text-zinc-500 hover:underline" onClick={() => setChooser(false)}>Cancelar</button>
        </div>
      )}
      {(drafts[slide.id] ?? []).map((d) => (
        <DraftCard key={d.key} slideId={slide.id} draft={d} kind={kind} assets={slide.assets} altFormats={slide.kind === "AD" ? ["SQUARE", ...(slide.altAssets ?? []).map((a) => a.format ?? "")] : []} editable={canComment}
          onPatch={(p) => patchDraft(slide.id, d.key, p)} onRemove={() => removeDraft(slide.id, d)} onPickImage={(n) => { if (n) setImgIdx(n - 1); }} currentVideoSec={() => Math.floor(video.current?.currentTime ?? 0)} />
      ))}
      {sentHere.map((c) => <SentItem key={c.id} c={c} />)}
      {teamNotes.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-semibold">📝 Notas del equipo</p>
          {teamNotes.map((n) => (
            <div key={n.id} className="rounded-2xl bg-black/[0.04] p-3 text-sm dark:bg-white/[0.06]">
              <p className="mb-1 text-xs text-zinc-500"><strong className="text-foreground">{n.authorName}</strong> · {when(n.createdAt)}{n.resolvedAt ? " · ✔ Atendida" : ""}</p>
              <p className="whitespace-pre-wrap">{n.body}</p>
            </div>
          ))}
        </div>
      )}
      {sentHere.length === 0 && doneHere.length === 0 && teamNotes.length === 0 && slideDrafts.length === 0 && !chooser && <p className="text-sm text-zinc-500">Todavía no has pedido cambios en esta publicación.</p>}
      {canComment && slideDrafts.length > 0 && !chooser && (
        <button type="button" className="btn-outline w-full justify-center py-2.5" onClick={() => setChooser(true)}><Plus size={16} /> Otro cambio</button>
      )}
    </>
  );

  // «Siguiente publicación»: botón principal, siempre a la vista junto a Aprobar y Pedir un cambio
  const isLast = idx === slides.length - 1;
  const nextLabel = !isLast ? "Siguiente publicación" : status === "PUBLICADA" ? "Terminar y enviar" : null;
  const goNext = () => (isLast ? setScreen("summary") : go(idx + 1));
  const nextButton = (cls: string) => nextLabel ? (
    <button type="button" data-tour="next" className={cls} onClick={goNext}>{nextLabel} <ChevronRight size={18} /></button>
  ) : null;

  return (
    <div className="space-y-4 pb-48 lg:pb-6">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold tracking-tight">{data.title}</h1>
            <p className="meta truncate">{data.projectName}{data.round > 1 ? " · Segunda revisión" : ""}</p>
          </div>
          <span className="flex items-center gap-2">
            <WhatsappButton url={whatsapp} className="hidden items-center gap-1.5 rounded-full bg-[#25D366]/15 px-3 py-2 text-sm font-semibold text-[#128C4A] hover:bg-[#25D366]/25 sm:inline-flex dark:text-[#4ADE80]" />
            <HelpButton whatsapp={whatsapp} onTour={() => setTour(true)} />
            {status === "PUBLICADA" && <button type="button" data-tour="finish" className="btn" onClick={() => setScreen("summary")}><Send size={16} /> Terminar y enviar</button>}
          </span>
        </div>
        {progress}
      </header>

      {status === "EN_AJUSTES" && <p className="card text-sm">Estamos haciendo tus cambios. Te avisaremos por correo cuando estén listos para que los veas. Mientras tanto puedes ver tus publicaciones.</p>}
      {status === "APROBADA" && <p className="card text-sm">Revisión aprobada{data.approvedByName ? ` por ${data.approvedByName}` : ""}. ¡Gracias!</p>}
      <Notice msg={notice} />

      {doneHere.length > 0 && <AskedDone items={doneHere} canCompare={canCompare} comparing={showCompare} onCompare={() => setShowCompare((v) => !v)} />}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section className="min-w-0 space-y-3">
          <div data-tour="format" className={cn("flex flex-wrap items-center gap-2", slide.kind === "AD" && "hidden")}>
            {channels.length > 1 && (["FACEBOOK", "INSTAGRAM"] as const).map((n) => (
              <button key={n} type="button" onClick={() => setNetwork(n)} aria-pressed={network === n} className={cn("rounded-full border px-4 py-2 text-sm font-medium", network === n ? "border-transparent bg-foreground text-background" : "border-black/10 dark:border-white/15")}>{NETWORK_LABEL[n]}</button>
            ))}
            {channels.length === 1 && <span className="rounded-full bg-black/5 px-3 py-1.5 text-sm font-medium dark:bg-white/10">{NETWORK_LABEL[channels[0] === "INSTAGRAM" ? "INSTAGRAM" : "FACEBOOK"]}</span>}
            <label className="ml-auto flex items-center gap-1.5 text-sm text-zinc-600 dark:text-zinc-300">Formato
              <select className="input !w-auto !py-1.5 text-sm" value={format} onChange={(e) => setFormat(e.target.value as Format)}>
                {FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </label>
          </div>
          <div data-tour="preview" className="space-y-2">
            {slide.kind === "AD" ? (
              <AdPreview key={slide.id} clientId={data.clientId} clientName={data.clientName} hasLogo={data.clientHasLogo} copy={slide.copy} assets={slide.assets} altAssets={slide.altAssets} ad={slide.ad} channel={slide.channel} videoRef={video} />
            ) : <PostPreview clientId={data.clientId} clientName={data.clientName} hasLogo={data.clientHasLogo} copy={slide.copy} assets={slide.assets} network={network} format={format} idx={imgIdx} onIdx={setImgIdx} videoRef={video} kind={slide.kind} />}
            {publishLine && <p className="text-center text-sm font-medium text-zinc-600 dark:text-zinc-300">📅 {publishLine}</p>}
          </div>
          {canCompare && (
            <div className="flex justify-center">
              <button type="button" onClick={() => setShowCompare((v) => !v)} aria-expanded={showCompare} className="rounded-full bg-[#007AFF]/10 px-4 py-2 text-sm font-semibold text-[#0058C7] dark:text-[#64A8FF]">{showCompare ? "Ocultar el antes y ahora" : "Ver qué cambió (Antes / Ahora)"}</button>
            </div>
          )}
          {showCompare && canCompare && <BeforeAfter prevCopy={slide.copyVersion > 1 ? slide.prevCopy : null} copy={slide.copy} prevAssets={slide.prevAssets} assets={slide.assets} />}
        </section>

        <aside className="min-w-0 space-y-4">
          <div className="card space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold tracking-tight">{nameOf(slide)}</h2>
              <span className={cn("rounded-full px-3 py-1 text-sm font-semibold", slide.status === "APROBADO" ? "bg-[#34C759]/15 text-[#1E7B3A] dark:text-[#6EE7A0]" : slideDrafts.length ? "bg-[#FF9500]/15 text-[#B25E00] dark:text-[#FFB340]" : slide.status === "AJUSTADO" ? "bg-[#007AFF]/10 text-[#0062CC] dark:text-[#4DA3FF]" : "bg-black/5 text-zinc-600 dark:bg-white/10 dark:text-zinc-300")}>
                {slide.status === "APROBADO" ? "✔ Aprobada" : slideDrafts.length ? "✏️ Con cambios pedidos" : slide.status === "AJUSTADO" ? "Ya hicimos tus cambios" : "Falta tu respuesta"}
              </span>
              <span className="ml-auto flex items-center gap-1">
                <button type="button" aria-label="Publicación anterior" title="Publicación anterior" disabled={idx === 0} onClick={() => go(idx - 1)} className="rounded-xl border border-black/10 p-1.5 hover:bg-black/5 disabled:opacity-30 dark:border-white/15 dark:hover:bg-white/10"><ChevronLeft size={18} /></button>
                <button type="button" aria-label="Publicación siguiente" title="Publicación siguiente (→)" disabled={idx === slides.length - 1} onClick={() => go(idx + 1)} className="rounded-xl border border-black/10 p-1.5 hover:bg-black/5 disabled:opacity-30 dark:border-white/15 dark:hover:bg-white/10"><ChevronRight size={18} /></button>
              </span>
            </div>
            {canComment ? (
              <div data-tour="decision" className="hidden gap-2.5 lg:grid">
                <button type="button" className="btn justify-center bg-[#34C759] py-3.5 text-base" disabled={busy} onClick={() => (slideDrafts.length ? setAskClear(true) : approve())}><Check size={18} /> Aprobar esta publicación</button>
                <button type="button" className="btn-outline justify-center py-3.5 text-base" onClick={() => { setChooser(true); setSheet(true); }}><Pencil size={17} /> Pedir un cambio</button>
                {nextButton("btn justify-center py-3.5 text-base")}
                <p className="text-xs text-zinc-500">Si la apruebas, ya no podrás pedir cambios en ella (tienes 10 segundos para deshacer). Si algo no te convence, pídelo y lo corregimos.</p>
              </div>
            ) : slide.status === "APROBADO" ? (
              <div className="space-y-3"><p className="text-sm text-zinc-600 dark:text-zinc-300">Aprobada por {slide.approvedByName}{slide.approvedAt ? ` · ${when(slide.approvedAt)}` : ""}. Si necesitas un cambio, pídelo en el grupo de trabajo por WhatsApp.</p>{nextButton("btn hidden justify-center py-3.5 text-base lg:flex")}</div>
            ) : (
              <div className="space-y-3"><p className="text-sm text-zinc-500">{status === "PUBLICADA" ? "Esta publicación ya no admite cambios ahora." : "Esta revisión ya no admite cambios ahora."}</p>{nextButton("btn hidden justify-center py-3.5 text-base lg:flex")}</div>
            )}
          </div>

          {sheet && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => { setSheet(false); setChooser(false); }} aria-hidden />}
          <div
            data-tour="changes"
            className={cn("space-y-3", sheet ? "fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-background p-4 pb-6 shadow-[0_-12px_40px_rgba(0,0,0,.25)] lg:static lg:z-auto lg:max-h-none lg:overflow-visible lg:rounded-none lg:bg-transparent lg:p-0 lg:pb-0 lg:shadow-none" : "hidden lg:block")}
          >
            <div className="flex items-center justify-between lg:hidden"><i className="mx-auto block h-1 w-10 rounded-full bg-zinc-300" /></div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold">Tus cambios en esta publicación</h3>
              <button type="button" className="btn px-4 py-1.5 text-sm lg:hidden" onClick={() => { setSheet(false); setChooser(false); }}>Listo</button>
            </div>
            {changesBody}
          </div>
        </aside>
      </div>

      {/* Barra fija con la decisión (celular): Aprobar, Pedir cambio y, debajo, Siguiente publicación */}
      {(canComment || nextLabel) && (
        <div data-tour="decision" className="fixed inset-x-0 bottom-0 z-30 space-y-2 border-t border-black/10 bg-background/95 p-3 pb-4 backdrop-blur lg:hidden">
          {canComment && (
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" className="btn justify-center bg-[#34C759] py-3 text-base" disabled={busy} onClick={() => (slideDrafts.length ? setAskClear(true) : approve())}><Check size={18} /> Aprobar</button>
              <button type="button" className="btn-outline justify-center py-3 text-base" onClick={() => { setChooser(true); setSheet(true); }}><Pencil size={17} /> Pedir cambio{slideDrafts.length ? ` (${slideDrafts.length})` : ""}</button>
            </div>
          )}
          {nextButton("btn w-full justify-center py-3 text-base")}
        </div>
      )}

      {/* Transición al aprobar */}
      {flash && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm" role="status" aria-live="polite">
          <div className="card w-full max-w-sm space-y-3 text-center shadow-[0_20px_60px_rgb(0,0,0,0.25)]">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#34C759] text-white"><Check size={36} strokeWidth={3} /></div>
            <h2 className="text-xl font-semibold tracking-tight">¡Aprobada!</h2>
            <p className="meta">{flash.text}</p>
            <button type="button" autoFocus className="btn w-full justify-center" onClick={() => { go(flash.to); setFlash(null); }}>Continuar <ChevronRight size={16} /></button>
          </div>
        </div>
      )}

      {/* Deshacer */}
      {undo && undoLeft > 0 && (
        <div className="fixed inset-x-3 bottom-24 z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl bg-zinc-900 px-4 py-3 text-sm text-white shadow-xl lg:bottom-6" role="status">
          <span>✔ Publicación aprobada</span>
          <button type="button" onClick={doUndo} disabled={busy} className="inline-flex items-center gap-1.5 font-semibold text-[#64A8FF]"><Undo2 size={15} /> Deshacer ({undoLeft} s)</button>
        </div>
      )}

      <Modal open={askClear} onClose={() => setAskClear(false)} title="Ya pediste cambios aquí" subtitle={nameOf(slide)}>
        <p className="text-sm leading-relaxed">Tienes <strong>{slideDrafts.length} {slideDrafts.length === 1 ? "cambio pedido" : "cambios pedidos"}</strong> en esta publicación. Si la apruebas, esos cambios se quitan y <strong>ya no podrás pedir otros</strong> en ella. ¿Quitarlos y aprobarla?</p>
        <div className="flex justify-end gap-2"><button type="button" className="btn-outline" onClick={() => setAskClear(false)}>Cancelar</button><button type="button" className="btn bg-[#34C759]" disabled={busy} onClick={() => approve(true)}>Quitar y aprobar</button></div>
      </Modal>

      <Modal open={askName} onClose={() => {}} title="Antes de empezar" subtitle={data.title}>
        <p className="text-sm leading-relaxed">Escribe tu nombre para que quede registrado quién revisa y aprueba tus publicaciones.</p>
        <div className="space-y-3">
          <div><label className="label" htmlFor="rv-name">Tu nombre</label><input id="rv-name" className="input" maxLength={80} autoFocus value={nameDraft.name} onChange={(e) => setNameDraft((d) => ({ ...d, name: e.target.value }))} /></div>
          <div><label className="label" htmlFor="rv-mail">Tu correo (opcional)</label><input id="rv-mail" type="email" className="input" maxLength={191} value={nameDraft.email} onChange={(e) => setNameDraft((d) => ({ ...d, email: e.target.value }))} /></div>
        </div>
        <Notice error={nameErr} />
        <div className="flex justify-end"><button type="button" className="btn" disabled={busy} onClick={saveName}>Continuar</button></div>
      </Modal>

      <Modal open={intro && !askName} onClose={() => setIntro(false)} title="¡Gracias por dedicarle tiempo a esta revisión!" subtitle={data.title}>
        <p className="rounded-xl bg-[#007AFF]/10 px-3 py-2 text-sm font-medium">Son <strong>{slides.length} {slides.length === 1 ? "publicación" : "publicaciones"}</strong>: te tomará unos <strong>{estimateMinutes(slides.length)} minutos</strong>.</p>
        <p className="text-sm leading-relaxed">Te sugerimos terminarla en una sola sesión, sin dejarla a medias, para no retrasar la publicación de tu contenido. Tus respuestas se guardan solas.</p>
        <div className="flex justify-end gap-2"><button type="button" className="btn-outline" onClick={() => setIntro(false)}>Verla primero</button><button type="button" className="btn" disabled={busy} onClick={begin}>Comenzar revisión</button></div>
      </Modal>

      <GuidedTour steps={TOUR} open={tour} onClose={() => setTour(false)} onFinish={finishTour} />
    </div>
  );
}

/** Celebración breve y discreta (sin sonido). No se muestra si la persona pidió menos movimiento. */
function Celebration() {
  const colors = ["#34C759", "#007AFF", "#FF9500", "#AF52DE", "#FF2D55"];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-64 overflow-hidden motion-reduce:hidden">
      <style>{`@keyframes r311-fall{0%{transform:translateY(-20px) rotate(0);opacity:0}15%{opacity:1}100%{transform:translateY(240px) rotate(360deg);opacity:0}}`}</style>
      {Array.from({ length: 22 }, (_, i) => (
        <span key={i} className="absolute top-0 block h-2.5 w-1.5 rounded-sm" style={{ left: `${(i * 4.7 + 3) % 100}%`, backgroundColor: colors[i % colors.length], animation: `r311-fall ${1.8 + (i % 5) * 0.25}s ease-out ${(i % 7) * 0.12}s 1 both` }} />
      ))}
    </div>
  );
}

/** «Pediste → Lo hicimos»: lo que el cliente pidió en la ronda anterior y lo que hizo el equipo. */
function AskedDone({ items, canCompare, comparing, onCompare }: { items: CommentData[]; canCompare: boolean; comparing: boolean; onCompare: () => void }) {
  return (
    <section className="card space-y-3 border border-[#34C759]/30" aria-label="Pediste y lo hicimos">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold tracking-tight">Pediste <span className="text-zinc-400">→</span> Lo hicimos</h2>
        {canCompare && <button type="button" onClick={onCompare} className="rounded-full bg-[#007AFF]/10 px-3.5 py-1.5 text-sm font-semibold text-[#0058C7] dark:text-[#64A8FF]">{comparing ? "Ocultar el antes y ahora" : "Ver el antes y ahora"}</button>}
      </div>
      <ul className="space-y-2.5">
        {items.map((c) => (
          <li key={c.id} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-stretch">
            <div className="rounded-2xl bg-black/[0.04] p-3 text-sm dark:bg-white/[0.06]">
              <p className="mb-0.5 text-xs font-semibold text-zinc-500">Pediste · {TARGET_LABEL[c.target]}{c.imageNo ? ` · imagen ${c.imageNo}` : ""}{c.artFormat ? ` · medida ${formatLabel(c.artFormat)}` : ""}{c.videoSec != null ? ` · video ${fmtSec(c.videoSec)}` : ""}</p>
              <p className="whitespace-pre-wrap">{c.body}</p>
            </div>
            <span className="hidden items-center text-zinc-400 sm:flex" aria-hidden>→</span>
            <div className="rounded-2xl bg-[#34C759]/10 p-3 text-sm">
              <p className="mb-0.5 text-xs font-semibold text-[#248A3D] dark:text-[#30D158]">✔ Lo hicimos</p>
              <p className="whitespace-pre-wrap">{c.resolvedNote?.trim() || "Ya hicimos tu cambio."}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SentItem({ c }: { c: CommentData }) {
  return (
    <div className="rounded-2xl border border-black/5 p-3 text-sm dark:border-white/10">
      <p className="mb-1 text-xs text-zinc-500"><strong className="text-foreground">{TARGET_LABEL[c.target]}</strong> · {c.round > 1 ? `Revisión ${c.round}` : "Primera revisión"}{c.imageNo ? ` · imagen ${c.imageNo}` : ""}{c.artFormat ? ` · medida ${formatLabel(c.artFormat)}` : ""}{c.videoSec != null ? ` · video ${fmtSec(c.videoSec)}` : ""} · {c.sentAt ? when(c.sentAt) : ""}</p>
      <p className="whitespace-pre-wrap">{c.body}</p>
      {c.resolvedAt && <p className="mt-2 rounded-lg bg-[#34C759]/10 px-2.5 py-1.5 text-xs font-medium text-[#248A3D] dark:text-[#30D158]">✔ Lo hicimos{c.resolvedNote ? `: ${c.resolvedNote}` : ""}</p>}
    </div>
  );
}

/** Un cambio pedido (borrador): se guarda solo mientras se escribe. En un carrusel se toca la imagen; en un video se marca el momento. */
function DraftCard({ slideId, draft, kind, assets, altFormats, editable, onPatch, onRemove, onPickImage, currentVideoSec }: {
  slideId: string; draft: Draft; kind: string; assets: SlideData["assets"]; altFormats: string[]; editable: boolean; onPatch: (p: Partial<Draft>) => void; onRemove: () => void; onPickImage: (n: number | null) => void; currentVideoSec: () => number;
}) {
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">(draft.id ? "saved" : "idle");
  const [err, setErr] = useState<string>();
  const latest = useRef(draft);
  const busy = useRef(false);
  const again = useRef(false);
  const first = useRef(true);
  const patchRef = useRef(onPatch);
  useEffect(() => { latest.current = draft; patchRef.current = onPatch; });

  const persist = useCallback(async () => {
    if (busy.current) { again.current = true; return; }
    busy.current = true;
    do {
      again.current = false;
      const d = latest.current;
      if (!d.body.trim()) break;
      setState("saving");
      const r = await saveComment({ id: d.id, slideId, target: d.target, body: d.body, imageNo: d.imageNo, artFormat: d.artFormat, videoSec: d.videoSec.trim() ? parseSec(d.videoSec) : null });
      if (r.error) { setState("error"); setErr(r.error); } else { setState("saved"); setErr(undefined); if (r.id && !latest.current.id) patchRef.current({ id: r.id }); }
    } while (again.current);
    busy.current = false;
  }, [slideId]);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!draft.body.trim()) return;
    const t = setTimeout(persist, 900);
    return () => clearTimeout(t);
  }, [draft.body, draft.imageNo, draft.videoSec, draft.artFormat, persist]);

  return (
    <div className="space-y-2.5 rounded-2xl border-2 border-[#007AFF]/40 p-3.5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">{draft.target === "COPY" ? "✍️ Cambio en el texto" : draft.target === "ART" ? "🖼️ Cambio en la imagen o el video" : "📝 Nota"}</p>
        {editable && <button type="button" aria-label="Quitar este cambio" onClick={onRemove} className="rounded-lg p-1.5 text-[#FF3B30] hover:bg-[#FF3B30]/10"><Trash2 size={16} /></button>}
      </div>
      {draft.target === "ART" && altFormats.length > 1 && (
        <div className="space-y-1.5">
          <p className="text-xs text-zinc-500">¿Sobre cuál medida del anuncio?</p>
          <div className="flex flex-wrap gap-2">
            {AD_FORMATS.filter((f) => altFormats.includes(f.value)).map((f) => (
              <button key={f.value} type="button" onClick={() => onPatch({ artFormat: f.value })} className={cn("rounded-full border px-3 py-1.5 text-sm font-medium", (draft.artFormat ?? "SQUARE") === f.value ? "border-transparent bg-[#007AFF] text-white" : "border-black/10 dark:border-white/15")}>{f.label}</button>
            ))}
          </div>
        </div>
      )}
      {draft.target === "ART" && kind === "CAROUSEL" && (
        <div className="space-y-1.5">
          <p className="text-xs text-zinc-500">¿En cuál imagen? Tócala:</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => onPatch({ imageNo: null })} className={cn("rounded-full border px-3 py-1.5 text-sm font-medium", draft.imageNo === null ? "border-transparent bg-[#007AFF] text-white" : "border-black/10 dark:border-white/15")}>Todas las imágenes</button>
            {assets.map((a, i) => (
              <button key={a.id} type="button" aria-label={`Imagen ${i + 1}`} onClick={() => { onPatch({ imageNo: i + 1 }); onPickImage(i + 1); }} className={cn("h-14 w-14 overflow-hidden rounded-xl border-2", draft.imageNo === i + 1 ? "border-[#007AFF] ring-2 ring-[#007AFF]/30" : "border-transparent")}>
                {/* eslint-disable-next-line @next/next/no-img-element -- archivo protegido de la propia app */}
                <img src={assetUrl(a.id)} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
      {draft.target === "ART" && kind === "VIDEO" && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-outline px-3 py-2 text-sm" onClick={() => onPatch({ videoSec: fmtSec(currentVideoSec()) })}>📍 Marcar este momento{draft.videoSec ? ` (${draft.videoSec})` : ""}</button>
          <input className="input !w-28 !py-2 text-sm" aria-label="Minuto y segundo del video" inputMode="numeric" placeholder="o escríbelo: 0:12" value={draft.videoSec} onChange={(e) => onPatch({ videoSec: e.target.value })} />
        </div>
      )}
      <textarea className="input min-h-[96px] text-base" maxLength={MAX_COMMENT} autoFocus={!draft.id && !draft.body} value={draft.body} readOnly={!editable} onChange={(e) => onPatch({ body: e.target.value })} placeholder={draft.target === "COPY" ? "¿Qué quieres cambiar del texto?" : draft.target === "ART" ? "¿Qué quieres cambiar de la imagen o el video?" : "Escribe tu nota: algo que no es del texto ni de la imagen (fechas, permisos, dudas…)"} />
      <p className="text-xs text-zinc-500">
        {state === "saving" && "Guardando…"}{state === "saved" && "✔ Guardado automáticamente"}{state === "idle" && "Se guarda solo al escribir"}
        {state === "error" && <span className="text-destructive">{err ?? "No se pudo guardar"}</span>}
      </p>
    </div>
  );
}
