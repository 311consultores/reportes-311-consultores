import type { ReviewStatus, SlideStatus } from "@prisma/client";

export type AssetData = { id: string; type: string; name: string; adTitle?: string | null; adCta?: string | null; format?: string };

export type CommentData = {
  id: string;
  target: "COPY" | "ART" | "NOTE"; // NOTE: tema que no es de copy ni de arte (Evolutivo 39)
  round: number;
  authorId: string;
  authorName: string;
  body: string;
  imageNo: number | null;
  artFormat?: string | null; // en un AD, sobre qué medida del arte es el ajuste
  videoSec: number | null;
  sentAt: string | null;
  createdAt: string;
  resolvedAt: string | null;
  resolvedNote: string | null;
};

export type SlideData = {
  id: string;
  position: number;
  title: string | null;
  kind: string | null; // BANNER | VIDEO | CARRUSEL (ÁLBUM) | AD
  ad?: { title: string; description: string; cta: string; domain: string } | null; // solo AD
  channel: string; // canales separados por coma
  publishOn: string | null; // AAAA-MM-DD
  copy: string;
  status: SlideStatus;
  approvedByName: string | null;
  approvedAt: string | null;
  reopenedReason: string | null;
  copyVersion: number;
  prevCopy: string | null; // la versión anterior del copy (para comparar)
  artVersion: number;
  assets: AssetData[]; // arte actual (el que ve el cliente); en un AD, el principal 1:1
  altAssets?: AssetData[]; // solo AD: el arte vigente en 9:16 y 1200×628
  prevAssets: AssetData[]; // arte de la versión anterior
  pendingAssets: AssetData[]; // arte nuevo que el equipo prepara y todavía no aplica (solo equipo)
  comments: CommentData[];
};

export type ReviewData = {
  newUx: boolean; // piloto: el cliente de esta revisión ve el nuevo diseño
  id: string;
  title: string;
  status: ReviewStatus;
  round: number;
  startedAt: string | null;
  respondBy: string | null; // AAAA-MM-DD
  clientId: string;
  projectId: string;
  clientName: string;
  clientHasLogo: boolean;
  projectName: string;
  approvedByName: string | null;
  approvedAt: string | null;
  copyUserId: string | null;
  artUserId: string | null;
  notifyEmails: string;
  slides: SlideData[];
};
