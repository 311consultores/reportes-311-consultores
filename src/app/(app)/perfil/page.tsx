import { prisma } from "@/lib/prisma";
import { ROLE_LABEL, STAFF_ROLES } from "@/lib/roles";
import { requireUser } from "@/lib/auth";
import { Avatar } from "@/components/avatar";
import { BirthdayField } from "../usuarios/birthday-field";
import { getLinkedAccount } from "@/lib/account-link";
import { ProfileForm } from "./profile-form";
import { LinkAccount } from "./link-account";
import { TextSizeField } from "./text-size-field";
import { TEXT_SIZE_KEY } from "@/lib/text-size";

export default async function ProfilePage() {
  const me = await requireUser(STAFF_ROLES);
  const isTeam = me.role === "TEAM_311";
  const linked = me.role === "ADMIN" ? await getLinkedAccount(me.id, me.role) : null;
  const bdayMsgs = me.role === "CLIENTE" ? [] : await prisma.birthdayMessage.findMany({ where: { toUserId: me.id }, orderBy: { createdAt: "desc" }, select: { id: true, body: true, year: true, fromUser: { select: { name: true } } } });
  const textSize = (await prisma.appSetting.findUnique({ where: { key: TEXT_SIZE_KEY(me.id) } }))?.value === "large" ? "large" : "normal";
  const [row, projects] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: me.id }, select: { email: true, birthday: true, photoUrl: true, phone: true } }),
    prisma.project.findMany({
      where: { id: { in: me.projectAccess.map((p) => p.projectId) } },
      include: { client: { select: { companyName: true } } },
      orderBy: [{ client: { companyName: "asc" } }, { projectName: "asc" }],
    }),
  ]);

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="page-title">Mi perfil</h1>

      <section className="card space-y-5">
        <div className="flex items-center gap-4">
          <Avatar name={me.name} userId={me.id} photoKey={row.photoUrl} size={64} />
          <div>
            <p className="text-lg font-semibold tracking-tight">{me.name}</p>
            <p className="meta">{row.email} · {ROLE_LABEL[me.role]}</p>
          </div>
        </div>
        <ProfileForm name={me.name} userId={me.id} photoKey={row.photoUrl}>
          <div><label className="label">Fecha de cumpleaños</label><BirthdayField value={row.birthday} /></div>
          <div>
            <label className="label" htmlFor="phone">Teléfono / WhatsApp (opcional)</label>
            <input id="phone" name="phone" type="tel" inputMode="tel" maxLength={20} defaultValue={row.phone ?? ""} placeholder="10 dígitos, ej. 5512345678" className="input" />
            <p className="mt-1 text-xs text-zinc-500">Se usa para que te manden tareas por WhatsApp. Solo lo ve el equipo interno.</p>
          </div>
        </ProfileForm>
      </section>

      <section className="card space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">Apariencia</h2>
        <TextSizeField initial={textSize} />
      </section>

      {me.role === "ADMIN" && (
        <section className="card space-y-3">
          <h2 className="text-lg font-semibold tracking-tight">Cambio de perfil</h2>
          <LinkAccount linked={linked ? { name: linked.name, roleLabel: ROLE_LABEL[linked.role] } : null} />
        </section>
      )}

      {me.role !== "CLIENTE" && (
        <section id="cumple" className="card space-y-3">
          <h2 className="text-lg font-semibold tracking-tight">Mis mensajes de cumpleaños</h2>
          {bdayMsgs.length === 0 ? (
            <p className="meta">Aquí aparecerán los mensajes que tus compañeros te dejen el día de tu cumpleaños.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {bdayMsgs.map((m) => (
                <li key={m.id} className="rounded-xl bg-black/[0.03] p-3 dark:bg-white/5">
                  <p className="whitespace-pre-wrap">{m.body}</p>
                  <p className="mt-1 text-xs text-zinc-500">{m.fromUser.name} · {m.year}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {isTeam && (
      <section className="card space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">Mis clientes y proyectos</h2>
        {projects.length === 0 ? (
          <p className="meta">Todavía no tienes proyectos asignados. Pídele al Administrador o al Editor que te los asignen.</p>
        ) : (
          <ul className="divide-y divide-black/5 text-sm dark:divide-white/10">
            {projects.map((p) => (
              <li key={p.id} className="flex justify-between gap-3 py-2"><span className="font-medium">{p.client.companyName}</span><span className="text-zinc-500">{p.projectName}</span></li>
            ))}
          </ul>
        )}
      </section>
      )}
    </div>
  );
}
