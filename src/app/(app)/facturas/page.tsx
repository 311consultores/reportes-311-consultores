import Link from "next/link";
import { EmptyRow } from "@/components/empty-state";
import { ArrowDown, ArrowUp, ArrowUpDown, Download, Landmark, Plus } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { dateOnly, displayStatus, fmtDate, formatCents, formatDecimal, decimalToCents, KIND_LABEL, accountLabel, todayMx } from "@/lib/finance";
import { filtersToWhere, invoiceOrderBy, invoiceScope, parseFilters, statusWhere, type InvoiceFilters } from "@/lib/invoices";
import { HelpTip } from "@/components/help-tip";
import { DateTimeCell } from "@/components/date-time-cell";
import { InvoiceForm } from "./invoice-form";
import { StatusSelect } from "./status-select";
import { StatusPill } from "./status-pill";

const MAX_ROWS = 500;

/** Título de columna que ordena la lista (en todo el listado, no solo en lo que se ve). Otro clic invierte el orden. */
function SortTh({ id, label, f, className }: { id: Exclude<InvoiceFilters["orden"], "">; label: string; f: InvoiceFilters; className?: string }) {
  const active = f.orden === id;
  const nextDir = active && f.dir === "asc" ? "desc" : "asc";
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v && k !== "orden" && k !== "dir" && !(k === "fecha" && !f.mes)) qs.set(k, v);
  qs.set("orden", id);
  qs.set("dir", nextDir);
  const Icon = !active ? ArrowUpDown : f.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th className={`th ${className ?? ""}`} aria-sort={active ? (f.dir === "asc" ? "ascending" : "descending") : "none"}>
      <Link href={`/facturas?${qs}`} className="inline-flex items-center gap-1 hover:text-foreground" title={`Ordenar por ${label.toLowerCase()}`}>
        {label} <Icon size={12} className={active ? "text-[#0066CC] dark:text-[#4DA3FF]" : "opacity-40"} />
      </Link>
    </th>
  );
}

const Kpi = ({ label, value, hint, tone, help }: { label: string; value: string; hint: string; tone?: "red" | "green" | "blue"; help: string }) => (
  <div className="card space-y-1">
    <p className="meta">{label}<HelpTip text={help} label={`¿Qué mide «${label}»?`} /></p>
    <p className={`text-2xl font-semibold tracking-tight ${tone === "red" ? "text-[#D70015] dark:text-[#FF453A]" : tone === "green" ? "text-[#248A3D] dark:text-[#30D158]" : ""}`}>{value}</p>
    <p className="text-xs text-zinc-500">{hint}</p>
  </div>
);

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser(["ADMIN", "EDITOR", "CLIENTE"]); // el TEAM 311 no ve facturas
  const isClient = user.role === "CLIENTE";
  const sp = await searchParams;
  const f = parseFilters(sp);
  const today = todayMx();
  const t = dateOnly(today);

  const base: Prisma.InvoiceWhereInput = { AND: [invoiceScope(user), filtersToWhere(f)] };
  const where: Prisma.InvoiceWhereInput = { AND: [base, statusWhere(f.estado, today)] };

  const [rows, total, clients, facturado, cobrado, openRows] = await Promise.all([
    prisma.invoice.findMany({
      where,
      include: { client: { select: { companyName: true } }, files: { where: { removedAt: null }, orderBy: { createdAt: "asc" } }, payments: { where: { voidedAt: null }, select: { amount: true } } },
      orderBy: invoiceOrderBy(f),
      take: MAX_ROWS,
    }),
    prisma.invoice.count({ where }),
    isClient ? Promise.resolve([]) : prisma.client.findMany({ select: { id: true, companyName: true, rfc: true }, orderBy: { companyName: "asc" } }),
    isClient ? null : prisma.invoice.aggregate({ where: { AND: [base, { status: { not: "CANCELADA" } }] }, _sum: { total: true } }), // las canceladas no se suman
    isClient ? null : prisma.invoice.aggregate({ where: { AND: [base, { status: "PAGADA" }] }, _sum: { total: true } }),
    // Enviadas (con o sin abonos): de aquí salen el saldo pendiente, el vencido y lo abonado
    isClient ? [] : prisma.invoice.findMany({ where: { AND: [base, { status: "ENVIADA" }] }, select: { total: true, dueDate: true, payments: { where: { voidedAt: null }, select: { amount: true } } } }),
  ]);
  let pendCents = 0, vencCents = 0, abonosCents = 0;
  for (const o of openRows) {
    const ab = o.payments.reduce((a, p) => a + decimalToCents(p.amount), 0);
    const saldo = decimalToCents(o.total) - ab;
    abonosCents += ab;
    if (o.dueDate.getTime() >= t.getTime()) pendCents += saldo; else vencCents += saldo;
  }

  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v && !(k === "fecha" && !f.mes)) qs.set(k, v);
  const exportHref = `/api/facturas/export${qs.toString() ? `?${qs}` : ""}`;
  const filtered = !!(f.estado || f.tipo || f.cliente || f.mes || f.q);
  const isAdmin = user.role === "ADMIN";
  const sum = (a: typeof facturado) => formatDecimal(a?._sum.total ?? 0);
  const cobradoCents = decimalToCents(cobrado?._sum.total ?? 0) + abonosCents;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="page-title">Facturas y recibos</h1>
        {!isClient && (
          <Link href="/facturas/datos-bancarios" className="btn-outline"><Landmark size={16} /> Datos bancarios</Link>
        )}
      </div>

      {!isClient && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi label="Facturado" value={sum(facturado)} hint="Todo lo registrado, sin canceladas" help="Suma del total de todas las facturas y recibos registrados (pagados o enviados), con los filtros de la pantalla. No incluye los cancelados." />
          <Kpi label="Cobrado" value={formatCents(cobradoCents)} hint="Documentos pagados y abonos" tone="green" help="Lo que ya entró: el total de los documentos Pagados más los abonos registrados en documentos que aún están Enviados." />
          <Kpi label="Pendiente por cobrar" value={formatCents(pendCents)} hint="Saldo de las enviadas dentro de su plazo" tone="blue" help="Lo que falta cobrar de los documentos Enviados cuya fecha límite es hoy o después (total menos abonos)." />
          <Kpi label="Vencido" value={formatCents(vencCents)} hint="Saldo de las enviadas con fecha límite pasada" tone="red" help="Lo que falta cobrar de los documentos Enviados cuya fecha límite ya pasó (total menos abonos)." />
        </div>
      )}

      {!isClient && (
        <details className="card group space-y-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
            <span className="btn"><Plus size={16} /> Registrar factura o recibo</span>
            <span className="meta hidden group-open:inline">Clic de nuevo para plegar</span>
          </summary>
          <div className="space-y-4 pt-4">
            <h2 className="text-lg font-semibold tracking-tight">Registrar factura o recibo enviado</h2>
            <InvoiceForm clients={clients} />
          </div>
        </details>
      )}

      <form method="get" className="card grid items-end gap-3 md:grid-cols-7">
        <div className="md:col-span-2">
          <label className="label" htmlFor="q">Buscar</label>
          <input id="q" name="q" defaultValue={f.q} className="input" placeholder="Descripción, número o cliente" />
        </div>
        <div>
          <label className="label" htmlFor="estado">Estatus</label>
          <select id="estado" name="estado" defaultValue={f.estado} className="input">
            <option value="">Todos</option>
            <option value="ENVIADA">Enviada</option>
            <option value="VENCIDA">Vencida</option>
            <option value="PAGADA">Pagada</option>
            <option value="CANCELADA">Cancelada</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="tipo">Tipo</label>
          <select id="tipo" name="tipo" defaultValue={f.tipo} className="input">
            <option value="">Todos</option>
            <option value="FACTURA">Facturas</option>
            <option value="RECIBO">Recibos simples</option>
          </select>
        </div>
        {!isClient && (
          <div>
            <label className="label" htmlFor="cliente">Cliente</label>
            <select id="cliente" name="cliente" defaultValue={f.cliente} className="input">
              <option value="">Todos</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.companyName}</option>)}
            </select>
          </div>
        )}
        <div>
          <label className="label" htmlFor="fecha">Filtrar por fecha de…</label>
          <select id="fecha" name="fecha" defaultValue={f.fecha} className="input">
            <option value="creacion">Creación</option>
            <option value="envio">Envío</option>
            <option value="cobro">Cobro</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="mes">Mes</label>
          <input id="mes" name="mes" type="month" defaultValue={f.mes} className="input" />
        </div>
        <div className="flex gap-2 md:col-span-7">
          <button className="btn-outline" type="submit">Filtrar</button>
          {filtered && <Link href="/facturas" className="btn-outline">Limpiar</Link>}
          {!isClient && <a href={exportHref} className="btn-outline ml-auto"><Download size={16} /> Exportar a Excel</a>}
        </div>
      </form>

      <div className="card overflow-x-auto p-0">
        <table className="w-full" data-nosort>
          <thead className="border-b border-black/5 dark:border-white/10">
            <tr>
              {!isClient && <SortTh id="envio" label="Envío" f={f} />}
              <SortTh id="documento" label="Documento" f={f} />
              {!isClient && <SortTh id="cliente" label="Cliente" f={f} />}
              <SortTh id="descripcion" label="Descripción" f={f} />
              <SortTh id="total" label="Total" f={f} className="text-right" />
              <th className="th text-right">Saldo</th>
              <SortTh id="limite" label="Fecha límite" f={f} />
              <SortTh id="estatus" label="Estatus" f={f} />
              <th className="th">Archivos</th>
              {!isClient && <SortTh id="cobro" label="Cobro" f={f} />}
              {!isClient && <th className="th" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5 dark:divide-white/10">
            {rows.map((r) => {
              const st = displayStatus(r, today);
              const abonado = r.payments.reduce((a, p) => a + decimalToCents(p.amount), 0);
              const saldo = r.status === "CANCELADA" ? 0 : r.status === "PAGADA" ? 0 : decimalToCents(r.total) - abonado;
              return (
                <tr key={r.id} className="transition-colors duration-200 hover:bg-black/[0.02] dark:hover:bg-white/[0.04]">
                  {!isClient && <td className="td text-sm"><DateTimeCell date={r.sentAt} /></td>}
                  <td className="td text-sm">
                    <span className="font-medium">{KIND_LABEL[r.kind]}</span>
                    {r.number && <span className="block text-xs text-zinc-500">{r.number}</span>}
                    {r.isSoftware && !isClient && <span className="block text-xs text-[#0066CC] dark:text-[#4DA3FF]">Software</span>}
                  </td>
                  {!isClient && <td className="td text-sm">{r.client.companyName}</td>}
                  <td className="td max-w-xs text-sm">{r.description}</td>
                  <td className="td whitespace-nowrap text-right text-sm font-medium">{formatDecimal(r.total)}</td>
                  <td className="td whitespace-nowrap text-right text-sm font-medium">
                    {r.status === "CANCELADA" ? "—" : formatCents(saldo)}
                    {abonado > 0 && r.status !== "CANCELADA" && <span className="block text-xs font-normal text-zinc-500">Abonado {formatCents(abonado)}</span>}
                  </td>
                  <td className="td whitespace-nowrap text-sm">{fmtDate(r.dueDate)}</td>
                  <td className="td">
                    {!isClient ? (
                      <StatusSelect id={r.id} kind={r.kind} status={st} today={today} isAdmin={isAdmin} label={`${KIND_LABEL[r.kind]} de ${r.client.companyName}`} balance={decimalToCents(r.total) - abonado} />
                    ) : (
                      <StatusPill status={st} />
                    )}
                  </td>
                  <td className="td whitespace-nowrap text-sm">
                    {r.files.length === 0 ? <span className="text-zinc-400">—</span> : (
                      <span className="flex flex-wrap gap-1.5">
                        {r.files.map((f) => (
                          <a key={f.id} href={`/api/facturas/${r.id}/archivos/${f.id}`} className="inline-flex items-center gap-1 rounded-full bg-[#007AFF]/10 px-2.5 py-0.5 text-xs font-medium text-[#0062CC] hover:bg-[#007AFF]/20 dark:text-[#4DA3FF]" title={f.name}>
                            <Download size={12} /> {f.slot === "PDF" ? "PDF" : f.slot === "XML" ? "XML" : "Comprobante"}
                          </a>
                        ))}
                      </span>
                    )}
                  </td>
                  {!isClient && (
                    <td className="td whitespace-nowrap text-xs text-zinc-500">
                      {r.collectedOn ? <>{fmtDate(r.collectedOn)}<span className="block">{accountLabel(r.account)}</span></> : "—"}
                    </td>
                  )}
                  {!isClient && <td className="td"><Link href={`/facturas/${r.id}`} className="link text-sm">Ver</Link></td>}
                </tr>
              );
            })}
            {rows.length === 0 && (
              <EmptyRow colSpan={isClient ? 7 : 11} title={filtered ? "No hay resultados con estos filtros" : "Aún no hay facturas ni recibos"} hint={filtered ? "Quita algún filtro o pulsa «Limpiar»." : isClient ? undefined : "Despliega «Registrar factura o recibo» (arriba) para capturar la primera."} />
            )}
          </tbody>
        </table>
      </div>
      {total > MAX_ROWS && <p className="meta">Se muestran los {MAX_ROWS} más recientes de {total}. Usa los filtros para acotar.</p>}
    </div>
  );
}
