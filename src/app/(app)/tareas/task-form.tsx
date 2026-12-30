"use client";

import { useState, useTransition } from "react";
import { Link2, Plus, X } from "lucide-react";
import type { TaskStatus } from "@prisma/client";
import { createTask, updateTask } from "@/app/actions/tasks";
import { ConsultantPicker, type TeamOption } from "@/components/consultant-picker";
import { RichTextEditor } from "@/components/rich-text";
import { ComboSelect } from "@/components/combo-select";
import { defaultDue, toMxInput } from "@/lib/tasks-shared";
import { isPublishedIso } from "@/lib/task-schedule";
import type { AreaOption, ChainFrom, TaskCard, TaskPrefill } from "./task-types";
import { Notice } from "@/components/toaster";

export type ClientOption = { id: string; name: string; projects: { id: string; name: string }[] };

/** Formulario para crear o editar una tarea (Admin y Editor). */
export function TaskForm({ clients, team, areas, task, prefill, chainFrom, initialStatus, onDone, onCancel }: {
  clients: ClientOption[]; team: TeamOption[]; areas: AreaOption[]; task?: TaskCard; prefill?: TaskPrefill; chainFrom?: ChainFrom; initialStatus?: TaskStatus; onDone: (taskId: string, chain?: ChainFrom) => void; onCancel: () => void;
}) {
  // Borrador: solo el nombre es obligatorio (se completa después). «initialStatus» viene del «+» de cada columna.
  const draft = task ? task.status === "BORRADOR" : initialStatus === "BORRADOR";
  const newStatus: TaskStatus = initialStatus ?? "PENDIENTE";
  const [clientId, setClientId] = useState(task?.clientId ?? chainFrom?.clientId ?? prefill?.clientId ?? "");
  const [projectId, setProjectId] = useState(task?.projectId ?? chainFrom?.projectId ?? prefill?.projectId ?? "");
  // Tarea encadenada: no lleva fecha fija, sino un plazo en días y horas que cuenta desde que se apruebe la anterior
  const showWait = !!chainFrom || !!task?.waiting;
  const [waitDays, setWaitDays] = useState(String(task?.waiting ? task.waitDays ?? 0 : 2));
  const [waitHours, setWaitHours] = useState(String(task?.waiting ? task.waitHours ?? 0 : 0));
  const [dueAt, setDueAt] = useState(() => toMxInput(task ? new Date(task.dueAt) : defaultDue()));
  const [resources, setResources] = useState<{ key: number; title: string; url: string }[]>(() =>
    task?.resources.length ? task.resources.map((r, i) => ({ key: i, title: r.title, url: r.url })) : [],
  );
  const [nextKey, setNextKey] = useState(100);
  const [assigneeIds, setAssigneeIds] = useState<string[]>(task?.assignees.map((a) => a.id) ?? []);
  const [subs, setSubs] = useState<{ key: number; id: string; title: string; who: string; due: string }[]>(() =>
    task
      ? task.subtasks.map((s, i) => ({ key: 1000 + i, id: s.id, title: s.title, who: s.assigneeId ?? "", due: s.dueAt ? toMxInput(new Date(s.dueAt)) : "" }))
      : (prefill?.subtasks ?? []).map((t, i) => ({ key: 2000 + i, id: "", title: t, who: "", due: "" })), // los elementos de una lista de Notas pasan a ser subtareas
  );
  const [areaId, setAreaId] = useState(task?.areaId ?? "");
  const [publishAt, setPublishAt] = useState(task?.publishAt ? toMxInput(new Date(task.publishAt)) : "");
  // La fecha de aparición solo se puede definir al crear o mientras la tarea programada aún no aparece
  const canSchedule = !task || !isPublishedIso(task.publishAt);
  const [error, setError] = useState<string>();
  const [busy, start] = useTransition();
  const projects = clients.find((c) => c.id === clientId)?.projects ?? [];

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    const chainNext = submitter?.dataset.chain === "1"; // «Asignar y encadenar otra tarea»
    // Estado con el que se guarda: al crear, el de la columna; al editar un borrador, el botón elegido («Guardar borrador» o «Enviar al equipo»)
    if (!task) fd.set("status", newStatus);
    else if (draft) fd.set("status", submitter?.dataset.status ?? "BORRADOR");
    const titleNow = String(fd.get("title") ?? "");
    setError(undefined);
    start(async () => {
      const r = task ? await updateTask(task.id, fd) : await createTask(fd);
      if (r.error || !r.taskId) setError(r.error ?? "No se pudo guardar");
      else onDone(r.taskId, chainNext ? { id: r.taskId, title: titleNow, clientId, projectId } : undefined);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {chainFrom && (
        <>
          <input type="hidden" name="prevTaskId" value={chainFrom.id} />
          <p className="rounded-xl bg-[#FF9500]/10 px-3 py-2 text-sm text-[#8A4B00] dark:text-[#FFB340]">🔗 Esta tarea quedará <strong>en espera</strong> hasta que se apruebe «{chainFrom.title}». Entonces se activa y se avisa a quien la recibe.</p>
        </>
      )}
      {draft && (
        <p className="rounded-xl bg-[#AF52DE]/10 px-3 py-2 text-sm text-[#8944AB] dark:text-[#DA8FFF]">✏️ Es un <strong>borrador</strong>: el equipo no lo ve. Necesita nombre, cliente, proyecto y fecha de entrega; el área y las personas puedes dejarlas para después. Cuando esté completo, mándalo al equipo.</p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="t-client">Cliente</label>
          <ComboSelect name="clientId" ariaLabel="Cliente" options={clients.map((c) => ({ id: c.id, label: c.name }))} value={clientId} onChange={(v) => { setClientId(v); setProjectId(""); }} placeholder="Escribe para buscar un cliente…" required />
        </div>
        <div>
          <label className="label" htmlFor="t-project">Proyecto</label>
          <select id="t-project" name="projectId" className="input" value={projectId} onChange={(e) => setProjectId(e.target.value)} required disabled={!clientId}>
            <option value="">{clientId ? "Elige un proyecto…" : "Primero elige el cliente"}</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label className="label" htmlFor="t-area">Área</label>
        <select id="t-area" name="areaId" className="input" value={areaId} onChange={(e) => setAreaId(e.target.value)} required={!draft}>
          <option value="">Elige el área…</option>
          {areas.filter((a) => a.active || a.id === task?.areaId).map((a) => <option key={a.id} value={a.id}>{a.name}{a.active ? "" : " (desactivada)"}</option>)}
        </select>
      </div>

      <div>
        <label className="label">Asignar a</label>
        <ConsultantPicker options={team} initial={task?.assignees.map((a) => a.id) ?? []} onChange={setAssigneeIds} hint="Puedes asignar a cualquier persona del equipo interno: ADMINISTRADOR, EDITOR, PROJECT 311 o TEAM 311." emptyText="Aún no hay personas disponibles" searchText="Escribe para buscar y agregar personas…" />
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_16rem]">
        <div>
          <label className="label" htmlFor="t-title">Tarea</label>
          <input id="t-title" name="title" className="input" maxLength={191} defaultValue={task?.title ?? prefill?.title ?? ""} placeholder="Nombre de la tarea" required />
        </div>
        <div>
          {showWait ? (
            <>
              <label className="label" htmlFor="t-wait-d">Plazo para entregar (desde la aprobación)</label>
              <div className="flex items-center gap-2">
                <input id="t-wait-d" name="waitDays" type="number" min={0} max={365} className="input !w-20" value={waitDays} onChange={(e) => setWaitDays(e.target.value)} aria-label="Días" /> <span className="text-sm">días</span>
                <input name="waitHours" type="number" min={0} max={23} className="input !w-20" value={waitHours} onChange={(e) => setWaitHours(e.target.value)} aria-label="Horas" /> <span className="text-sm">horas</span>
              </div>
              <p className="mt-1 text-xs text-zinc-500">El plazo empieza a contar en el instante en que se apruebe la tarea anterior.</p>
            </>
          ) : (
            <>
              <label className="label" htmlFor="t-due">Fecha y hora de entrega</label>
              <input id="t-due" name="dueAt" type="datetime-local" className="input" value={dueAt} onChange={(e) => setDueAt(e.target.value)} required />
              {!task && <p className="mt-1 text-xs text-zinc-500">Por defecto, 48 horas después de crearla.</p>}
            </>
          )}
        </div>
        {canSchedule && !showWait && !draft && (
          <div className="md:col-span-2">
            <label className="label" htmlFor="t-publish">Programar aparición (opcional)</label>
            <input id="t-publish" name="publishAt" type="datetime-local" className="input md:!w-64" value={publishAt} onChange={(e) => setPublishAt(e.target.value)} />
            <p className="mt-1 text-xs text-zinc-500">{publishAt ? "La persona asignada verá la tarea (y recibirá el aviso) hasta esa fecha y hora; el tiempo para entregar cuenta desde entonces. Tú la ves desde ahora con la etiqueta «Programada»." : "Déjalo vacío para que la tarea aparezca de inmediato. Si lo llenas, la tarea queda programada y no satura el panel de la persona."}</p>
            {publishAt && <button type="button" className="mt-1 text-xs font-medium text-[#0066CC] dark:text-[#4DA3FF] hover:underline" onClick={() => setPublishAt("")}>Quitar programación (que aparezca ya)</button>}
          </div>
        )}
      </div>

      <div>
        <label className="label">Descripción (opcional)</label>
        <RichTextEditor name="descriptionHtml" initialHtml={task?.descriptionHtml ?? prefill?.descriptionHtml ?? ""} />
      </div>

      <div className="space-y-2">
        <label className="label">Subtareas (opcional)</label>
        {subs.map((s) => (
          <div key={s.key} className="grid grid-cols-[1fr_auto] items-center gap-2 rounded-xl bg-black/[0.03] p-2 dark:bg-white/[0.04] md:grid-cols-[2fr_1.2fr_1.4fr_auto]">
            <input type="hidden" name="subId" value={s.id} />
            <input name="subTitle" className="input" placeholder="Nombre de la subtarea" maxLength={191} value={s.title} onChange={(e) => setSubs((p) => p.map((x) => (x.key === s.key ? { ...x, title: e.target.value } : x)))} />
            <select name="subAssignee" className="input" aria-label="Persona responsable" value={assigneeIds.includes(s.who) ? s.who : ""} onChange={(e) => setSubs((p) => p.map((x) => (x.key === s.key ? { ...x, who: e.target.value } : x)))}>
              <option value="">Sin responsable</option>
              {team.filter((t) => assigneeIds.includes(t.id)).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <input name="subDue" type="datetime-local" className="input" aria-label="Fecha de entrega de la subtarea" value={s.due} onChange={(e) => setSubs((p) => p.map((x) => (x.key === s.key ? { ...x, due: e.target.value } : x)))} />
            <button type="button" aria-label="Quitar subtarea" onClick={() => setSubs((p) => p.filter((x) => x.key !== s.key))} className="rounded-full p-1.5 text-zinc-500 hover:bg-black/5 dark:hover:bg-white/10"><X size={16} /></button>
          </div>
        ))}
        <button type="button" className="btn-outline" onClick={() => { setSubs((p) => [...p, { key: nextKey, id: "", title: "", who: "", due: "" }]); setNextKey((k) => k + 1); }}>
          <Plus size={15} /> Agregar subtarea
        </button>
      </div>

      <div className="space-y-2">
        <label className="label">Recursos (links de Drive u otros, opcional)</label>
        {resources.map((r) => (
          <div key={r.key} className="grid grid-cols-[1fr_1.6fr_auto] items-center gap-2">
            <input name="resourceTitle" className="input" placeholder="Título (ej. Carpeta del cliente)" maxLength={191} value={r.title} onChange={(e) => setResources((p) => p.map((x) => (x.key === r.key ? { ...x, title: e.target.value } : x)))} />
            <input name="resourceUrl" className="input" type="url" placeholder="https://drive.google.com/…" value={r.url} onChange={(e) => setResources((p) => p.map((x) => (x.key === r.key ? { ...x, url: e.target.value } : x)))} />
            <button type="button" aria-label="Quitar recurso" onClick={() => setResources((p) => p.filter((x) => x.key !== r.key))} className="rounded-full p-1.5 text-zinc-500 hover:bg-black/5 dark:hover:bg-white/10"><X size={16} /></button>
          </div>
        ))}
        <button type="button" className="btn-outline" onClick={() => { setResources((p) => [...p, { key: nextKey, title: "", url: "" }]); setNextKey((k) => k + 1); }}>
          <Plus size={15} /> Agregar recurso
        </button>
      </div>

      <Notice error={error} />
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-outline" onClick={onCancel}>Cancelar</button>
        {!task && !draft && <button type="submit" data-chain="1" className="btn-outline" disabled={busy}><Link2 size={15} /> {chainFrom ? "Crear y encadenar otra" : "Asignar y encadenar otra tarea"}</button>}
        {draft && task && <button type="submit" data-status="PENDIENTE" className="btn-outline" disabled={busy}>Enviar al equipo (Pendiente)</button>}
        <button type="submit" data-status="BORRADOR" className="btn" disabled={busy}>{busy ? "Guardando…" : draft ? (task ? "Guardar borrador" : "Crear borrador") : task ? "Guardar cambios" : chainFrom ? "Crear tarea encadenada" : "Asignar tarea"}</button>
      </div>
    </form>
  );
}
