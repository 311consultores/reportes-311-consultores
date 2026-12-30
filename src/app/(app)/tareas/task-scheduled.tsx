"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { Modal } from "@/components/modal";
import { dayKey, toMxInput } from "@/lib/tasks-shared";
import { cn } from "@/lib/utils";
import type { TaskCard } from "./task-types";

const DAYS = 30;
const WEEK = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

/** Suma días a una fecha AAAA-MM-DD (sin zonas horarias: solo calendario). */
const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const weekdayIdx = (iso: string) => (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7; // lunes = 0
const dayLabel = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("es-MX", { timeZone: "UTC", ...opts });
const timeOf = (publishAt: string) => toMxInput(new Date(publishAt)).slice(11, 16);
const dayOf = (t: TaskCard) => dayKey(t.publishAt as string);

/**
 * Vista «Programadas»: calendario de 30 días con las tareas que todavía no aparecen para las personas asignadas, ubicadas en el día
 * en que van a APARECER. Se avanza de 30 en 30 días, se arrastra una tarea a otro día para cambiar su aparición y, en el celular,
 * se muestra como una lista agrupada por día.
 */
export function ScheduledCalendar({ tasks, now, onOpen, onReschedule }: {
  tasks: TaskCard[]; now: Date; onOpen: (id: string) => void; onReschedule: (id: string, day: string) => void;
}) {
  const [offset, setOffset] = useState(0);
  const [dragId, setDragId] = useState<string>();
  const [over, setOver] = useState<string>();
  const [dayModal, setDayModal] = useState<string | null>(null);

  const today = dayKey(now);
  const start = addDays(today, offset * DAYS);
  const end = addDays(start, DAYS - 1);

  const byDay = useMemo(() => {
    const m = new Map<string, TaskCard[]>();
    for (const t of tasks) {
      if (!t.publishAt) continue;
      const k = dayOf(t);
      m.set(k, [...(m.get(k) ?? []), t]);
    }
    for (const list of m.values()) list.sort((a, b) => (a.publishAt as string).localeCompare(b.publishAt as string));
    return m;
  }, [tasks]);

  const days = Array.from({ length: DAYS }, (_, i) => addDays(start, i));
  const lead = weekdayIdx(start);
  const inWindow = tasks.filter((t) => t.publishAt && dayOf(t) >= start && dayOf(t) <= end).length;
  const later = tasks.filter((t) => t.publishAt && dayOf(t) > end).length;
  const earlier = tasks.filter((t) => t.publishAt && dayOf(t) < start).length;

  const pill = (t: TaskCard, draggable: boolean) => (
    <button
      key={t.id}
      type="button"
      draggable={draggable}
      onDragStart={(e) => { e.dataTransfer.setData("text/plain", t.id); e.dataTransfer.effectAllowed = "move"; setDragId(t.id); }}
      onDragEnd={() => { setDragId(undefined); setOver(undefined); }}
      onClick={() => onOpen(t.id)}
      title={`${t.title} · ${t.clientName} · aparece ${timeOf(t.publishAt as string)}`}
      className={cn("block w-full truncate rounded-md bg-[#5856D6] px-1.5 py-0.5 text-left text-[11px] font-medium text-white transition-opacity hover:opacity-80", draggable && "cursor-grab", dragId === t.id && "opacity-40")}
      style={t.areaColor ? { backgroundColor: t.areaColor } : undefined}
    >
      <span className="mr-1 font-bold">{timeOf(t.publishAt as string)}</span>{t.title}
    </button>
  );

  const modalTasks = dayModal ? byDay.get(dayModal) ?? [] : [];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold">
          <Clock size={14} className="mr-1 inline align-[-2px] text-[#5856D6]" />
          Aparecen del {dayLabel(start, { day: "numeric", month: "short" })} al {dayLabel(end, { day: "numeric", month: "short", year: "numeric" })}
          <span className="ml-2 font-normal text-zinc-500">· {inWindow} {inWindow === 1 ? "tarea" : "tareas"}</span>
        </p>
        <span className="inline-flex items-center gap-1.5">
          <button type="button" className="btn-outline px-3 py-1.5 text-xs" disabled={offset === 0} onClick={() => setOffset((o) => Math.max(0, o - 1))} aria-label="30 días anteriores"><ChevronLeft size={15} /> Anteriores</button>
          {offset !== 0 && <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => setOffset(0)}>Hoy</button>}
          <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => setOffset((o) => o + 1)} aria-label="30 días siguientes">Siguientes <ChevronRight size={15} /></button>
        </span>
      </div>

      {tasks.length === 0 && <p className="card meta">No hay tareas programadas. Cuando programes la aparición de una tarea (o importes un lote programado) la verás aquí, en el día en que aparecerá para la persona asignada.</p>}
      {tasks.length > 0 && later > 0 && <p className="text-xs text-zinc-500">Hay {later} {later === 1 ? "tarea programada" : "tareas programadas"} en fechas posteriores: usa «Siguientes».</p>}
      {tasks.length > 0 && earlier > 0 && <p className="text-xs text-zinc-500">Hay {earlier} {earlier === 1 ? "tarea programada" : "tareas programadas"} en los 30 días anteriores: usa «Anteriores».</p>}

      {/* Cuadrícula (pantallas medianas y grandes) */}
      <div className="hidden md:block">
        <div className="grid grid-cols-7 gap-[5px] text-center text-xs font-semibold text-zinc-500">{WEEK.map((w) => <div key={w} className="py-1">{w}</div>)}</div>
        <div className="grid grid-cols-7 gap-[5px]">
          {Array.from({ length: lead }, (_, i) => <div key={`b${i}`} />)}
          {days.map((d) => {
            const list = byDay.get(d) ?? [];
            const isToday = d === today;
            return (
              <div
                key={d}
                onDragOver={(e) => { if (dragId) { e.preventDefault(); setOver(d); } }}
                onDragLeave={() => setOver((o) => (o === d ? undefined : o))}
                onDrop={(e) => { e.preventDefault(); setOver(undefined); const id = e.dataTransfer.getData("text/plain") || dragId; setDragId(undefined); if (id) onReschedule(id, d); }}
                className={cn("min-h-[7.5rem] space-y-1 rounded-xl bg-black/[0.03] p-1.5 transition-colors dark:bg-white/[0.04]", isToday && "ring-2 ring-[#007AFF]/50", over === d && "bg-[#5856D6]/15 ring-2 ring-[#5856D6]/50")}
              >
                <p className={cn("text-xs font-semibold", isToday ? "text-[#0066CC] dark:text-[#4DA3FF]" : "text-zinc-500")}>
                  {Number(d.slice(8))}{(d === start || d.endsWith("-01")) && <span className="ml-1 font-normal capitalize">{dayLabel(d, { month: "short" })}</span>}{isToday && <span className="ml-1 font-normal">· hoy</span>}
                </p>
                {list.slice(0, 3).map((t) => pill(t, true))}
                {list.length > 3 && (
                  <button type="button" onClick={() => setDayModal(d)} className="w-full rounded-md bg-black/5 px-1.5 py-0.5 text-left text-[11px] font-semibold text-zinc-600 hover:bg-black/10 dark:bg-white/10 dark:text-zinc-300">+{list.length - 3} más</button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Lista agrupada por día (celular) */}
      <div className="space-y-3 md:hidden">
        {days.filter((d) => (byDay.get(d) ?? []).length > 0).map((d) => (
          <section key={d} className="space-y-1.5">
            <h3 className={cn("text-xs font-bold uppercase tracking-wide", d === today ? "text-[#0066CC] dark:text-[#4DA3FF]" : "text-zinc-500")}>{dayLabel(d, { weekday: "short", day: "numeric", month: "short" })}{d === today ? " · hoy" : ""}</h3>
            {(byDay.get(d) ?? []).map((t) => (
              <button key={t.id} type="button" onClick={() => onOpen(t.id)} className="card flex w-full items-center gap-3 p-3 text-left">
                <span className="w-11 shrink-0 font-mono text-xs text-zinc-500">{timeOf(t.publishAt as string)}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{t.title}</span><span className="block truncate text-xs text-zinc-500">{t.clientName} · {t.projectName}</span></span>
                <span className="flex -space-x-2">{t.assignees.slice(0, 3).map((a) => <Avatar key={a.id} name={a.name} userId={a.id} photoKey={a.photoUrl} size={24} />)}</span>
              </button>
            ))}
          </section>
        ))}
        {inWindow === 0 && tasks.length > 0 && <p className="card meta">No hay tareas que aparezcan en estos 30 días.</p>}
      </div>

      <Modal open={!!dayModal} onClose={() => setDayModal(null)} title={dayModal ? dayLabel(dayModal, { weekday: "long", day: "numeric", month: "long" }) : ""} subtitle={`${modalTasks.length} tareas aparecen este día`}>
        <ul className="space-y-2">
          {modalTasks.map((t) => (
            <li key={t.id}>
              <button type="button" onClick={() => { setDayModal(null); onOpen(t.id); }} className="card flex w-full items-center gap-3 p-3 text-left">
                <span className="w-11 shrink-0 font-mono text-xs text-zinc-500">{timeOf(t.publishAt as string)}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{t.title}</span><span className="block truncate text-xs text-zinc-500">{t.clientName} · {t.projectName}</span></span>
                <span className="flex -space-x-2">{t.assignees.slice(0, 3).map((a) => <Avatar key={a.id} name={a.name} userId={a.id} photoKey={a.photoUrl} size={24} />)}</span>
              </button>
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  );
}
