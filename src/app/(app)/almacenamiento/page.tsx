import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { storageUsage } from "@/lib/storage-usage";
import { REVIEW_STATUS_LABEL } from "@/lib/reviews";
import { fmtMB } from "@/lib/prepare-upload";
import { PurgeButton } from "./purge-button";

export const metadata = { title: "Almacenamiento | Portal de Operaciones" };
export const dynamic = "force-dynamic";

export default async function StoragePage() {
  await requireUser(["ADMIN"]);
  const u = await storageUsage();
  if (!u) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <h1 className="page-title">Almacenamiento</h1>
        <p className="card meta">Los archivos se guardan en S3 / Spaces, así que el tamaño no se mide aquí. Consúltalo en el panel de tu proveedor.</p>
      </div>
    );
  }
  const total = u.modules.reduce((s, m) => s + m.bytes, 0);
  const reclaim = u.reviews.filter((r) => r.status === "APROBADA").reduce((s, r) => s + r.oldBytes, 0);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="page-title">Almacenamiento</h1>
        <p className="meta">Cuánto ocupan los archivos subidos al portal. Las imágenes de Revisiones se optimizan al subirlas; lo que ya estaba subido no se modifica.</p>
      </div>

      <section className="card space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold tracking-tight">Por módulo</h2>
          <p className="text-sm text-zinc-500">Total: <strong className="text-foreground">{fmtMB(total)}</strong>{u.disk && <> · Libre en el disco: <strong className="text-foreground">{fmtMB(u.disk.free)}</strong> de {fmtMB(u.disk.total)}</>}</p>
        </div>
        {u.disk && <p className="text-xs text-zinc-500">El plan de tu hosting puede tener una cuota menor a la del disco; revísala en cPanel.</p>}
        <ul className="divide-y divide-black/5 text-sm dark:divide-white/10">
          {u.modules.map((m) => (
            <li key={m.name} className="py-2">
              <div className="flex justify-between gap-3"><span className="font-medium">{m.name}</span><span className="text-zinc-500">{m.files} archivo(s) · <strong className="text-foreground">{fmtMB(m.bytes)}</strong></span></div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/5 dark:bg-white/10"><div className="h-full rounded-full bg-[#007AFF]" style={{ width: `${total ? Math.max(1, Math.round((m.bytes / total) * 100)) : 0}%` }} /></div>
            </li>
          ))}
        </ul>
      </section>

      <section className="card space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">Revisiones más pesadas</h2>
        <p className="meta">En las revisiones ya aprobadas puedes borrar las versiones anteriores del arte (queda solo el vigente). {reclaim > 0 && <>Podrías liberar hasta <strong className="text-foreground">{fmtMB(reclaim)}</strong> en las de esta lista.</>}</p>
        {u.reviews.length === 0 ? <p className="meta">Todavía no hay arte subido.</p> : (
          <ul className="divide-y divide-black/5 text-sm dark:divide-white/10">
            {u.reviews.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <Link href={`/revisiones/${r.id}`} className="block truncate font-medium hover:underline">{r.title}</Link>
                  <p className="text-xs text-zinc-500">{r.client} · {REVIEW_STATUS_LABEL[r.status as keyof typeof REVIEW_STATUS_LABEL] ?? r.status} · {r.files} archivo(s){r.oldFiles > 0 && <> · versiones anteriores: {r.oldFiles} ({fmtMB(r.oldBytes)})</>}</p>
                </div>
                <div className="flex items-center gap-3"><strong>{fmtMB(r.bytes)}</strong>{r.status === "APROBADA" && r.oldFiles > 0 && <PurgeButton reviewId={r.id} title={r.title} files={r.oldFiles} />}</div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
