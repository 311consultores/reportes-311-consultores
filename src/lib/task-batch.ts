/**
 * Tareas en lote (Evolutivo 22): lógica pura (sin base de datos) que comparten el navegador, para leer y revisar el archivo,
 * y el servidor, que vuelve a validar todo antes de crear las tareas.
 */

export const BATCH_MAX = 100; // máximo de tareas por carga (cuida el servidor)
export const BATCH_MAX_BYTES = 2 * 1024 * 1024; // el archivo no puede pesar más de 2 MB

/** Columnas del archivo, en este orden. */
export const BATCH_HEADERS = [
  "CLIENTE", "PROYECTO", "ÁREA", "ASIGNADO A", "NOMBRE DE LA TAREA", "FECHA Y HORA DE ENTREGA", "DESCRIPCIÓN",
  "RECURSO 1", "RECURSO 2", "RECURSO 3", "RECURSO 4", "RECURSO 5",
] as const;

export type BatchField = "cliente" | "proyecto" | "area" | "asignado" | "nombre" | "entrega" | "descripcion" | "r1" | "r2" | "r3" | "r4" | "r5";
export const BATCH_FIELDS: BatchField[] = ["cliente", "proyecto", "area", "asignado", "nombre", "entrega", "descripcion", "r1", "r2", "r3", "r4", "r5"];

/** Texto sin tildes, en minúsculas y con los espacios normalizados: «  Diseño » = «diseno». */
export const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

/** A qué campo corresponde el encabezado de una columna (null si no lo conocemos). */
export function headerField(h: unknown): BatchField | null {
  const n = norm(String(h ?? ""));
  if (n === "cliente") return "cliente";
  if (n === "proyecto") return "proyecto";
  if (n === "area") return "area";
  if (n === "asignado a" || n === "asignado" || n === "asignados" || n === "asignado(s) a") return "asignado";
  if (n === "nombre de la tarea" || n === "nombre" || n === "tarea") return "nombre";
  if (n === "fecha y hora de entrega" || n === "fecha de entrega" || n === "fecha y hora" || n === "entrega") return "entrega";
  if (n === "descripcion") return "descripcion";
  const m = n.match(/^recurso (\d)$/);
  if (m && Number(m[1]) >= 1 && Number(m[1]) <= 5) return `r${m[1]}` as BatchField;
  return null;
}

const pad = (n: number) => String(n).padStart(2, "0");
const DEFAULT_DUE_TIME = "18:00"; // si la fecha de entrega viene sin hora
export const DEFAULT_APPEAR_TIME = "08:00"; // si la aparición de una tarea programada se da sin hora

function build(y: number, mo: number, d: number, h: number | null, mi: number | null): string | null {
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null; // fecha inexistente (31 de febrero…)
  if (h !== null && (h < 0 || h > 23)) return null;
  if (mi !== null && (mi < 0 || mi > 59)) return null;
  const time = h === null ? DEFAULT_DUE_TIME : `${pad(h)}:${pad(mi ?? 0)}`;
  return `${y}-${pad(mo)}-${pad(d)}T${time}`;
}

/**
 * Fecha y hora de entrega de una celda → «AAAA-MM-DDTHH:mm» (hora de México), o null si no es válida.
 * Acepta fechas de Excel (número de serie), «2026-12-15 18:00», «15/12/2026 18:00» (día primero) y «15/12/2026 6:00 pm».
 * Si viene solo la fecha, la hora es 18:00.
 */
export function parseDue(v: unknown): string | null {
  if (typeof v === "number" && Number.isFinite(v) && v > 0) {
    const secs = Math.round(v * 86400);
    const d = new Date(Date.UTC(1899, 11, 30) + secs * 1000);
    const hasTime = secs % 86400 !== 0;
    return build(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), hasTime ? d.getUTCHours() : null, hasTime ? d.getUTCMinutes() : null);
  }
  const t = String(v ?? "").trim();
  if (!t) return null;
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T]+(\d{1,2}):(\d{2})(?::\d{2})?)?$/);
  if (m) return build(Number(m[1]), Number(m[2]), Number(m[3]), m[4] !== undefined ? Number(m[4]) : null, m[5] !== undefined ? Number(m[5]) : null);
  m = t.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:[ T,]+(\d{1,2}):(\d{2})(?::\d{2})?(?:\s*([ap])\.?\s?m\.?)?)?$/i);
  if (m) {
    let h = m[4] !== undefined ? Number(m[4]) : null;
    if (h !== null && m[6]) {
      const pm = m[6].toLowerCase() === "p";
      if (h < 1 || h > 12) return null;
      h = pm ? (h % 12) + 12 : h % 12;
    }
    return build(Number(m[3]), Number(m[2]), Number(m[1]), h, m[5] !== undefined ? Number(m[5]) : null);
  }
  return null;
}

/** Celda de recurso: «https://…» (título «Recurso N») o «Título | https://…». null = vacía; {error} = no es válida. */
export function parseResource(cell: string, n: number): { title: string; url: string } | { error: string } | null {
  const t = cell.trim();
  if (!t) return null;
  const bar = t.indexOf("|");
  const title = bar >= 0 ? t.slice(0, bar).trim() : "";
  const url = (bar >= 0 ? t.slice(bar + 1) : t).trim();
  if (!/^https?:\/\/[^\s]+$/i.test(url) || url.length > 1000) return { error: `El recurso ${n} necesita un enlace válido (que empiece con http:// o https://)` };
  return { title: (title || `Recurso ${n}`).slice(0, 191), url };
}

/** Personas de la celda «ASIGNADO A»: varias separadas por coma, punto y coma o salto de línea. */
export const splitPeople = (cell: string) => cell.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);

const escHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** Texto plano de la descripción → HTML simple (un párrafo por renglón). */
export function textToHtml(text: string): string {
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.trim()).filter(Boolean);
  return lines.map((l) => `<p>${escHtml(l)}</p>`).join("");
}

/** Texto que se le pega a Claude para que, además del plan de trabajo, entregue el Excel con las columnas correctas. */
export function claudePrompt(): string {
  return [
    "Además del plan de trabajo del proyecto, entrégame un archivo Excel (.xlsx) para cargar las tareas al portal.",
    "",
    "El archivo debe tener una hoja llamada «Tareas» con EXACTAMENTE estas columnas, en este orden y en la primera fila:",
    BATCH_HEADERS.join(" | "),
    "",
    "Reglas de cada columna:",
    "• CLIENTE, PROYECTO, ÁREA y ASIGNADO A: usa los nombres exactos de la hoja «Catálogo» de la plantilla que te adjunto. No inventes nombres.",
    "• ASIGNADO A: una o varias personas separadas por punto y coma (;). Puedes usar su nombre o su correo.",
    "• NOMBRE DE LA TAREA: corto y claro, una acción por tarea.",
    "• FECHA Y HORA DE ENTREGA: formato AAAA-MM-DD HH:mm (por ejemplo 2026-12-15 18:00). Si no hay hora, usa solo la fecha.",
    "• DESCRIPCIÓN: texto libre con las indicaciones de la tarea.",
    "• RECURSO 1 a RECURSO 5: enlaces (https://…) o «Título | https://…». Déjalos vacíos si no hay.",
    "• Una fila por tarea. Máximo 100 tareas por archivo. Sin filas de ejemplo.",
  ].join("\n");
}
