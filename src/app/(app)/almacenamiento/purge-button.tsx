"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { useDialogs } from "@/components/dialogs";
import { purgeOldReviewArt } from "@/app/actions/storage";
import { Notice } from "@/components/toaster";

export function PurgeButton({ reviewId, title, files }: { reviewId: string; title: string; files: number }) {
  const { askReason } = useDialogs();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string>();
  async function go() {
    const reason = await askReason({ title: "Borrar versiones anteriores del arte", message: `Se borran ${files} archivo(s) de versiones anteriores de «${title}». Queda solo el arte vigente. No se puede deshacer. Indica el motivo.`, confirmLabel: "Borrar" });
    if (reason === null) return;
    start(async () => {
      const r = await purgeOldReviewArt(reviewId, reason);
      if (r.error) setMsg(r.error); else router.refresh();
    });
  }
  return (
    <span className="inline-flex flex-col items-end">
      <button type="button" className="btn-outline px-2.5 py-1 text-xs text-[#FF3B30]" disabled={pending} onClick={go}><Trash2 size={12} /> Borrar anteriores</button>
      <Notice error={msg} />
    </span>
  );
}
