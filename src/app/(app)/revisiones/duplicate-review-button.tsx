"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { duplicateReview } from "@/app/actions/reviews";
import { useDialogs } from "@/components/dialogs";
import { Notice } from "@/components/toaster";

/** Crea un borrador nuevo con los textos, tipos y canales de otra revisión (sin arte ni fechas). */
export function DuplicateReviewButton({ id, label = "Duplicar revisión", icon }: { id: string; label?: string; icon?: ReactNode }) {
  const router = useRouter();
  const { confirm } = useDialogs();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string>();
  return (
    <>
      <button type="button" className="btn-outline px-3 py-1.5 text-xs" disabled={pending} onClick={async () => {
        if (!(await confirm({ title: "Duplicar revisión", message: "Se crea un borrador nuevo con los textos, tipos y canales. El arte y las fechas se capturan de nuevo; el cliente no recibe ningún aviso.", confirmLabel: "Duplicar" }))) return;
        start(async () => {
          const r = await duplicateReview(id);
          if (r.error || !r.id) return setErr(r.error ?? "No se pudo duplicar");
          router.push(`/revisiones/${r.id}`);
        });
      }}>{icon} {pending ? "Duplicando…" : label}</button>
      <Notice error={err} />
    </>
  );
}
