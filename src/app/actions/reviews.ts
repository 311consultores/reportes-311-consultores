"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { deleteObject } from "@/lib/storage";
import { getBaseUrl } from "@/lib/base-url";
import { readLogo311 } from "@/lib/branding";
import { sendMail } from "@/lib/mailer";
import { reviewAdjustedEmail, reviewPublishedEmail, tareaAsignadaEmail } from "@/lib/email-templates";
import { wordsFor } from "@/lib/review-words";
import { formatMx } from "@/lib/tasks-shared";
import { clientActor, reviewLink } from "@/lib/review-access";
import { notifyUsers, taskManagerIds } from "@/lib/notifications";
import { splitEmails, uniqueEmails, isEmail } from "@/lib/emails";
import { fmtDate, isValidIsoDate } from "@/lib/finance";
import { CHANNELS, fmtSec, isSlideKind, MAX_ASSETS, MAX_COMMENT, MAX_COPY, isAdCta, isAdFormat, formatLabel, REVIEW_CREATORS, REVIEW_OWNER_ROLES, REVIEW_STAFF, reviewScope, reviewWhatsappMessage, slideName } from "@/lib/reviews";

type Res = { error?: string; ok?: boolean };
const isUuid = (s: unknown): s is string => typeof s === "string" && /^[0-9a-f-]{36}$/i.test(s);
const refresh = (id: string) => {
  revalidatePath("/revisiones");
  revalidatePath(`/revisiones/${id}`);
};

/** Revisión que la persona puede ver y modificar como equipo. */
async function staffReview(id: string) {
  const user = await requireUser([...REVIEW_STAFF]);
  const review = isUuid(id) ? await prisma.review.findFirst({ where: { id, ...reviewScope(user) } }) : null;
  if (!review) throw new Error("Revisión no encontrada");
  return { user, review };
}

/** Slide al que el equipo puede cambiar copy o arte: en borrador, o con la revisión en ajustes mientras el slide esté por corregir. */
async function adjustableSlide(slideId: string, mode: "any" | "adjust") {
  const user = await requireUser([...REVIEW_STAFF]);
  const slide = isUuid(slideId) ? await prisma.reviewSlide.findUnique({ where: { id: slideId }, include: { review: true, assets: true } }) : null;
  if (!slide) return { error: "Slide no encontrado" };
  const ok = await prisma.review.findFirst({ where: { id: slide.reviewId, ...reviewScope(user) }, select: { id: true } });
  if (!ok) return { error: "Slide no encontrado" };
  const inAdjust = slide.review.status === "EN_AJUSTES" && (slide.status === "CAMBIOS" || slide.status === "PENDIENTE");
  if (mode === "adjust" ? !inAdjust : slide.review.status !== "BORRADOR" && !inAdjust) return { error: "Este slide ya no se puede cambiar ahora" };
  return { user, slide };
}

async function draftSlide(slideId: string) {
  const user = await requireUser([...REVIEW_STAFF]);
  const slide = isUuid(slideId) ? await prisma.reviewSlide.findUnique({ where: { id: slideId }, include: { review: true, assets: true } }) : null;
  if (!slide) throw new Error("Slide no encontrado");
  const ok = await prisma.review.findFirst({ where: { id: slide.reviewId, ...reviewScope(user) }, select: { id: true } });
  if (!ok) throw new Error("Slide no encontrado");
  if (slide.review.status !== "BORRADOR") throw new Error("La revisión ya está publicada: ya no se pueden cambiar sus slides");
  return { user, slide };
}

// ---------- Equipo: crear y armar ----------
const metaSchema = z.object({
  title: z.string().trim().min(3, "Escribe el título de la revisión").max(191, "El título es demasiado largo"),
  copyUserId: z.string().uuid("Elige quién atiende los ajustes de COPY"),
  artUserId: z.string().uuid("Elige quién atiende los ajustes de ARTE"),
  respondBy: z.string().refine(isValidIsoDate, "Indica la fecha límite de respuesta del cliente"),
  notifyEmails: z.string(),
});

async function checkMeta(raw: Record<string, unknown>): Promise<{ error: string } | { data: { title: string; copyUserId: string; artUserId: string; respondBy: string; notifyEmails: string } }> {
  const parsed = metaSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const emails = uniqueEmails(splitEmails(d.notifyEmails));
  if (emails.length === 0) return { error: "Agrega al menos un correo para avisar al cliente" };
  if (!emails.every(isEmail)) return { error: "Hay un correo no válido en la lista de avisos" };
  const team = await prisma.user.findMany({ where: { id: { in: [d.copyUserId, d.artUserId] }, role: { in: REVIEW_OWNER_ROLES }, active: true }, select: { id: true } });
  if (!team.some((t) => t.id === d.copyUserId) || !team.some((t) => t.id === d.artUserId)) return { error: "Los responsables deben ser personas activas del TEAM 311, Editores o PROJECT 311" };
  return { data: { ...d, notifyEmails: emails.join(",") } };
}

export async function createReview(_p: Res | undefined, fd: FormData): Promise<Res> {
  const user = await requireUser([...REVIEW_CREATORS]);
  const ids = z.object({ clientId: z.string().uuid("Elige un cliente"), projectId: z.string().uuid("Elige un proyecto") }).safeParse(Object.fromEntries(fd));
  if (!ids.success) return { error: ids.error.issues[0].message };
  const project = await prisma.project.findFirst({ where: { id: ids.data.projectId, clientId: ids.data.clientId } });
  if (!project) return { error: "El proyecto no pertenece al cliente" };
  const meta = await checkMeta(Object.fromEntries(fd));
  if ("error" in meta) return { error: meta.error };
  const d = meta.data;
  const review = await prisma.review.create({
    data: {
      clientId: ids.data.clientId, projectId: project.id, title: d.title, copyUserId: d.copyUserId, artUserId: d.artUserId,
      notifyEmails: d.notifyEmails, respondBy: new Date(`${d.respondBy}T12:00:00`), createdById: user.id,
    },
  });
  revalidatePath("/revisiones");
  redirect(`/revisiones/${review.id}`);
}

/** Cambia el título, responsables, correos y fecha límite (mientras la revisión no esté aprobada). */
export async function updateReviewMeta(id: string, input: Record<string, string>): Promise<Res> {
  const { review } = await staffReview(id);
  if (review.status === "APROBADA") return { error: "La revisión ya está aprobada" };
  const meta = await checkMeta(input);
  if ("error" in meta) return { error: meta.error };
  const d = meta.data;
  // Solo mientras es borrador se puede pasar la revisión a otro cliente / proyecto del catálogo
  let moveTo: { clientId: string; projectId: string } | undefined;
  if (review.status === "BORRADOR" && input.clientId && input.projectId && (input.clientId !== review.clientId || input.projectId !== review.projectId)) {
    const project = await prisma.project.findFirst({ where: { id: input.projectId, clientId: input.clientId }, select: { id: true } });
    if (!project) return { error: "El proyecto no pertenece al cliente elegido" };
    moveTo = { clientId: input.clientId, projectId: project.id };
  }
  await prisma.review.update({ where: { id }, data: { ...moveTo, title: d.title, copyUserId: d.copyUserId, artUserId: d.artUserId, notifyEmails: d.notifyEmails, respondBy: new Date(`${d.respondBy}T12:00:00`) } });
  refresh(id);
  return { ok: true };
}

export async function addSlide(reviewId: string) {
  const { review } = await staffReview(reviewId);
  if (review.status !== "BORRADOR") throw new Error("La revisión ya está publicada");
  const last = await prisma.reviewSlide.aggregate({ where: { reviewId }, _max: { position: true } });
  const slide = await prisma.reviewSlide.create({ data: { reviewId, position: (last._max.position ?? 0) + 1, copy: "" } });
  return { id: slide.id, position: slide.position, title: null as string | null, kind: null as string | null, channel: slide.channel, publishOn: null as string | null, copy: "", assets: [] as { id: string; type: string; name: string }[] };
}

/** Autoguardado del copy, canal y fecha de publicación de un slide. */
export async function saveSlide(slideId: string, input: { title: string; kind: string; copy: string; channels: string[]; publishOn: string | null }): Promise<Res> {
  const { slide } = await draftSlide(slideId);
  if (input.copy.length > MAX_COPY) return { error: `El copy no puede pasar de ${MAX_COPY} caracteres` };
  const channels = CHANNELS.map((c) => c.value as string).filter((c) => input.channels.includes(c));
  if (channels.length === 0) return { error: "Marca al menos un canal (Facebook o Instagram)" };
  if (input.kind && !isSlideKind(input.kind)) return { error: "Tipo de slide no válido" };
  const title = input.title.trim().slice(0, 191) || null;
  if (input.publishOn && !isValidIsoDate(input.publishOn)) return { error: "Fecha de publicación no válida" };
  await prisma.reviewSlide.update({ where: { id: slide.id }, data: { copy: input.copy, title, kind: input.kind || null, channel: channels.join(","), publishOn: input.publishOn ? new Date(`${input.publishOn}T12:00:00`) : null } });
  return { ok: true };
}

/** Autoguardado de los campos del anuncio (solo AD, en borrador): título, descripción, botón y dominio. */
export async function saveSlideAd(slideId: string, input: { title: string; description: string; cta: string; domain: string }): Promise<Res> {
  const { slide } = await draftSlide(slideId);
  if (input.cta && !isAdCta(input.cta)) return { error: "Botón no válido" };
  const domain = input.domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#\s]/)[0].slice(0, 191);
  await prisma.reviewSlide.update({ where: { id: slide.id }, data: { adTitle: input.title.trim().slice(0, 191) || null, adDescription: input.description.trim().slice(0, 255) || null, adCta: input.cta || null, adDomain: domain || null } });
  return { ok: true };
}

/** Título y botón de una tarjeta de carrusel de anuncios (en borrador). */
export async function saveAssetAd(assetId: string, input: { title: string; cta: string }): Promise<Res> {
  const asset = isUuid(assetId) ? await prisma.reviewAsset.findUnique({ where: { id: assetId } }) : null;
  if (!asset) return { error: "Archivo no encontrado" };
  await draftSlide(asset.slideId);
  if (input.cta && !isAdCta(input.cta)) return { error: "Botón no válido" };
  await prisma.reviewAsset.update({ where: { id: asset.id }, data: { adTitle: input.title.trim().slice(0, 120) || null, adCta: input.cta || null } });
  return { ok: true };
}

export async function deleteSlide(slideId: string): Promise<Res> {
  const { slide } = await draftSlide(slideId);
  await prisma.reviewSlide.delete({ where: { id: slide.id } });
  await Promise.all(slide.assets.map((a) => deleteObject(a.key).catch(() => {})));
  const rest = await prisma.reviewSlide.findMany({ where: { reviewId: slide.reviewId }, orderBy: { position: "asc" } });
  await prisma.$transaction(rest.map((s, i) => prisma.reviewSlide.update({ where: { id: s.id }, data: { position: i + 1 } })));
  refresh(slide.reviewId);
  return { ok: true };
}

export async function reorderSlides(reviewId: string, orderedIds: string[]): Promise<Res> {
  const { review } = await staffReview(reviewId);
  if (review.status !== "BORRADOR") return { error: "La revisión ya está publicada" };
  const current = await prisma.reviewSlide.findMany({ where: { reviewId }, select: { id: true } });
  if (orderedIds.length !== current.length || new Set(orderedIds).size !== current.length || !current.every((s) => orderedIds.includes(s.id))) {
    return { error: "La lista de slides cambió; recarga la página e inténtalo de nuevo" };
  }
  await prisma.$transaction(orderedIds.map((id, i) => prisma.reviewSlide.update({ where: { id }, data: { position: i + 1 } })));
  return { ok: true };
}

export async function deleteAsset(assetId: string): Promise<Res> {
  const asset = isUuid(assetId) ? await prisma.reviewAsset.findUnique({ where: { id: assetId } }) : null;
  if (!asset) return { error: "Archivo no encontrado" };
  const loaded = await adjustableSlide(asset.slideId, "any");
  if ("error" in loaded) return { error: loaded.error };
  const { slide } = loaded;
  if (slide.review.status !== "BORRADOR" && asset.version <= slide.artVersion) return { error: "Solo se puede quitar el arte nuevo que todavía no se aplica" };
  await prisma.reviewAsset.delete({ where: { id: asset.id } });
  await deleteObject(asset.key).catch(() => {});
  const rest = await prisma.reviewAsset.findMany({ where: { slideId: slide.id, version: asset.version }, orderBy: { position: "asc" } });
  await prisma.$transaction(rest.map((a, i) => prisma.reviewAsset.update({ where: { id: a.id }, data: { position: i + 1 } })));
  refresh(slide.reviewId);
  return { ok: true };
}

/** Mueve una imagen del carrusel una posición hacia arriba (-1) o abajo (1). */
export async function moveAsset(assetId: string, dir: -1 | 1): Promise<Res> {
  const asset = isUuid(assetId) ? await prisma.reviewAsset.findUnique({ where: { id: assetId } }) : null;
  if (!asset) return { error: "Archivo no encontrado" };
  await draftSlide(asset.slideId);
  const all = await prisma.reviewAsset.findMany({ where: { slideId: asset.slideId }, orderBy: { position: "asc" } });
  const i = all.findIndex((a) => a.id === assetId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= all.length) return {};
  [all[i], all[j]] = [all[j], all[i]];
  await prisma.$transaction(all.map((a, k) => prisma.reviewAsset.update({ where: { id: a.id }, data: { position: k + 1 } })));
  return { ok: true };
}

/** Publica la revisión al cliente: valida que todo esté completo y le avisa por correo. */
export async function publishReview(reviewId: string): Promise<Res & { dryRun?: boolean }> {
  const { user, review } = await staffReview(reviewId);
  if (review.status !== "BORRADOR") return { error: "La revisión ya está publicada" };
  const full = await prisma.review.findUniqueOrThrow({
    where: { id: reviewId },
    include: { client: { select: { companyName: true, newReviewUx: true } }, slides: { orderBy: { position: "asc" }, include: { assets: true } } },
  });
  if (full.slides.length === 0) return { error: "Agrega al menos un slide antes de publicar" };
  const incomplete = full.slides.filter((s) => !s.copy.trim() || s.assets.length === 0).map((s) => s.position);
  if (incomplete.length) return { error: `Estos slides necesitan copy y arte antes de publicar: ${incomplete.join(", ")}` };
  const noKind = full.slides.filter((s) => !s.kind).map((s) => s.position);
  if (noKind.length) return { error: `Elige el tipo (BANNER, VIDEO, ÁLBUM o AD) en estos slides antes de publicar: ${noKind.join(", ")}` };
  if (!full.respondBy) return { error: "Indica la fecha límite de respuesta del cliente" };

  await prisma.review.update({ where: { id: reviewId }, data: { status: "PUBLICADA", publishedAt: new Date(), round: 1 } });
  refresh(reviewId);

  // El aviso al cliente no debe impedir que la revisión quede publicada
  let dryRun = false;
  try {
    const logo = await readLogo311();
    const mail = reviewPublishedEmail({
      clientName: full.client.companyName, title: full.title, slideCount: full.slides.length, respondBy: fmtDate(full.respondBy),
      link: await reviewLink(full.id), withLogo: !!logo, newUx: true,
    });
    const r = await sendMail({
      to: splitEmails(full.notifyEmails), ...mail,
      inline: logo ? [{ cid: "logo311", content: logo.data, contentType: logo.contentType, filename: `logo.${logo.format}` }] : undefined,
    });
    dryRun = !!r.dryRun;
  } catch (e) {
    console.error("[revisiones] no se pudo avisar al cliente:", e);
    return { ok: true, error: "La revisión quedó publicada, pero no se pudo enviar el correo al cliente. Avísale por otro medio." };
  }
  void user;
  return { ok: true, dryRun };
}

/** El equipo vuelve a abrir un slide aprobado (con motivo). */
export async function reopenSlide(slideId: string, reason: string): Promise<Res> {
  const user = await requireUser([...REVIEW_STAFF]);
  const slide = isUuid(slideId) ? await prisma.reviewSlide.findUnique({ where: { id: slideId } }) : null;
  const review = slide ? await prisma.review.findFirst({ where: { id: slide.reviewId, ...reviewScope(user) } }) : null;
  if (!slide || !review) return { error: "Slide no encontrado" };
  if (slide.status !== "APROBADO") return { error: "El slide no está aprobado" };
  const why = reason.trim();
  if (why.length < 3) return { error: "Indica el motivo para reabrir el slide" };
  await prisma.$transaction([
    prisma.reviewSlide.update({ where: { id: slide.id }, data: { status: "PENDIENTE", approvedAt: null, approvedByName: null, reopenedReason: why.slice(0, 500) } }),
    prisma.review.update({ where: { id: review.id }, data: { status: review.status === "APROBADA" ? "PUBLICADA" : review.status, approvedAt: null, approvedByName: null } }),
  ]);
  refresh(review.id);
  return { ok: true };
}

// ---------- Cliente: revisar ----------
/** ¿El cliente de esta revisión está en el piloto del nuevo diseño? */

/** Quien revisa desde el enlace o el código (sin usuario): tiene nombre y pase vigente de esa revisión. */
async function clientReview(reviewId: string) {
  const a = await clientActor(reviewId);
  return { user: { id: null as string | null, name: a.name }, review: a.review };
}

/** La primera vez que el cliente pulsa «Iniciar revisión». */
export async function startReview(reviewId: string): Promise<Res> {
  let user, review;
  try { ({ user, review } = await clientReview(reviewId)); } catch (e) { return { error: (e as Error).message }; }
  if (!review.startedAt) {
    await prisma.review.update({ where: { id: reviewId }, data: { startedAt: new Date() } });
    // Aviso al equipo: el cliente ya abrió la revisión
    await notifyUsers(await teamRecipients(review), { actorId: null, kind: "REVIEW_STARTED", title: `${user.name} empezó a revisar «${review.title}»`, body: "El cliente ya abrió la revisión", link: `/revisiones/${review.id}` });
  }
  refresh(reviewId);
  return { ok: true };
}

type CommentInput = { id?: string; slideId: string; target: "COPY" | "ART" | "NOTE"; body: string; imageNo?: number | null; videoSec?: number | null; artFormat?: string | null };

/** Autoguardado de un comentario del cliente (borrador hasta que envíe sus ajustes). */
export async function saveComment(input: CommentInput): Promise<Res & { id?: string }> {
  const slide = isUuid(input.slideId) ? await prisma.reviewSlide.findUnique({ where: { id: input.slideId }, include: { review: true } }) : null;
  if (!slide) return { error: "Slide no encontrado" };
  let user, review;
  try { ({ user, review } = await clientReview(slide.reviewId)); } catch (e) { return { error: (e as Error).message }; }
  if (review.status !== "PUBLICADA") return { error: "Esta revisión ya no admite comentarios" };
  if (slide.status !== "PENDIENTE" && slide.status !== "AJUSTADO") return { error: "Este slide ya no admite comentarios" };
  if (input.target !== "COPY" && input.target !== "ART" && input.target !== "NOTE") return { error: "Comentario no válido" };
  const body = input.body.trim();
  if (!body) return { error: "Escribe el comentario" };
  if (body.length > MAX_COMMENT) return { error: `El comentario no puede pasar de ${MAX_COMMENT} caracteres` };
  const data = {
    body,
    artFormat: input.target === "ART" && slide.kind === "AD" && isAdFormat(input.artFormat) ? input.artFormat : null,
    imageNo: input.target === "ART" && input.imageNo && input.imageNo >= 1 && input.imageNo <= MAX_ASSETS ? Math.floor(input.imageNo) : null,
    videoSec: input.target === "ART" && input.videoSec != null && input.videoSec >= 0 && input.videoSec <= 99999 ? Math.floor(input.videoSec) : null,
  };
  if (input.id) {
    const mine = await prisma.reviewComment.findFirst({ where: { id: input.id, slideId: slide.id, sentAt: null } });
    if (!mine) return { error: "Ese comentario ya se envió o no existe" };
    await prisma.reviewComment.update({ where: { id: mine.id }, data });
    return { ok: true, id: mine.id };
  }
  const c = await prisma.reviewComment.create({ data: { ...data, reviewId: review.id, slideId: slide.id, target: input.target, round: review.round, authorId: null, authorName: user.name } });
  return { ok: true, id: c.id };
}

export async function deleteComment(commentId: string): Promise<Res> {
  const c = isUuid(commentId) ? await prisma.reviewComment.findFirst({ where: { id: commentId, sentAt: null } }) : null;
  if (!c) return { error: "Ese comentario ya se envió o no existe" };
  try { await clientReview(c.reviewId); } catch (e) { return { error: (e as Error).message }; }
  await prisma.reviewComment.delete({ where: { id: c.id } });
  return { ok: true };
}

/** Personas del equipo a las que se avisa de lo que hace el cliente. */
async function teamRecipients(review: { copyUserId: string | null; artUserId: string | null }, extra: (string | null)[] = []) {
  const managers = await taskManagerIds();
  return [...new Set([...managers, ...extra, review.copyUserId, review.artUserId].filter((x): x is string => !!x))];
}

/** El cliente aprueba un slide: queda bloqueado. Si ya están todos aprobados, la revisión se cierra con registro. */
export async function approveSlide(slideId: string): Promise<Res & { allApproved?: boolean }> {
  const slide = isUuid(slideId) ? await prisma.reviewSlide.findUnique({ where: { id: slideId } }) : null;
  if (!slide) return { error: "Slide no encontrado" };
  let user, review;
  try { ({ user, review } = await clientReview(slide.reviewId)); } catch (e) { return { error: (e as Error).message }; }
  const W = wordsFor(true);
  if (review.status !== "PUBLICADA") return { error: "Esta revisión ya no admite cambios" };
  if (slide.status !== "PENDIENTE" && slide.status !== "AJUSTADO") return { error: W.slide === "Slide" ? "Este slide no se puede aprobar ahora" : "Esta publicación no se puede aprobar ahora" };
  const drafts = await prisma.reviewComment.count({ where: { slideId, sentAt: null } });
  if (drafts > 0) return { error: W.draftsWarn };

  await prisma.reviewSlide.update({ where: { id: slideId }, data: { status: "APROBADO", approvedAt: new Date(), approvedByName: user.name } });
  const open = await prisma.reviewSlide.count({ where: { reviewId: review.id, status: { not: "APROBADO" } } });
  if (open === 0) {
    await prisma.review.update({ where: { id: review.id }, data: { status: "APROBADA", approvedAt: new Date(), approvedByName: user.name } });
    await notifyUsers(await teamRecipients(review), { actorId: null, kind: "REVIEW_APPROVED", title: `Revisión aprobada: ${review.title}`, body: `${user.name} aprobó todos los slides`, link: `/revisiones/${review.id}` });
  }
  refresh(review.id);
  return { ok: true, allApproved: open === 0 };
}

/** Segundos que el cliente tiene para deshacer una aprobación (más una pequeña tolerancia por la conexión). */
const UNDO_SECONDS = 10;
const UNDO_GRACE = 6;

/**
 * El cliente deshace la aprobación de un slide, durante los primeros segundos después de aprobarlo (nuevo diseño).
 * Si esa aprobación había cerrado la revisión, la revisión vuelve a «por revisar» y se avisa al equipo de la corrección.
 */
export async function undoApproval(slideId: string): Promise<Res> {
  const slide = isUuid(slideId) ? await prisma.reviewSlide.findUnique({ where: { id: slideId } }) : null;
  if (!slide) return { error: "Publicación no encontrada" };
  let user, review;
  try { ({ user, review } = await clientReview(slide.reviewId)); } catch (e) { return { error: (e as Error).message }; }
  if (slide.status !== "APROBADO" || !slide.approvedAt) return { error: "Esta publicación no está aprobada" };
  if (Date.now() - slide.approvedAt.getTime() > (UNDO_SECONDS + UNDO_GRACE) * 1000) return { error: "Ya pasó el tiempo para deshacer. Si necesitas un cambio, pídelo en el grupo de trabajo por WhatsApp." };
  if (review.status !== "PUBLICADA" && review.status !== "APROBADA") return { error: "Esta revisión ya no admite cambios" };

  const wasClosed = review.status === "APROBADA";
  const back = slide.copyVersion > 1 || slide.artVersion > 1 ? "AJUSTADO" : "PENDIENTE"; // vuelve a como estaba antes de aprobarla
  await prisma.$transaction([
    prisma.reviewSlide.update({ where: { id: slideId }, data: { status: back, approvedAt: null, approvedByName: null } }),
    ...(wasClosed ? [prisma.review.update({ where: { id: review.id }, data: { status: "PUBLICADA", approvedAt: null, approvedByName: null } })] : []),
  ]);
  if (wasClosed) {
    await notifyUsers(await teamRecipients(review), {
      actorId: null, kind: "REVIEW_APPROVED", title: `Corrección: se deshizo la aprobación de «${review.title}»`,
      body: `${user.name} deshizo la última aprobación; la revisión vuelve a estar por revisar`, link: `/revisiones/${review.id}`,
    });
  }
  refresh(review.id);
  return { ok: true };
}

/**
 * El cliente aprueba de una vez las publicaciones que todavía no ha revisado (nuevo diseño): las que no tienen cambios pedidos.
 * Si con eso quedan todas aprobadas, la revisión se cierra con registro y se avisa al equipo, igual que al aprobar una por una.
 */
export async function approveRemaining(reviewId: string): Promise<Res & { allApproved?: boolean; count?: number }> {
  let user, review;
  try { ({ user, review } = await clientReview(reviewId)); } catch (e) { return { error: (e as Error).message }; }
  if (review.status !== "PUBLICADA") return { error: "Esta revisión ya no admite cambios" };
  const slides = await prisma.reviewSlide.findMany({ where: { reviewId }, select: { id: true, status: true } });
  const withDraft = new Set((await prisma.reviewComment.findMany({ where: { reviewId, sentAt: null }, select: { slideId: true } })).map((d) => d.slideId));
  const targets = slides.filter((s) => (s.status === "PENDIENTE" || s.status === "AJUSTADO") && !withDraft.has(s.id)).map((s) => s.id);
  if (targets.length === 0) return { error: "No hay publicaciones por aprobar" };

  await prisma.reviewSlide.updateMany({ where: { id: { in: targets } }, data: { status: "APROBADO", approvedAt: new Date(), approvedByName: user.name } });
  const open = await prisma.reviewSlide.count({ where: { reviewId, status: { not: "APROBADO" } } });
  if (open === 0) {
    await prisma.review.update({ where: { id: reviewId }, data: { status: "APROBADA", approvedAt: new Date(), approvedByName: user.name } });
    await notifyUsers(await teamRecipients(review), { actorId: null, kind: "REVIEW_APPROVED", title: `Revisión aprobada: ${review.title}`, body: `${user.name} aprobó todos los slides`, link: `/revisiones/${review.id}` });
  }
  refresh(reviewId);
  return { ok: true, allApproved: open === 0, count: targets.length };
}

/** El cliente envía todos sus comentarios: empieza el trabajo del equipo. */
export async function sendAdjustments(reviewId: string): Promise<Res & { count?: number }> {
  let user, review;
  try { ({ user, review } = await clientReview(reviewId)); } catch (e) { return { error: (e as Error).message }; }
  if (review.status !== "PUBLICADA") return { error: "Esta revisión ya no admite cambios" };
  const slides = await prisma.reviewSlide.findMany({ where: { reviewId }, orderBy: { position: "asc" }, select: { id: true, position: true, status: true, title: true } });
  const drafts = await prisma.reviewComment.findMany({ where: { reviewId, sentAt: null } });
  const ux = true;
  if (drafts.length === 0) return { error: ux ? "No pediste cambios. Si todo está bien, aprueba las publicaciones." : "No tienes comentarios para enviar. Si todo está bien, aprueba los slides." };
  const withDraft = new Set(drafts.map((d) => d.slideId));
  const untouched = slides.filter((s) => s.status !== "APROBADO" && !withDraft.has(s.id)).map((s) => s.position);
  if (untouched.length) return { error: ux ? `Te ${untouched.length === 1 ? "falta 1 publicación" : `faltan ${untouched.length} publicaciones`} por revisar: ${untouched.length === 1 ? "la " : "la "}${untouched.length === 1 ? untouched[0] : `${untouched.slice(0, -1).join(", la ")} y la ${untouched[untouched.length - 1]}`}. Tócala${untouched.length === 1 ? "" : "s"} para verla${untouched.length === 1 ? "" : "s"}.` : `Antes de enviar, revisa estos slides (apruébalos o coméntalos): ${untouched.join(", ")}` };

  const now = new Date();
  await prisma.$transaction([
    prisma.reviewComment.updateMany({ where: { reviewId, sentAt: null }, data: { sentAt: now, round: review.round } }),
    prisma.reviewSlide.updateMany({ where: { id: { in: [...withDraft] } }, data: { status: "CAMBIOS" } }),
    prisma.review.update({ where: { id: reviewId }, data: { status: "EN_AJUSTES" } }),
  ]);

  const copyN = drafts.filter((d) => d.target === "COPY").length;
  const artN = drafts.filter((d) => d.target === "ART").length;
  const noteN = drafts.filter((d) => d.target === "NOTE").length;
  const owners = await createAdjustmentTask(review, drafts, slides);
  // Quien atiende los ajustes ya recibe el aviso de su tarea; aquí solo se avisa a quienes gestionan
  await notifyUsers((await teamRecipients(review)).filter((id) => !owners.includes(id)), {
    actorId: null, kind: "REVIEW_SENT", title: `${user.name} envió ajustes: ${review.title}`,
    body: `${copyN} de copy · ${artN} de arte${noteN ? ` · ${noteN} nota(s)` : ""} (ronda ${review.round})`, link: `/revisiones/${reviewId}`,
  });
  refresh(reviewId);
  return { ok: true, count: drafts.length };
}

const TARGET_ORDER = { COPY: 0, ART: 1, NOTE: 2 } as const;

// ---------- Tarea de ajustes (una por ronda, con una subtarea por comentario) ----------
type ReviewRow = NonNullable<Awaited<ReturnType<typeof prisma.review.findFirst>>>;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const snippet = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** Crea la tarea del equipo por los ajustes del cliente. Devuelve a quién se asignó. */
async function createAdjustmentTask(
  review: ReviewRow,
  comments: { id: string; slideId: string; target: "COPY" | "ART" | "NOTE"; body: string; imageNo: number | null; videoSec: number | null; artFormat?: string | null; createdAt: Date }[],
  slides: { id: string; position: number; title?: string | null }[],
): Promise<string[]> {
  const area = await prisma.area.upsert({ where: { name: "REDES Y ADS" }, create: { name: "REDES Y ADS", color: "#AF52DE" }, update: {} });
  const pos = new Map(slides.map((s) => [s.id, s.position]));
  const titles = new Map(slides.map((s) => [s.id, s.title]));
  const sorted = [...comments].sort((a, b) => (pos.get(a.slideId)! - pos.get(b.slideId)!) || (a.target === b.target ? a.createdAt.getTime() - b.createdAt.getTime() : TARGET_ORDER[a.target] - TARGET_ORDER[b.target]));
  const ownerOf = (t: "COPY" | "ART" | "NOTE") => (t === "COPY" ? review.copyUserId : t === "ART" ? review.artUserId : review.copyUserId ?? review.artUserId);
  const owners = [...new Set(sorted.map((c) => ownerOf(c.target)).filter((x): x is string => !!x))];
  const assignees = owners.length ? owners : [review.createdById];
  const title = `Ajustes · ${review.title} · Ronda ${review.round}`.slice(0, 191);
  const due = new Date(Date.now() + 48 * 3600_000);
  const link = `${await getBaseUrl()}/revisiones/${review.id}`;

  const task = await prisma.task.create({
    data: {
      clientId: review.clientId, projectId: review.projectId, areaId: area.id, title,
      descriptionHtml: `<p>El cliente envió ajustes en la revisión <strong>${esc(review.title)}</strong> (ronda ${review.round}). Cada subtarea abre el slide que hay que corregir.</p><p>${esc(link)}</p>`,
      dueAt: due, createdById: review.createdById, reviewId: review.id, reviewRound: review.round,
      assignees: { create: assignees.map((userId) => ({ userId })) },
      subtasks: {
        create: sorted.map((c, i) => ({
          title: `${slideName(pos.get(c.slideId)!, titles.get(c.slideId))} · ${c.target === "COPY" ? "COPY" : c.target === "ART" ? "ARTE" : "NOTA"}${c.imageNo ? ` (imagen ${c.imageNo})` : ""}${c.artFormat ? ` (medida ${formatLabel(c.artFormat)})` : ""}${c.videoSec != null ? ` (video ${fmtSec(c.videoSec)})` : ""} — ${snippet(c.body.replace(/\s+/g, " "), 120)}`.slice(0, 191),
          assigneeId: ownerOf(c.target), position: i, reviewSlideId: c.slideId, reviewCommentId: c.id,
        })),
      },
      events: { create: { userId: review.createdById, kind: "CREATED", note: "Generada por los ajustes que envió el cliente" } },
    },
    include: { client: { select: { companyName: true } }, project: { select: { projectName: true } }, assignees: { include: { user: { select: { email: true, name: true } } } } },
  });

  await notifyUsers(assignees, { kind: "TASK_ASSIGNED", title: `Nueva tarea: ${task.title}`, body: `${task.client.companyName} · ${task.project.projectName} — entrega ${formatMx(task.dueAt)}`, link: `/tareas?tarea=${task.id}` });
  try {
    const logo = await readLogo311();
    const taskUrl = `${await getBaseUrl()}/tareas?tarea=${task.id}`;
    await sendMail({
      to: task.assignees.map((a) => a.user.email),
      ...tareaAsignadaEmail({ title: task.title, clientName: task.client.companyName, projectName: task.project.projectName, due: formatMx(task.dueAt), byName: "Revisiones", link: taskUrl, withLogo: !!logo }),
      inline: logo ? [{ cid: "logo311", content: logo.data, contentType: logo.contentType, filename: `logo.${logo.format}` }] : undefined,
    });
  } catch (e) {
    console.error("[revisiones] no se pudo avisar de la tarea:", e);
  }
  revalidatePath("/tareas");
  return assignees;
}

/** Ajustes de la ronda en curso: cuántos faltan por hacer y qué tipo son. */
async function roundStatus(review: { id: string; round: number }) {
  // Las notas que escribe el equipo no son ajustes del cliente: no cuentan como pendientes
  const list = await prisma.reviewComment.findMany({ where: { reviewId: review.id, round: review.round, sentAt: { not: null }, NOT: { target: "NOTE", authorId: { not: null } } }, include: { slide: { select: { position: true, title: true } } }, orderBy: { createdAt: "asc" } });
  return { list, pending: list.filter((c) => !c.resolvedAt).length, copy: list.some((c) => c.target === "COPY"), art: list.some((c) => c.target === "ART") };
}

/** Marca (o desmarca) un ajuste como hecho; se refleja en la subtarea de la tarea. */
export async function resolveComment(commentId: string, done: boolean, note?: string): Promise<Res & { pending?: number }> {
  const user = await requireUser([...REVIEW_STAFF]);
  const c = isUuid(commentId) ? await prisma.reviewComment.findUnique({ where: { id: commentId } }) : null;
  const review = c ? await prisma.review.findFirst({ where: { id: c.reviewId, ...reviewScope(user) } }) : null;
  if (!c || !review) return { error: "Comentario no encontrado" };
  const staffNote = c.target === "NOTE" && !!c.authorId; // las notas del equipo se atienden en cualquier momento
  if (!staffNote && (review.status !== "EN_AJUSTES" || !c.sentAt || c.round !== review.round)) return { error: "Este ajuste ya no se puede cambiar" };
  const cleanNote = note?.trim().slice(0, 500) || null;
  await prisma.$transaction([
    prisma.reviewComment.update({ where: { id: c.id }, data: { resolvedAt: done ? new Date() : null, resolvedById: done ? user.id : null, resolvedNote: done ? cleanNote : null } }),
    prisma.subtask.updateMany({ where: { reviewCommentId: c.id }, data: { done, doneAt: done ? new Date() : null, doneById: done ? user.id : null } }),
  ]);
  refresh(review.id);
  revalidatePath("/tareas");
  return { ok: true, pending: (await roundStatus(review)).pending };
}

/** Nuevo panel: al guardar el copy nuevo o aplicar el arte nuevo, los ajustes pedidos de ese tipo se marcan como hechos. */
async function autoResolve(slide: { id: string; reviewId: string; review: { round: number } }, target: "COPY" | "ART", userId: string) {
  const open = await prisma.reviewComment.findMany({ where: { slideId: slide.id, target, round: slide.review.round, sentAt: { not: null }, resolvedAt: null }, select: { id: true } });
  if (open.length === 0) return;
  const ids = open.map((c) => c.id);
  await prisma.$transaction([
    prisma.reviewComment.updateMany({ where: { id: { in: ids } }, data: { resolvedAt: new Date(), resolvedById: userId } }),
    prisma.subtask.updateMany({ where: { reviewCommentId: { in: ids } }, data: { done: true, doneAt: new Date(), doneById: userId } }),
  ]);
  revalidatePath("/tareas");
}

/**
 * Autoguardado del copy durante los ajustes. No crea «versiones» a mano: cada cambio guardado queda en el historial
 * (con fecha, hora y autor; los guardados seguidos de la misma persona en 3 minutos se juntan en una sola línea).
 * El texto que vio el cliente al empezar la ronda se conserva una vez por ronda para el «Antes / Ahora».
 * Al terminar de escribir (`finalize`), los ajustes de copy de la ronda se marcan como hechos.
 */
export async function autosaveSlideCopy(slideId: string, text: string, finalize = false): Promise<Res> {
  const loaded = await adjustableSlide(slideId, "adjust");
  if ("error" in loaded) return { error: loaded.error };
  const { slide, user } = loaded;
  const next = text.trim();
  if (!next) return { error: "El copy no puede quedar vacío" };
  if (next.length > MAX_COPY) return { error: `El copy no puede pasar de ${MAX_COPY} caracteres` };
  if (next !== slide.copy.trim()) {
    const round = slide.review.round;
    const snap = await prisma.reviewCopyVersion.findFirst({ where: { slideId: slide.id, round }, select: { id: true } });
    const last = await prisma.reviewCopyEdit.findFirst({ where: { slideId: slide.id }, orderBy: { createdAt: "desc" } });
    const merge = !!last && last.authorId === user.id && Date.now() - last.createdAt.getTime() < 3 * 60_000;
    await prisma.$transaction([
      ...(snap ? [] : [prisma.reviewCopyVersion.create({ data: { slideId: slide.id, version: slide.copyVersion, text: slide.copy, round } })]),
      prisma.reviewSlide.update({ where: { id: slide.id }, data: snap ? { copy: next } : { copy: next, copyVersion: slide.copyVersion + 1 } }),
      merge
        ? prisma.reviewCopyEdit.update({ where: { id: last!.id }, data: { text: next, createdAt: new Date() } })
        : prisma.reviewCopyEdit.create({ data: { slideId: slide.id, text: next, authorId: user.id, authorName: user.name } }),
    ]);
  }
  if (finalize) {
    await autoResolve(slide, "COPY", user.id);
    refresh(slide.reviewId); // solo al terminar: refrescar mientras se escribe pisaría lo que la persona está tecleando
  }
  return { ok: true };
}

export type CopyHistoryItem = { id: string; at: string; by: string; text: string; label: string };

/** «Consulta historial»: las versiones anteriores del copy de un slide (solo lectura). */
export async function getCopyHistory(slideId: string): Promise<Res & { items?: CopyHistoryItem[] }> {
  const user = await requireUser([...REVIEW_STAFF]);
  const slide = isUuid(slideId) ? await prisma.reviewSlide.findUnique({ where: { id: slideId }, include: { copyVersions: true, copyEdits: true } }) : null;
  const ok = slide ? await prisma.review.findFirst({ where: { id: slide.reviewId, ...reviewScope(user) }, select: { id: true } }) : null;
  if (!slide || !ok) return { error: "No se encontró la publicación. Recarga la pantalla e inténtalo de nuevo." };
  const items: CopyHistoryItem[] = [
    ...slide.copyVersions.map((v) => ({ id: `v${v.id}`, at: v.createdAt.toISOString(), by: "Texto anterior", text: v.text, label: v.round ? `Texto que vio el cliente (ronda ${v.round})` : `Versión ${v.version}` })),
    ...slide.copyEdits.map((e) => ({ id: `e${e.id}`, at: e.createdAt.toISOString(), by: e.authorName ?? "Equipo", text: e.text, label: "Cambio guardado" })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  return { ok: true, items };
}

/** El equipo deja una nota en una publicación (tema que no es de copy ni de arte). La ve también el cliente. */
export async function addStaffNote(slideId: string, body: string): Promise<Res> {
  const user = await requireUser([...REVIEW_STAFF]);
  const slide = isUuid(slideId) ? await prisma.reviewSlide.findUnique({ where: { id: slideId }, include: { review: true } }) : null;
  const ok = slide ? await prisma.review.findFirst({ where: { id: slide.reviewId, ...reviewScope(user) }, select: { id: true } }) : null;
  if (!slide || !ok) return { error: "No se encontró la publicación. Recarga la pantalla e inténtalo de nuevo." };
  if (slide.review.status === "BORRADOR") return { error: "Las notas se pueden escribir cuando la revisión ya se publicó al cliente." };
  const text = body.trim();
  if (!text) return { error: "Escribe la nota" };
  if (text.length > MAX_COMMENT) return { error: `La nota no puede pasar de ${MAX_COMMENT} caracteres` };
  await prisma.reviewComment.create({ data: { reviewId: slide.reviewId, slideId: slide.id, target: "NOTE", round: slide.review.round, authorId: user.id, authorName: user.name, body: text, sentAt: new Date() } });
  refresh(slide.reviewId);
  return { ok: true };
}

/** Quita una nota del equipo (quien la escribió o el Administrador). */
export async function deleteStaffNote(commentId: string): Promise<Res> {
  const user = await requireUser([...REVIEW_STAFF]);
  const c = isUuid(commentId) ? await prisma.reviewComment.findUnique({ where: { id: commentId } }) : null;
  const ok = c ? await prisma.review.findFirst({ where: { id: c.reviewId, ...reviewScope(user) }, select: { id: true } }) : null;
  if (!c || !ok || c.target !== "NOTE" || !c.authorId) return { error: "Esa nota ya no existe. Recarga la pantalla." };
  if (c.authorId !== user.id && user.role !== "ADMIN") return { error: "Solo quien escribió la nota o el Administrador puede quitarla." };
  await prisma.reviewComment.delete({ where: { id: c.id } });
  refresh(c.reviewId);
  return { ok: true };
}

/** El arte nuevo (ya subido) pasa a ser el que ve el cliente; el anterior queda en el historial. */
export async function applyNewArt(slideId: string): Promise<Res> {
  const loaded = await adjustableSlide(slideId, "adjust");
  if ("error" in loaded) return { error: loaded.error };
  const { slide, user } = loaded;
  if (!slide.assets.some((a) => a.version === slide.artVersion + 1)) return { error: "Primero sube el arte nuevo" };
  await prisma.reviewSlide.update({ where: { id: slide.id }, data: { artVersion: slide.artVersion + 1 } });
  await autoResolve(slide, "ART", user.id);
  refresh(slide.reviewId);
  return { ok: true };
}

/** Descarta el arte nuevo que todavía no se aplica. */
export async function discardNewArt(slideId: string): Promise<Res> {
  const loaded = await adjustableSlide(slideId, "adjust");
  if ("error" in loaded) return { error: loaded.error };
  const { slide } = loaded;
  const pending = slide.assets.filter((a) => a.version > slide.artVersion);
  await prisma.reviewAsset.deleteMany({ where: { id: { in: pending.map((a) => a.id) } } });
  await Promise.all(pending.map((a) => deleteObject(a.key).catch(() => {})));
  refresh(slide.reviewId);
  return { ok: true };
}

/** Datos para avisar al cliente (botón «Enviar al cliente» y mensaje de WhatsApp). */
export async function getSendInfo(reviewId: string): Promise<{ error: string } | { pending: number; message: string; title: string }> {
  const { review } = await staffReview(reviewId);
  const full = await prisma.review.findUniqueOrThrow({ where: { id: reviewId }, include: { client: { select: { companyName: true } } } });
  const st = await roundStatus(review);
  const link = await reviewLink(review.id);
  return { pending: st.pending, title: review.title, message: reviewWhatsappMessage(full.client.companyName, { copy: st.copy, art: st.art }, review.title, link) };
}

/** El equipo devuelve los ajustes al cliente: los slides corregidos pasan a «Ajustado» y empieza una ronda nueva. */
export async function sendToClient(reviewId: string): Promise<Res & { dryRun?: boolean }> {
  const { review } = await staffReview(reviewId);
  if (review.status !== "EN_AJUSTES") return { error: "Esta revisión no tiene ajustes pendientes de enviar" };
  const st = await roundStatus(review);
  if (st.pending > 0) return { error: `Todavía faltan ${st.pending} ajuste(s) por marcar como hechos` };
  const full = await prisma.review.findUniqueOrThrow({ where: { id: reviewId }, include: { client: { select: { companyName: true, newReviewUx: true } } } });

  await prisma.$transaction([
    prisma.reviewSlide.updateMany({ where: { reviewId, status: "CAMBIOS" }, data: { status: "AJUSTADO" } }),
    prisma.review.update({ where: { id: reviewId }, data: { status: "PUBLICADA", round: review.round + 1 } }),
  ]);
  refresh(reviewId);

  try {
    const logo = await readLogo311();
    const mail = reviewAdjustedEmail({
      clientName: full.client.companyName, title: review.title, round: review.round,
      items: st.list.map((c) => true
        ? `Publicación ${c.slide.position}${c.slide.title ? ` · ${c.slide.title}` : ""} · ${c.target === "COPY" ? "Texto" : c.target === "ART" ? "Imagen o video" : "Nota"}: ${snippet(c.body.replace(/\s+/g, " "), 100)}`
        : `${slideName(c.slide.position, c.slide.title)} · ${c.target === "COPY" ? "Copy" : c.target === "ART" ? "Arte" : "Nota"}: ${snippet(c.body.replace(/\s+/g, " "), 100)}`),
      link: await reviewLink(review.id), withLogo: !!logo, newUx: true,
    });
    const r = await sendMail({ to: splitEmails(review.notifyEmails), ...mail, inline: logo ? [{ cid: "logo311", content: logo.data, contentType: logo.contentType, filename: `logo.${logo.format}` }] : undefined });
    return { ok: true, dryRun: !!r.dryRun };
  } catch (e) {
    console.error("[revisiones] no se pudo avisar al cliente:", e);
    return { ok: true, error: "Los ajustes quedaron enviados al cliente en el portal, pero no se pudo mandar el correo. Avísale por WhatsApp." };
  }
}

// ---------- Nuevo panel del Content Manager ----------
type SlideRow = { id: string; position: number; title: string | null; kind: string | null; channel: string; publishOn: string | null; copy: string; ad?: { title: string; description: string; cta: string; domain: string }; assets: { id: string; type: string; name: string }[] };

/** Duplica un slide (copy, tipo, canales y título; sin arte ni fecha) y lo deja justo después del original. */
export async function duplicateSlide(slideId: string): Promise<Res & { slide?: SlideRow }> {
  let loaded;
  try { loaded = await draftSlide(slideId); } catch (e) { return { error: (e as Error).message }; }
  const { slide } = loaded;
  const all = await prisma.reviewSlide.findMany({ where: { reviewId: slide.reviewId }, orderBy: { position: "asc" }, select: { id: true } });
  const created = await prisma.reviewSlide.create({ data: { reviewId: slide.reviewId, position: all.length + 1, title: slide.title, kind: slide.kind, channel: slide.channel, copy: slide.copy, adTitle: slide.adTitle, adDescription: slide.adDescription, adCta: slide.adCta, adDomain: slide.adDomain } });
  const order = all.map((s) => s.id);
  order.splice(order.indexOf(slide.id) + 1, 0, created.id);
  await prisma.$transaction(order.map((id, i) => prisma.reviewSlide.update({ where: { id }, data: { position: i + 1 } })));
  refresh(slide.reviewId);
  return { ok: true, slide: { id: created.id, position: order.indexOf(created.id) + 1, title: created.title, kind: created.kind, channel: created.channel, publishOn: null, copy: created.copy, ad: { title: created.adTitle ?? "", description: created.adDescription ?? "", cta: created.adCta ?? "", domain: created.adDomain ?? "" }, assets: [] } };
}

/** Copia una revisión completa como borrador nuevo: textos, tipos y canales; sin arte, sin fechas y sin avisos al cliente. */
export async function duplicateReview(reviewId: string): Promise<Res & { id?: string }> {
  const { user, review } = await staffReview(reviewId);
  if (!REVIEW_CREATORS.includes(user.role)) return { error: "No tienes permiso para duplicar revisiones" };
  const slides = await prisma.reviewSlide.findMany({ where: { reviewId }, orderBy: { position: "asc" } });
  const copy = await prisma.review.create({
    data: {
      clientId: review.clientId, projectId: review.projectId, title: `${review.title} (copia)`.slice(0, 191), copyUserId: review.copyUserId, artUserId: review.artUserId,
      notifyEmails: review.notifyEmails, createdById: user.id,
      slides: { create: slides.map((s, i) => ({ position: i + 1, title: s.title, kind: s.kind, channel: s.channel, copy: s.copy, adTitle: s.adTitle, adDescription: s.adDescription, adCta: s.adCta, adDomain: s.adDomain })) },
    },
  });
  revalidatePath("/revisiones");
  return { ok: true, id: copy.id };
}

/** Aplica el mismo canal, fecha o tipo a todos los slides de un borrador. */
export async function applyToAll(reviewId: string, input: { channels?: string[]; publishOn?: string | null; kind?: string }): Promise<Res> {
  const { review } = await staffReview(reviewId);
  if (review.status !== "BORRADOR") return { error: "La revisión ya está publicada" };
  const data: { channel?: string; publishOn?: Date | null; kind?: string } = {};
  if (input.channels) {
    const channels = CHANNELS.map((c) => c.value as string).filter((c) => input.channels!.includes(c));
    if (channels.length === 0) return { error: "Marca al menos un canal (Facebook o Instagram)" };
    data.channel = channels.join(",");
  }
  if (input.publishOn !== undefined) {
    if (input.publishOn && !isValidIsoDate(input.publishOn)) return { error: "Fecha de publicación no válida" };
    data.publishOn = input.publishOn ? new Date(`${input.publishOn}T12:00:00`) : null;
  }
  if (input.kind) {
    if (!isSlideKind(input.kind)) return { error: "Tipo no válido" };
    data.kind = input.kind;
  }
  if (Object.keys(data).length === 0) return { error: "Elige qué quieres aplicar a todas" };
  await prisma.reviewSlide.updateMany({ where: { reviewId }, data });
  refresh(reviewId);
  return { ok: true };
}
