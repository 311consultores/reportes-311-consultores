import { requireUser } from "@/lib/auth";
import { getLogo311Key } from "@/lib/branding";
import { saveReviewsWhatsapp, uploadLogo311 } from "@/app/actions/settings";
import { getSetting } from "@/lib/branding";
import { WHATSAPP_KEY } from "@/lib/review-help";
import { ActionForm } from "@/components/action-form";
import { prisma } from "@/lib/prisma";
import { AreasPanel } from "./areas-panel";
import { CmPanelSwitch } from "./cm-panel-switch";
import { cmPanelIds } from "@/lib/cm-panel";

export default async function SettingsPage() {
  await requireUser(["ADMIN"]);
  const hasLogo = !!(await getLogo311Key());
  const whatsapp = (await getSetting(WHATSAPP_KEY)) ?? "";
  const areas = await prisma.area.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { tasks: true, users: true } } } });

  const staff = await prisma.user.findMany({ where: { role: { in: ["ADMIN", "EDITOR", "PROJECT_311", "TEAM_311"] }, active: true }, orderBy: { name: "asc" }, select: { id: true, name: true, role: true } });
  const cmOn = await cmPanelIds();

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="page-title">Configuración</h1>

      <section className="card space-y-5">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Logo de 311 Consultores</h2>
          <p className="meta">
            Aparece en el inicio de sesión, el menú, el encabezado de los reportes, el PDF y los correos. PNG o JPG de hasta 2 MB.
          </p>
        </div>

        {hasLogo ? (
          <div className="rounded-xl border border-black/5 bg-white p-4 dark:border-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/api/branding/logo" alt="Logo actual" className="max-h-20 max-w-full object-contain" />
          </div>
        ) : (
          <p className="meta">Todavía no hay un logo cargado.</p>
        )}

        <ActionForm
          action={uploadLogo311}
          submitLabel={hasLogo ? "Reemplazar logo" : "Subir logo"}
          className="space-y-4"
          successMessage="Logo actualizado"
        >
          <input type="file" name="logo" accept="image/png,image/jpeg" required className="input" />
        </ActionForm>
      </section>

      <section className="card space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">WhatsApp para dudas de los clientes</h2>
          <p className="meta">
            Número (10 dígitos) o enlace de un grupo de WhatsApp. Aparece como el botón «¿Dudas? Escríbenos» en el nuevo panel de Revisiones de los clientes del piloto.
            Si lo dejas vacío, el botón no se muestra.
          </p>
        </div>
        <ActionForm action={saveReviewsWhatsapp} submitLabel="Guardar" className="space-y-4" successMessage="WhatsApp guardado" resetOnSuccess={false}>
          <input name="whatsapp" className="input" maxLength={300} defaultValue={whatsapp} placeholder="5512345678  ó  https://chat.whatsapp.com/…" aria-label="Número o enlace de WhatsApp" />
        </ActionForm>
      </section>

      <section className="card space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Nuevo panel de Revisiones para el Content Manager (piloto)</h2>
          <p className="meta">Marca a las personas que ya usarán el tablero «Mi día», el armado con vista previa y los avisos nuevos. Quien no esté marcado sigue viendo el panel de siempre; puedes activarlo o quitarlo cuando quieras.</p>
        </div>
        <CmPanelSwitch people={staff} initial={cmOn} />
      </section>

      <AreasPanel areas={areas.map((a) => ({ id: a.id, name: a.name, color: a.color, active: a.active, tasks: a._count.tasks, people: a._count.users }))} />
    </div>
  );
}
