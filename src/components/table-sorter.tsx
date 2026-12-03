"use client";

import { useEffect } from "react";

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const collator = new Intl.Collator("es", { numeric: true, sensitivity: "base" });

type Key = { t: 0 | 1 | 2; n: number; s: string }; // 0 = número o fecha, 1 = texto, 2 = vacío (siempre al final)

/** Convierte el texto de una celda en algo ordenable: fechas, montos, porcentajes o texto. */
function keyOf(cell: HTMLTableCellElement): Key {
  const raw = (cell.dataset.sort ?? cell.textContent ?? "").replace(/\s+/g, " ").trim();
  if (!raw || /^[—–-]$/.test(raw)) return { t: 2, n: 0, s: "" };
  let m = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:,?\s*(\d{1,2}):(\d{2}))?/);
  if (m) {
    const y = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
    return { t: 0, n: Date.UTC(y, Number(m[2]) - 1, Number(m[1]), Number(m[4] ?? 0), Number(m[5] ?? 0)), s: raw };
  }
  m = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2}))?/);
  if (m) return { t: 0, n: Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] ?? 0), Number(m[5] ?? 0)), s: raw };
  m = raw.toLowerCase().match(/^(\d{1,2})\s+(?:de\s+)?([a-záéíóú]{3,})\.?\s+(?:de\s+)?(\d{4})/);
  if (m) {
    const mi = MONTHS.indexOf(m[2].slice(0, 3));
    if (mi >= 0) return { t: 0, n: Date.UTC(Number(m[3]), mi, Number(m[1])), s: raw };
  }
  const num = raw.replace(/\s?(MXN|USD|%)$/i, "").replace(/^[-−]?\s?\$\s?/, (x) => (x.startsWith("-") || x.startsWith("−") ? "-" : "")).replace(/,/g, "");
  if (/^-?\d+(\.\d+)?$/.test(num)) return { t: 0, n: Number(num), s: raw };
  return { t: 1, n: 0, s: raw };
}

function eligible(table: HTMLTableElement): boolean {
  if (table.hasAttribute("data-nosort") || table.tBodies.length !== 1) return false;
  const head = table.tHead?.rows[0];
  const rows = [...table.tBodies[0].rows];
  if (!head || rows.length < 2) return false;
  return rows.every((r) => r.cells.length === head.cells.length && [...r.cells].every((c) => c.colSpan === 1));
}

const sortedRows = new WeakMap<HTMLTableElement, Set<Element>>();

function mark() {
  document.querySelectorAll("table").forEach((table) => {
    const head = table.tHead?.rows[0];
    if (!head) return;
    const ok = eligible(table);
    // Si el contenido de la tabla cambió desde que se ordenó (se recargó la lista), se quita la flecha
    const snap = sortedRows.get(table);
    if (snap && [...table.tBodies[0].rows].some((r) => !snap.has(r))) {
      sortedRows.delete(table);
      [...head.cells].forEach((th) => th.hasAttribute("data-sortable") && th.setAttribute("aria-sort", "none"));
    }
    [...head.cells].forEach((th) => {
      const can = ok && !!th.textContent?.trim() && !th.querySelector("a, button, input, select");
      if (can && !th.hasAttribute("data-sortable")) {
        th.setAttribute("data-sortable", "1");
        th.setAttribute("aria-sort", "none");
        th.tabIndex = 0;
        th.title = "Clic para ordenar";
      } else if (!can && th.hasAttribute("data-sortable")) {
        th.removeAttribute("data-sortable");
        th.removeAttribute("aria-sort");
        th.removeAttribute("tabindex");
        th.removeAttribute("title");
      }
    });
  });
}

function sortBy(th: HTMLTableCellElement) {
  const table = th.closest("table");
  const head = th.parentElement as HTMLTableRowElement | null;
  if (!table || !head || !eligible(table)) return;
  const dir = th.getAttribute("aria-sort") === "ascending" ? -1 : 1;
  [...head.cells].forEach((c) => c.hasAttribute("data-sortable") && c.setAttribute("aria-sort", "none"));
  th.setAttribute("aria-sort", dir === 1 ? "ascending" : "descending");
  const col = th.cellIndex;
  const body = table.tBodies[0];
  const rows = [...body.rows].map((r) => ({ r, k: keyOf(r.cells[col]) }));
  rows.sort((a, b) => {
    if (a.k.t === 2 || b.k.t === 2) return a.k.t === b.k.t ? 0 : a.k.t === 2 ? 1 : -1; // los vacíos siempre al final
    if (a.k.t !== b.k.t) return (a.k.t - b.k.t) * dir;
    return (a.k.t === 0 ? a.k.n - b.k.n : collator.compare(a.k.s, b.k.s)) * dir;
  });
  body.append(...rows.map((x) => x.r));
  sortedRows.set(table, new Set(rows.map((x) => x.r)));
}

/** Hace que los títulos de las columnas de las tablas del portal ordenen la lista al hacer clic (otro clic invierte el orden). */
export function TableSorter() {
  useEffect(() => {
    mark();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const obs = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(mark, 200); });
    obs.observe(document.body, { childList: true, subtree: true });
    const onClick = (e: MouseEvent) => {
      const th = (e.target as Element | null)?.closest?.("th[data-sortable]");
      if (th) sortBy(th as HTMLTableCellElement);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const th = (e.target as Element | null)?.closest?.("th[data-sortable]");
      if (th) { e.preventDefault(); sortBy(th as HTMLTableCellElement); }
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => { obs.disconnect(); clearTimeout(timer); document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); };
  }, []);
  return null;
}
