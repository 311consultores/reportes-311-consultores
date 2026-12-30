import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CHANGELOG, NEW_DAYS } from "@/lib/changelog";
import { nowMs } from "@/lib/cm-panel";

export const dynamic = "force-dynamic";

const fmt = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });

export default async function NovedadesPage() {
  const me = await requireUser(["ADMIN", "EDITOR"]);
  const now = nowMs();
  const mark = now;
  // Al abrir la sección se apaga el puntito del menú.
  await prisma.user.update({ where: { id: me.id }, data: { changelogSeenAt: new Date(mark) } });
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Novedades</h1>
        <p className="meta">Lo que se ha actualizado en la plataforma, de lo más reciente a lo más antiguo.</p>
      </div>
      {CHANGELOG.map((e) => {
        const fresh = now - new Date(e.date + "T00:00:00").getTime() <= NEW_DAYS * 86400000;
        return (
          <section key={e.id} className="card space-y-2">
            <p className="flex items-center gap-2 text-xs text-zinc-500">{fmt(e.date)}{fresh && <span className="inline-flex items-center gap-1 font-semibold text-[#0066CC] dark:text-[#4DA3FF]"><span className="h-2 w-2 rounded-full bg-[#007AFF]" /> nuevo</span>}</p>
            <h2 className="text-lg font-semibold tracking-tight">{e.title}</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm">{e.items.map((t) => <li key={t}>{t}</li>)}</ul>
          </section>
        );
      })}
    </div>
  );
}
