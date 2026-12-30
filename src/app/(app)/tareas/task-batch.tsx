"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, ClipboardCopy, Download, FileSpreadsheet, Trash2, Upload, X } from "lucide-react";
import { createTasksBatch, findBatchDuplicates, type BatchResult } from "@/app/actions/task-batch";
import { Avatar } from "@/components/avatar";
import type { TeamOption } from "@/components/consultant-picker";
import {
  BATCH_FIELDS, BATCH_HEADERS, BATCH_MAX, BATCH_MAX_BYTES, DEFAULT_APPEAR_TIME, claudePrompt, headerField, norm, parseDue, parseResource, splitPeople, type BatchField,
} from "@/lib/task-batch";
import { defaultDue, toMxInput } from "@/lib/tasks-shared";
import { cn } from "@/lib/utils";
import type { ClientOption } from "./task-form";
import type { AreaOption } from "./task-types";
import { Notice } from "@/components/toaster";

type Row = {
  key: number; include: boolean; example: boolean;
  title: string; clientId: string; projectId: string; areaId: string; assigneeIds: string[]; due: string; desc: string; res: string[];
  schedule: boolean; pubDate: string; pubTime: string;
  notes: string[]; // lo que decía el archivo y no se pudo empatar con el sistema
};
type Status = "PENDIENTE" | "BORRADOR";

const sel = (bad: boolean) => cn("input !py-1.5 text-sm", bad && "!border-[#FF3B30] bg-[#FF3B30]/5");

/** Selector de personas (varias) en un menú desplegable con casillas. */
function PeoplePick({ options, value, onChange, bad }: { options: TeamOption[]; value: string[]; onChange: (ids: string[]) => void; bad: boolean }) {
  const names = value.map((id) => options.find((o) => o.id === id)?.name).filter(Boolean) as string[];
  return (
    <details className="relative">
      <summary className={cn("input flex cursor-pointer list-none items-center gap-1.5 !py-1.5 text-sm", bad && "!border-[#FF3B30] bg-[#FF3B30]/5")}>
        {value.length === 0 ? <span className="text-zinc-400">Asignar a…</span> : (
          <>
            <span className="flex -space-x-1.5">{value.slice(0, 3).map((id) => { const o = options.find((x) => x.id === id); return o ? <Avatar key={id} name={o.name} userId={o.id} photoKey={o.photoUrl} size={20} /> : null; })}</span>
            <span className="truncate">{names.join(", ")}</span>
          </>
        )}
      </summary>
      <ul className="absolute z-20 mt-1 max-h-56 w-64 overflow-y-auto rounded-xl border border-black/10 bg-white p-1.5 shadow-lg dark:border-white/10 dark:bg-zinc-900">
        {options.map((o) => (
          <li key={o.id}>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-black/5 dark:hover:bg-white/10">
              <input type="checkbox" checked={value.includes(o.id)} onChange={(e) => onChange(e.target.checked ? [...value, o.id] : value.filter((x) => x !== o.id))} />
              <Avatar name={o.name} userId={o.id} photoKey={o.photoUrl} size={20} /> <span className="truncate">{o.name}</span>
            </label>
          </li>
        ))}
      </ul>
    </details>
  );
}

/**
 * Tareas en lote: se sube un Excel (.xlsx, .xls) o CSV, se revisa y se corrige en una vista previa y se crean todas las tareas.
 * El archivo se lee en el navegador (no se sube al servidor) y nunca se crean clientes, proyectos, áreas ni personas nuevas.
 */
export function BatchImport({ clients, team, areas, onClose, onDone }: { clients: ClientOption[]; team: TeamOption[]; areas: AreaOption[]; onClose: () => void; onDone: () => void }) {
  const activeAreas = useMemo(() => areas.filter((a) => a.active), [areas]);
  const [stage, setStage] = useState<"upload" | "preview" | "done">("upload");
  const [rows, setRows] = useState<Row[]>([]);
  const [status, setStatus] = useState<Status>("PENDIENTE");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [fileName, setFileName] = useState("");
  const [dupes, setDupes] = useState<Set<string>>(new Set());
  const [result, setResult] = useState<BatchResult | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [copied, setCopied] = useState(false);
  const [bulk, setBulk] = useState({ date: "", time: DEFAULT_APPEAR_TIME });
  const input = useRef<HTMLInputElement>(null);

  // ---------- Plantilla y texto para Claude ----------
  async function downloadTemplate() {
    setError(undefined);
    try {
      const XLSX = await import("xlsx");
      const c0 = clients.find((c) => c.projects.length) ?? clients[0];
      const example = [
        c0?.name ?? "Nombre del cliente", c0?.projects[0]?.name ?? "Nombre del proyecto", activeAreas[0]?.name ?? "DISEÑO", team[0]?.name ?? "Nombre de la persona",
        "EJEMPLO: borra esta fila", toMxInput(defaultDue()).replace("T", " "), "Indicaciones de la tarea (texto libre).", "https://drive.google.com/...", "Guía de marca | https://drive.google.com/...", "", "", "",
      ];
      const ws = XLSX.utils.aoa_to_sheet([[...BATCH_HEADERS], example]);
      ws["!cols"] = [24, 24, 16, 30, 44, 22, 50, 34, 34, 34, 34, 34].map((wch) => ({ wch }));
      const pairs = clients.flatMap((c) => (c.projects.length ? c.projects.map((p) => [c.name, p.name]) : [[c.name, ""]]));
      const n = Math.max(pairs.length, activeAreas.length, team.length);
      const cat: string[][] = [["CLIENTE", "PROYECTO", "", "ÁREA", "", "PERSONA", "CORREO"]];
      for (let i = 0; i < n; i++) cat.push([pairs[i]?.[0] ?? "", pairs[i]?.[1] ?? "", "", activeAreas[i]?.name ?? "", "", team[i]?.name ?? "", team[i]?.email ?? ""]);
      const wsCat = XLSX.utils.aoa_to_sheet(cat);
      wsCat["!cols"] = [28, 28, 3, 20, 3, 28, 34].map((wch) => ({ wch }));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Tareas");
      XLSX.utils.book_append_sheet(wb, wsCat, "Catálogo");
      XLSX.writeFile(wb, "Plantilla-tareas-en-lote.xlsx");
    } catch {
      setError("No se pudo generar la plantilla. Inténtalo de nuevo.");
    }
  }
  async function copyPrompt() {
    const text = claudePrompt();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  // ---------- Leer el archivo y empatarlo con el sistema ----------
  async function readFile(file: File) {
    setError(undefined);
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) return setError("El archivo debe ser .xlsx, .xls o .csv");
    if (file.size > BATCH_MAX_BYTES) return setError("El archivo pesa más de 2 MB. Divide la carga en dos archivos o quita columnas que no necesites.");
    setBusy(true);
    try {
      const XLSX = await import("xlsx");
      let wb;
      if (/\.csv$/i.test(file.name)) {
        let text = await file.text(); // UTF-8; si trae caracteres inválidos se reintenta como Windows-1252 (Excel en español)
        if (text.includes("�")) text = new TextDecoder("windows-1252").decode(await file.arrayBuffer());
        wb = XLSX.read(text.replace(/^﻿/, ""), { type: "string", raw: true });
      } else {
        wb = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: false });
      }
      const sheetName = wb.SheetNames.find((s) => norm(s) === "tareas") ?? wb.SheetNames[0];
      if (!sheetName) throw new Error("El archivo no tiene hojas");
      const aoa = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName], { header: 1, raw: true, defval: "", blankrows: false });
      const headerAt = aoa.findIndex((r) => r.some((c) => headerField(c) === "nombre"));
      if (headerAt < 0) throw new Error("No encontré la columna «NOMBRE DE LA TAREA». Usa la plantilla para no equivocarte de columnas.");
      const col = new Map<BatchField, number>();
      aoa[headerAt].forEach((c, i) => { const f = headerField(c); if (f && !col.has(f)) col.set(f, i); });
      const get = (r: unknown[], f: BatchField) => (col.has(f) ? r[col.get(f) as number] : "");
      const txt = (v: unknown) => (typeof v === "number" ? String(v) : String(v ?? "").trim());
      const data = aoa.slice(headerAt + 1).filter((r) => BATCH_FIELDS.some((f) => txt(get(r, f)) !== ""));
      if (data.length === 0) throw new Error("El archivo no trae tareas debajo de los encabezados.");
      if (data.length > BATCH_MAX) throw new Error(`El archivo trae ${data.length} tareas y el máximo por carga es ${BATCH_MAX}. Divídelo en varios archivos.`);

      // Empates sin distinguir mayúsculas, tildes ni espacios sobrantes
      const clientBy = new Map(clients.map((c) => [norm(c.name), c]));
      const areaBy = new Map(activeAreas.map((a) => [norm(a.name), a.id]));
      const personBy = new Map<string, string>();
      for (const p of team) { personBy.set(norm(p.name), p.id); if (p.email) personBy.set(p.email.trim().toLowerCase(), p.id); }
      const allProjects = clients.flatMap((c) => c.projects.map((p) => ({ clientId: c.id, id: p.id, name: p.name })));

      const next: Row[] = data.map((r, i) => {
        const notes: string[] = [];
        const clientTxt = txt(get(r, "cliente"));
        const projectTxt = txt(get(r, "proyecto"));
        let client = clientTxt ? clientBy.get(norm(clientTxt)) : undefined;
        if (clientTxt && !client) notes.push(`Cliente «${clientTxt}» no encontrado`);
        let projectId = "";
        if (projectTxt) {
          const inClient = client?.projects.find((p) => norm(p.name) === norm(projectTxt));
          if (inClient) projectId = inClient.id;
          else if (!clientTxt) { // sin cliente en el archivo: se acepta si el proyecto es único en todo el sistema
            const hits = allProjects.filter((p) => norm(p.name) === norm(projectTxt));
            if (hits.length === 1) { projectId = hits[0].id; client = clients.find((c) => c.id === hits[0].clientId); }
          }
          if (!projectId) notes.push(`Proyecto «${projectTxt}» no encontrado${client ? ` en ${client.name}` : ""}`);
        }
        const areaTxt = txt(get(r, "area"));
        const areaId = areaTxt ? areaBy.get(norm(areaTxt)) ?? "" : "";
        if (areaTxt && !areaId) notes.push(`Área «${areaTxt}» no encontrada`);
        const ids: string[] = [];
        for (const tk of splitPeople(txt(get(r, "asignado")))) {
          const id = personBy.get(norm(tk)) ?? personBy.get(tk.toLowerCase());
          if (id) { if (!ids.includes(id)) ids.push(id); } else notes.push(`Persona «${tk}» no encontrada`);
        }
        const dueRaw = get(r, "entrega");
        const due = parseDue(dueRaw) ?? "";
        if (txt(dueRaw) && !due) notes.push(`Fecha «${txt(dueRaw)}» no válida`);
        const title = txt(get(r, "nombre"));
        const example = /^ejemplo\b/i.test(title);
        return {
          key: i, include: !example, example, title: example ? title : title, clientId: client?.id ?? "", projectId, areaId, assigneeIds: ids, due,
          desc: txt(get(r, "descripcion")), res: (["r1", "r2", "r3", "r4", "r5"] as const).map((f) => txt(get(r, f))),
          schedule: false, pubDate: "", pubTime: DEFAULT_APPEAR_TIME, notes: example ? ["Fila de ejemplo de la plantilla: se excluyó sola"] : notes,
        };
      });
      setRows(next);
      setFileName(file.name);
      setStage("preview");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo leer el archivo. Revisa que sea un Excel o CSV válido.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  // ---------- Revisión de cada fila ----------
  const patch = (key: number, f: Partial<Row>) => setRows((p) => p.map((r) => (r.key === key ? { ...r, ...f } : r)));
  const draft = status === "BORRADOR";
  const [nowKey] = useState(() => toMxInput(new Date())); // «ahora», para avisar de fechas de aparición que ya pasaron

  const errorsOf = (r: Row): string[] => {
    const e: string[] = [];
    if (r.title.trim().length < 2) e.push("Falta el nombre de la tarea");
    if (!r.clientId) e.push("Elige el cliente");
    if (!r.projectId) e.push("Elige el proyecto");
    if (!r.due) e.push("Indica la fecha y hora de entrega");
    if (!draft && !r.areaId) e.push("Elige el área");
    if (!draft && r.assigneeIds.length === 0) e.push("Asigna al menos a una persona");
    if (!draft && r.schedule) {
      if (!r.pubDate) e.push("Indica la fecha en que aparecerá");
      else if (r.due && `${r.pubDate}T${r.pubTime || DEFAULT_APPEAR_TIME}` >= r.due) e.push("Debe aparecer antes de su fecha de entrega");
    }
    r.res.forEach((c, i) => { const p = parseResource(c, i + 1); if (p && "error" in p) e.push(p.error); });
    return e;
  };
  const errs = useMemo(() => new Map(rows.map((r) => [r.key, errorsOf(r)])), [rows, status]); // eslint-disable-line react-hooks/exhaustive-deps
  const included = rows.filter((r) => r.include);
  const ready = included.filter((r) => (errs.get(r.key) ?? []).length === 0);
  const withErrors = included.length - ready.length;

  // Avisos de duplicados (no bloquean): dentro del mismo archivo y contra las tareas que ya existen
  const dupKey = (r: Row) => `${r.projectId}|${r.title.trim().toLowerCase()}`;
  const inFile = useMemo(() => {
    const seen = new Map<string, number>();
    for (const r of rows) if (r.include && r.projectId && r.title.trim().length >= 2) seen.set(dupKey(r), (seen.get(dupKey(r)) ?? 0) + 1);
    return new Set([...seen].filter(([, n]) => n > 1).map(([k]) => k));
  }, [rows]);
  const checkSig = rows.filter((r) => r.include && r.projectId && r.title.trim().length >= 2).map(dupKey).join("\n");
  useEffect(() => {
    if (stage !== "preview" || !checkSig) return;
    const t = setTimeout(() => {
      const pairs = rows.filter((r) => r.include && r.projectId && r.title.trim().length >= 2).map((r) => ({ projectId: r.projectId, title: r.title }));
      void findBatchDuplicates(pairs).then((k) => setDupes(new Set(k))).catch(() => {});
    }, 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkSig, stage]);

  function applyBulk() {
    if (!bulk.date) return setError("Elige la fecha en que aparecerán las tareas seleccionadas");
    setError(undefined);
    setRows((p) => p.map((r) => (r.include ? { ...r, schedule: true, pubDate: bulk.date, pubTime: bulk.time || DEFAULT_APPEAR_TIME } : r)));
  }

  async function submit() {
    setError(undefined);
    setBusy(true);
    try {
      const res = await createTasksBatch({
        status,
        rows: ready.map((r) => ({
          title: r.title, clientId: r.clientId, projectId: r.projectId, areaId: r.areaId, assigneeIds: r.assigneeIds, due: r.due, description: r.desc, resources: r.res,
          publishAt: !draft && r.schedule && r.pubDate ? `${r.pubDate}T${r.pubTime || DEFAULT_APPEAR_TIME}` : null,
        })),
      });
      if (res.error) setError(res.error);
      else { setResult(res); setStage("done"); }
    } catch {
      setError("No se pudieron crear las tareas. Revisa tu conexión e inténtalo de nuevo.");
    }
    setBusy(false);
  }

  // ---------- Pantallas ----------
  if (stage === "done" && result) {
    return (
      <div className="space-y-4">
        <p className="rounded-xl bg-[#34C759]/10 px-4 py-3 text-sm font-semibold text-[#1E7B3A] dark:text-[#6EE7A0]">
          ✔ Se crearon {result.created} {result.created === 1 ? "tarea" : "tareas"}{draft ? " en BORRADORES" : ""}
          {!!result.scheduled && ` (${result.scheduled} programada${result.scheduled === 1 ? "" : "s"}: las verás en la vista «Programadas»)`}.
        </p>
        {!draft && <p className="meta text-sm">Cada persona recibió <b>un solo aviso</b> con todas sus tareas nuevas. Las programadas avisan cuando aparecen.</p>}
        {!!result.failed?.length && (
          <div className="space-y-1 rounded-xl bg-[#FF3B30]/10 px-4 py-3 text-sm text-[#D70015] dark:text-[#FF453A]">
            <p className="font-semibold">No se pudieron crear {result.failed.length} fila(s):</p>
            <ul className="list-disc pl-5">{result.failed.map((f, i) => <li key={i}>Fila {f.row}{f.title ? ` («${f.title}»)` : ""}: {f.error}</li>)}</ul>
          </div>
        )}
        <div className="flex justify-end"><button type="button" className="btn" onClick={onDone}>Ver el tablero</button></div>
      </div>
    );
  }

  if (stage === "upload") {
    return (
      <div className="space-y-4">
        <p className="text-sm">Sube un Excel (<b>.xlsx</b> o <b>.xls</b>) o un <b>.csv</b> con una fila por tarea y estas columnas:</p>
        <div className="flex flex-wrap gap-1.5">{BATCH_HEADERS.map((h) => <span key={h} className="rounded-full bg-[#007AFF]/10 px-2.5 py-1 text-xs font-semibold text-[#0058C7] dark:text-[#64A8FF]">{h}</span>)}</div>
        <ul className="list-disc space-y-0.5 pl-5 text-xs text-zinc-600 dark:text-zinc-300">
          <li>Después podrás <b>revisar y corregir</b> todo en una vista previa antes de crear las tareas (máximo {BATCH_MAX} por carga).</li>
          <li><b>ASIGNADO A</b> acepta varias personas separadas por coma o punto y coma, por nombre o por correo.</li>
          <li><b>FECHA Y HORA DE ENTREGA</b>: «2026-12-15 18:00» o «15/12/2026 18:00». Sin hora se usan las 18:00.</li>
          <li><b>RECURSO 1 a 5</b>: un enlace, o «Título | enlace».</li>
          <li>El archivo se lee en tu navegador y <b>no se guarda</b> en el servidor. Nunca se crean clientes, proyectos, áreas ni personas nuevas.</li>
        </ul>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-outline" onClick={downloadTemplate}><Download size={16} /> Descargar plantilla</button>
          <button type="button" className="btn-outline" onClick={() => setShowPrompt((v) => !v)}><ClipboardCopy size={16} /> Texto para pegarle a Claude</button>
        </div>
        {showPrompt && (
          <div className="space-y-2 rounded-2xl bg-black/[0.04] p-3 dark:bg-white/[0.06]">
            <p className="text-xs text-zinc-600 dark:text-zinc-300">Pégaselo a Claude junto con el plan de trabajo (y adjúntale la plantilla, que trae la hoja «Catálogo» con los nombres exactos):</p>
            <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl bg-white p-3 text-xs dark:bg-zinc-900">{claudePrompt()}</pre>
            <button type="button" className="btn px-3 py-1.5 text-xs" onClick={copyPrompt}>{copied ? <><Check size={14} /> ¡Copiado!</> : <><ClipboardCopy size={14} /> Copiar texto</>}</button>
          </div>
        )}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) void readFile(f); }}
          className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-[#007AFF]/40 bg-[#007AFF]/5 px-4 py-8 text-center"
        >
          <FileSpreadsheet size={30} className="text-[#0066CC] dark:text-[#4DA3FF]" />
          <p className="text-sm font-semibold">Arrastra aquí tu archivo o</p>
          <button type="button" className="btn" disabled={busy} onClick={() => input.current?.click()}><Upload size={16} /> {busy ? "Leyendo…" : "Elegir archivo"}</button>
          <input ref={input} type="file" hidden accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv" onChange={(e) => e.target.files?.[0] && void readFile(e.target.files[0])} />
        </div>
        <Notice error={error} />
      </div>
    );
  }

  // Vista previa
  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-10 -mx-1 space-y-3 rounded-2xl bg-white/90 p-3 shadow-sm backdrop-blur dark:bg-zinc-900/90">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="text-sm font-semibold"><FileSpreadsheet size={15} className="mr-1 inline text-[#0066CC] dark:text-[#4DA3FF]" />{fileName}</span>
          <span className="inline-flex items-center gap-3 text-sm" role="radiogroup" aria-label="Las tareas nacen en">
            <span className="font-medium">Nacen en:</span>
            {(["PENDIENTE", "BORRADOR"] as const).map((s) => (
              <label key={s} className="inline-flex cursor-pointer items-center gap-1.5"><input type="radio" name="batch-status" checked={status === s} onChange={() => setStatus(s)} /> {s === "PENDIENTE" ? "PENDIENTE" : "BORRADORES"}</label>
            ))}
          </span>
          <span className="ml-auto text-sm"><b>{included.length}</b> de {rows.length} incluidas · <b className="text-[#248A3D] dark:text-[#30D158]">{ready.length}</b> listas{withErrors > 0 && <> · <b className="text-[#D70015] dark:text-[#FF453A]">{withErrors}</b> con errores</>}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => setRows((p) => p.map((r) => ({ ...r, include: !r.example })))}>Incluir todas</button>
          <button type="button" className="btn-outline px-3 py-1.5 text-xs" disabled={withErrors === 0} onClick={() => setRows((p) => p.map((r) => ((errs.get(r.key) ?? []).length ? { ...r, include: false } : r)))}>Excluir las filas con errores</button>
          {!draft && (
            <span className="ml-auto inline-flex flex-wrap items-center gap-1.5 text-xs">
              <span className="font-medium">Programar las seleccionadas:</span>
              <input type="date" className="input !w-auto !py-1 text-xs" aria-label="Fecha de aparición para las seleccionadas" value={bulk.date} onChange={(e) => setBulk((b) => ({ ...b, date: e.target.value }))} />
              <input type="time" className="input !w-auto !py-1 text-xs" aria-label="Hora de aparición" value={bulk.time} onChange={(e) => setBulk((b) => ({ ...b, time: e.target.value }))} />
              <button type="button" className="btn-outline px-3 py-1 text-xs" onClick={applyBulk}>Aplicar</button>
            </span>
          )}
        </div>
        {draft && <p className="text-xs text-zinc-500">Los borradores no se programan y no avisan a nadie. Área y personas son opcionales; cliente, proyecto, nombre y fecha de entrega sí.</p>}
      </div>

      <ul className="space-y-2">
        {rows.map((r) => {
          const e = errs.get(r.key) ?? [];
          const projects = clients.find((c) => c.id === r.clientId)?.projects ?? [];
          const dup = r.include && r.projectId && r.title.trim().length >= 2 && (dupes.has(dupKey(r)) || inFile.has(dupKey(r)));
          const past = !draft && r.schedule && r.pubDate && `${r.pubDate}T${r.pubTime || DEFAULT_APPEAR_TIME}` <= nowKey;
          return (
            <li key={r.key} className={cn("space-y-2 rounded-2xl border p-3", r.include ? (e.length ? "border-[#FF3B30]/50 bg-[#FF3B30]/[0.03]" : "border-black/10 dark:border-white/10") : "border-black/5 opacity-60 dark:border-white/5")}>
              <div className="flex items-center gap-2">
                <input type="checkbox" className="h-4 w-4 shrink-0" checked={r.include} onChange={(ev) => patch(r.key, { include: ev.target.checked })} aria-label={`Incluir la fila ${r.key + 1}`} />
                <span className="w-6 shrink-0 text-xs font-bold text-zinc-400">{r.key + 1}</span>
                <input className={cn("input !py-1.5 text-sm font-semibold", r.title.trim().length < 2 && "!border-[#FF3B30] bg-[#FF3B30]/5")} maxLength={191} placeholder="Nombre de la tarea" aria-label={`Nombre de la tarea ${r.key + 1}`} value={r.title} onChange={(ev) => patch(r.key, { title: ev.target.value })} />
                <button type="button" aria-label={`Eliminar la fila ${r.key + 1}`} title="Eliminar esta fila" className="rounded-full p-1.5 text-zinc-500 hover:bg-[#FF3B30]/10 hover:text-[#FF3B30]" onClick={() => setRows((p) => p.filter((x) => x.key !== r.key))}><Trash2 size={15} /></button>
              </div>
              <div className="grid gap-2 md:grid-cols-4">
                <select className={sel(!r.clientId)} aria-label="Cliente" value={r.clientId} onChange={(ev) => patch(r.key, { clientId: ev.target.value, projectId: "" })}>
                  <option value="">Cliente…</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select className={sel(!r.projectId)} aria-label="Proyecto" value={r.projectId} disabled={!r.clientId} onChange={(ev) => patch(r.key, { projectId: ev.target.value })}>
                  <option value="">{r.clientId ? "Proyecto…" : "Primero el cliente"}</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <select className={sel(!draft && !r.areaId)} aria-label="Área" value={r.areaId} onChange={(ev) => patch(r.key, { areaId: ev.target.value })}>
                  <option value="">Área{draft ? " (opcional)" : "…"}</option>
                  {activeAreas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
                <PeoplePick options={team} value={r.assigneeIds} onChange={(ids) => patch(r.key, { assigneeIds: ids })} bad={!draft && r.assigneeIds.length === 0} />
              </div>
              <div className="grid gap-2 md:grid-cols-[14rem_1fr]">
                <div>
                  <label className="text-[11px] font-semibold text-zinc-500">Entrega</label>
                  <input type="datetime-local" className={sel(!r.due)} aria-label="Fecha y hora de entrega" value={r.due} onChange={(ev) => patch(r.key, { due: ev.target.value })} />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-zinc-500">Descripción</label>
                  <textarea className="input min-h-[2.4rem] !py-1.5 text-sm" rows={2} aria-label="Descripción" value={r.desc} onChange={(ev) => patch(r.key, { desc: ev.target.value })} />
                </div>
              </div>
              <div className="flex flex-wrap items-start gap-x-6 gap-y-2">
                <details className="min-w-0 flex-1 text-sm">
                  <summary className="cursor-pointer text-xs font-semibold text-[#0066CC] dark:text-[#4DA3FF]">Recursos ({r.res.filter((c) => c.trim()).length})</summary>
                  <div className="mt-1.5 grid gap-1.5 md:grid-cols-2">
                    {r.res.map((c, i) => <input key={i} className="input !py-1 text-xs" placeholder={`Recurso ${i + 1}: enlace o «Título | enlace»`} aria-label={`Recurso ${i + 1}`} value={c} onChange={(ev) => patch(r.key, { res: r.res.map((x, j) => (j === i ? ev.target.value : x)) })} />)}
                  </div>
                </details>
                {!draft && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold"><input type="checkbox" checked={r.schedule} onChange={(ev) => patch(r.key, { schedule: ev.target.checked })} /> Programar</label>
                    {r.schedule && (
                      <>
                        <span className="text-zinc-500">aparece el</span>
                        <input type="date" className={cn("input !w-auto !py-1 text-xs", !r.pubDate && "!border-[#FF3B30] bg-[#FF3B30]/5")} aria-label="Fecha de aparición" value={r.pubDate} onChange={(ev) => patch(r.key, { pubDate: ev.target.value })} />
                        <input type="time" className="input !w-auto !py-1 text-xs" aria-label="Hora de aparición" value={r.pubTime} onChange={(ev) => patch(r.key, { pubTime: ev.target.value })} />
                      </>
                    )}
                  </div>
                )}
              </div>
              {r.notes.length > 0 && <p className="text-xs text-[#8A4B00] dark:text-[#FFB340]">En el archivo: {r.notes.join(" · ")}.</p>}
              {past && <p className="text-xs text-zinc-500">Esa fecha ya pasó: la tarea aparecerá de inmediato.</p>}
              {dup && <p className="flex items-center gap-1.5 text-xs font-medium text-[#B25E00] dark:text-[#FFB340]"><AlertTriangle size={13} /> Ya existe una tarea con este nombre en este proyecto (no bloquea).</p>}
              {r.include && e.length > 0 && <ul className="list-disc pl-5 text-xs font-medium text-[#D70015] dark:text-[#FF453A]">{e.map((m, i) => <li key={i}>{m}</li>)}</ul>}
            </li>
          );
        })}
        {rows.length === 0 && <li className="card meta">Ya no quedan filas. Vuelve a subir el archivo.</li>}
      </ul>

      <Notice error={error} />
      <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/90 p-3 shadow-sm backdrop-blur dark:bg-zinc-900/90">
        <button type="button" className="btn-outline" onClick={() => { setStage("upload"); setRows([]); setError(undefined); }}><X size={15} /> Cambiar archivo</button>
        <span className="flex items-center gap-3">
          {withErrors > 0 && <span className="text-xs text-[#D70015] dark:text-[#FF453A]">{withErrors} fila(s) con errores no se importarán</span>}
          <button type="button" className="btn-outline" onClick={onClose}>Cancelar</button>
          <button type="button" className="btn" disabled={busy || ready.length === 0} onClick={submit}>{busy ? "Creando…" : `Importar ${ready.length} ${ready.length === 1 ? "tarea" : "tareas"}`}</button>
        </span>
      </div>
    </div>
  );
}
