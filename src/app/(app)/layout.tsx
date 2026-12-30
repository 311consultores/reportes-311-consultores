import { cookies } from "next/headers";
import Link from "next/link";
import { LogOut, Repeat } from "lucide-react";
import { reviewScope } from "@/lib/reviews";
import { switchAccount } from "@/app/actions/account-link";
import { getLinkedAccount } from "@/lib/account-link";
import { prisma } from "@/lib/prisma";
import { requireUser, canWorkReports } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/roles";
import { logout } from "@/app/actions/auth";
import { getLogo311Key } from "@/lib/branding";
import { formatDecimal, OVERDUE_COOKIE, todayMx } from "@/lib/finance";
import { overdueSummary } from "@/lib/invoices";
import { AppShell, type NavGroup, type NavItem } from "@/components/app-shell";
import { Avatar } from "@/components/avatar";
import { PwaRegister } from "@/components/pwa-register";
import { NotificationBell } from "@/components/notification-bell";
import { TableSorter } from "@/components/table-sorter";
import { CHANGELOG } from "@/lib/changelog";
import { BirthdayBanner } from "@/components/birthday-banner";
import { OverdueBanner } from "@/components/overdue-banner";
import { LoanPrompt } from "@/components/loan-prompt";
import { ThemeToggle } from "@/components/theme-toggle";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";
  const isOps = isAdmin || user.role === "EDITOR"; // personal de operación
  const isTeam = user.role === "TEAM_311";
  const isProject = user.role === "PROJECT_311";
  const isClient = user.role === "CLIENTE"; // gestiona tareas; sin reportes ni administración
  const reviewsTasks = isOps || isProject;

  const [pendingDeletions, pendingEdits, pendingRegistrations, hasLogo, overdue, tasksToReview, unreadNotifications, reviewBadge, pendingReimb] = await Promise.all([
    isAdmin ? prisma.deletionRequest.count({ where: { status: "PENDIENTE" } }) : Promise.resolve(0), // las de edición se suman en el globo del Log
    isOps ? prisma.editRequest.count({ where: { status: "PENDIENTE" } }) : Promise.resolve(0),
    isOps ? prisma.clientRegistration.count({ where: { status: "PENDIENTE" } }) : Promise.resolve(0),
    getLogo311Key().then((k) => !!k).catch(() => false),
    isOps ? overdueSummary() : Promise.resolve({ count: 0, total: null }),
    reviewsTasks ? prisma.task.count({ where: { status: "PARA_REVISAR" } }) : Promise.resolve(0), // tareas esperando revisión
    user.role !== "CLIENTE" ? prisma.notification.count({ where: { userId: user.id, readAt: null } }) : Promise.resolve(0),
    // Revisiones: al cliente le cuenta las que esperan su respuesta; al equipo, las que tienen ajustes por hacer
    isProject || user.role === "CLIENTE" ? Promise.resolve(0) : prisma.review.count({ where: { ...reviewScope(user), status: "EN_AJUSTES" } }),
    isAdmin ? prisma.reimbursement.count({ where: { status: "SOLICITADO" } }) : Promise.resolve(0), // reembolsos por revisar
  ]);
  const linked = await getLinkedAccount(user.id, user.role); // cuenta con la que se puede cambiar de perfil (solo si hay vínculo con un ADMINISTRADOR)
  const today = todayMx();
  let hasNews = false;
  if (user.role === "ADMIN" || user.role === "EDITOR") {
    const seen = (await prisma.user.findUnique({ where: { id: user.id }, select: { changelogSeenAt: true } }))?.changelogSeenAt;
    const latest = new Date(CHANGELOG[0].date + "T00:00:00").getTime();
    hasNews = !seen || seen.getTime() < latest;
  }
  const bannerDismissed = (await cookies()).get(OVERDUE_COOKIE)?.value === today;

  // Menú por rol: Operación, Administración y (abajo) Configuración
  const groups: NavGroup[] = [
    { id: "inicio", title: "", items: [{ href: "/", label: "Inicio", icon: "inicio" as const }] },
    {
      id: "operacion",
      title: "Operación",
      items: [
        ...(user.role !== "CLIENTE" ? [{ href: "/tareas", label: "Tareas", icon: "tareas" as const, badge: tasksToReview }] : []),
        ...(!isProject ? [{ href: "/reportes", label: "Reportes", icon: "reportes" as const, badge: pendingEdits }] : []),
        ...([{ href: "/revisiones", label: "Revisiones", icon: "revisiones" as const, badge: reviewBadge }]),
        ...(user.role !== "CLIENTE" ? [{ href: "/notas", label: "Notas", icon: "notas" as const }, { href: "/retas", label: "Las Retas", icon: "retas" as const, more: true }] : []),
        ...(isOps || isProject ? [{ href: "/clientes", label: "Clientes y proyectos", icon: "clientes" as const }] : []),
        ...(isTeam ? [{ href: "/reembolsos", label: "Reembolsos", icon: "reembolsos" as const }] : []),
        ...(isOps ? [{ href: "/registros", label: "Registro de clientes", icon: "registros" as const, badge: pendingRegistrations, more: true }] : []),
      ],
    },
    ...(!isTeam && !isProject
      ? [
          {
            id: "administracion",
            title: "Administración",
            items: [
              { href: "/facturas", label: "Facturas", icon: "facturas" as const, badge: overdue.count },
              ...(isOps ? [{ href: "/documentos", label: "Documentos", icon: "documentos" as const, more: true }] : []),
              ...(isAdmin ? [{ href: "/reembolsos", label: "Reembolsos", icon: "reembolsos" as const, badge: pendingReimb }, { href: "/finanzas", label: "Finanzas", icon: "finanzas" as const }, { href: "/desempeno", label: "Desempeño", icon: "desempeno" as const, more: true }] : []),
            ],
          },
        ]
      : []),
  ];
  const bottomGroups: NavGroup[] = isAdmin
    ? [
        {
          id: "configuracion",
          title: "Configuración",
          items: [
            { href: "/configuracion", label: "General", icon: "general" },
            { href: "/eliminaciones", label: "Log", icon: "log", badge: pendingDeletions + pendingEdits },
            { href: "/usuarios", label: "Usuarios", icon: "usuarios" },
            { href: "/aplicacion", label: "App y avisos", icon: "app" },
            { href: "/almacenamiento", label: "Almacenamiento", icon: "almacenamiento" },
            { href: "/novedades", label: "Novedades", icon: "novedades" as const, dot: hasNews },
          ],
        },
      ]
    : user.role === "EDITOR"
      ? [{ id: "configuracion", title: "Configuración", items: [{ href: "/usuarios", label: "Usuarios", icon: "usuarios" }, { href: "/aplicacion", label: "App y avisos", icon: "app" }, { href: "/novedades", label: "Novedades", icon: "novedades" as const, dot: hasNews }] }]
      : isTeam || isProject
        ? [{ id: "configuracion", title: "Configuración", items: [{ href: "/aplicacion", label: "App y avisos", icon: "app" }] }]
        : [];

  // Barra inferior en celular (la quinta opción siempre es «Más», que abre el menú completo)
  const mobileTabs: NavItem[] = [
    { href: "/", label: "Inicio", icon: "inicio" },
    ...(isClient ? [{ href: "/reportes", label: "Reportes", icon: "reportes" as const }, { href: "/revisiones", label: "Revisiones", icon: "revisiones" as const, badge: 0 }, { href: "/facturas", label: "Facturas", icon: "facturas" as const, badge: overdue.count }] : []),
    ...(isProject ? [{ href: "/tareas", label: "Tareas", icon: "tareas" as const, badge: tasksToReview }, { href: "/revisiones", label: "Revisiones", icon: "revisiones" as const, badge: reviewBadge }, { href: "/notas", label: "Notas", icon: "notas" as const }] : []),
    ...(!isClient && !isProject ? [{ href: "/reportes", label: "Reportes", icon: "reportes" as const, badge: pendingEdits }, { href: "/tareas", label: "Tareas", icon: "tareas" as const, badge: tasksToReview }, { href: "/revisiones", label: "Revisiones", icon: "revisiones" as const, badge: reviewBadge }] : []),
  ];
  // Atajos de acción del buscador (⌘K)
  const actions = [
    ...(canWorkReports(user.role) ? [{ label: "Nuevo reporte", href: "/reportes/nuevo" }] : []),
    ...(user.role !== "CLIENTE" && user.role !== "TEAM_311" ? [{ label: "Nueva tarea", href: "/tareas" }] : []),
    ...(isOps || isProject ? [{ label: "Nueva revisión", href: "/revisiones" }] : []),
  ];

  const brand = (
    <>
      {hasLogo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/api/branding/logo" alt="311 Consultores" className="mb-1 max-h-12 max-w-[170px] object-contain" />
      ) : (
        <p className="text-lg font-semibold tracking-tight">311 CONSULTORES</p>
      )}
      <p className="meta">Portal de Operaciones</p>
    </>
  );

  const identity = (
    <>
      <p className="truncate text-sm font-medium">{user.name}</p>
      <p className="meta pb-2">{ROLE_LABEL[user.role]}</p>
    </>
  );
  const footer = (
    <div>
      {user.role !== "CLIENTE" ? (
        <Link href="/perfil" className="mx-1 mb-1 flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-all duration-200 ease-out hover:bg-black/5 dark:hover:bg-white/10" title="Mi perfil">
          <Avatar name={user.name} userId={user.id} photoKey={user.photoUrl} size={34} />
          <span className="min-w-0">{identity}</span>
        </Link>
      ) : (
        <div className="px-3">{identity}</div>
      )}
      {linked && (
        <form action={switchAccount} className="px-1 pb-1">
          <button className="flex w-full items-center gap-2.5 rounded-xl bg-[#007AFF]/10 px-3 py-2.5 text-left text-sm font-medium text-[#0066CC] dark:text-[#4DA3FF] transition-all duration-200 ease-out hover:bg-[#007AFF]/15 active:scale-[0.98]">
            <Repeat size={18} className="shrink-0" />
            <span className="min-w-0 truncate">Cambiar a {linked.name} · {ROLE_LABEL[linked.role]}</span>
          </button>
        </form>
      )}
      <div className="flex items-center gap-1">
        <form action={logout} className="flex-1">
          <button className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-600 transition-all duration-200 ease-out hover:bg-black/5 active:scale-[0.98] dark:text-zinc-300 dark:hover:bg-white/10">
            <LogOut size={18} /> Cerrar sesión
          </button>
        </form>
        {user.role !== "CLIENTE" && <NotificationBell initialUnread={unreadNotifications} />}
        {user.role !== "CLIENTE" && <ThemeToggle />}
      </div>
    </div>
  );

  return (
    <AppShell brand={brand} groups={groups} bottomGroups={bottomGroups} footer={footer} mobileTabs={mobileTabs} actions={actions} role={user.role}>
      {user.role !== "CLIENTE" && <BirthdayBanner meId={user.id} />}
      {isAdmin && <LoanPrompt />}
      {overdue.count > 0 && (
        <OverdueBanner count={overdue.count} total={formatDecimal(overdue.total ?? 0)} today={today} dismissed={bannerDismissed} />
      )}
      {children}
      <TableSorter />
      {user.role !== "CLIENTE" && <PwaRegister />}
    </AppShell>
  );
}
