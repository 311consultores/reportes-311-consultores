import { getSetting, setSetting } from "@/lib/branding";

/**
 * Noticias de diseño, IA y tecnología en español para la frase de las tareas (Evolutivo 21).
 *
 * Pensado para un hosting compartido con pocos recursos: NO hay procesos en segundo plano, temporizadores ni cron. Las noticias se leen
 * solo cuando hace falta (la primera vez que se abre una tarea a la que le tocó «noticia» y el guardado ya venció), con tiempo límite
 * corto, tamaño limitado, una sola lectura a la vez y se guardan en la base de datos por varias horas. Si algo falla, no pasa nada:
 * la tarea recibe un consejo o un chiste en su lugar.
 */
export type NewsItem = { title: string; url: string };

/** Medios en español (se pueden cambiar sin tocar el código con la variable de entorno NEWS_FEEDS: direcciones separadas por coma). */
const DEFAULT_FEEDS = [
  "https://www.xataka.com/feedburner.xml", // tecnología
  "https://www.genbeta.com/feedburner.xml", // software y tecnología
  "https://hipertextual.com/inteligencia-artificial/feed", // inteligencia artificial
  "https://brandemia.org/feed", // diseño y branding
  "https://www.yorokobu.es/feed/", // diseño y creatividad
];

const CACHE_KEY = "noticias_tech_cache";
const FRESH_MS = 6 * 3600_000; // las noticias guardadas valen 6 horas
const RETRY_MS = 60 * 60_000; // si falló la lectura, no se vuelve a intentar durante 1 hora
const TIMEOUT_MS = 4000; // tiempo máximo por medio
const MAX_BYTES = 400_000; // tamaño máximo que se lee de cada medio
const PER_FEED = 8;
const MAX_ITEMS = 40;

type Cache = { at: number; failedAt?: number; items: NewsItem[] };

let inflight: Promise<NewsItem[]> | null = null; // una sola lectura a la vez en este proceso

const feeds = () => {
  const env = (process.env.NEWS_FEEDS ?? "").split(",").map((s) => s.trim()).filter((s) => /^https:\/\//i.test(s));
  return env.length ? env : DEFAULT_FEEDS;
};

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#\d+|#x[0-9a-f]+|amp|lt|gt|quot|apos|nbsp);/gi, (_, e: string) => {
      const k = e.toLowerCase();
      if (k === "amp") return "&";
      if (k === "lt") return "<";
      if (k === "gt") return ">";
      if (k === "quot") return '"';
      if (k === "apos") return "'";
      if (k === "nbsp") return " ";
      const code = k.startsWith("#x") ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
      return Number.isFinite(code) && code > 31 && code < 0x110000 ? String.fromCodePoint(code) : "";
    })
    .replace(/\s+/g, " ")
    .trim();

/** Titulares y enlaces de un RSS o Atom. Solo se aceptan enlaces http(s). */
export function parseFeed(xml: string): NewsItem[] {
  const out: NewsItem[] = [];
  const blocks = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) ?? [];
  for (const b of blocks) {
    const title = decode(b.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
    const link = decode(b.match(/<link[^>]*>([\s\S]*?)<\/link>/i)?.[1] ?? "") || (b.match(/<link[^>]*\shref=["']([^"']+)["']/i)?.[1] ?? "");
    if (title.length < 12 || title.length > 220 || !/^https?:\/\/[^\s]+$/i.test(link) || link.length > 580) continue;
    out.push({ title, url: link });
    if (out.length >= PER_FEED) break;
  }
  return out;
}

async function readFeed(url: string): Promise<NewsItem[]> {
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; Portal311/1.0)", Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const len = Number(res.headers.get("content-length") ?? 0);
  if (len > MAX_BYTES * 3) throw new Error("demasiado grande");
  return parseFeed((await res.text()).slice(0, MAX_BYTES));
}

async function loadCache(): Promise<Cache | null> {
  try {
    const raw = await getSetting(CACHE_KEY);
    const c = raw ? (JSON.parse(raw) as Cache) : null;
    return c && Array.isArray(c.items) && typeof c.at === "number" ? c : null;
  } catch {
    return null;
  }
}

async function refresh(old: Cache | null): Promise<NewsItem[]> {
  // Los medios se leen uno tras otro (no a la vez) para no abrir muchas conexiones juntas
  const seen = new Set<string>();
  const items: NewsItem[] = [];
  for (const url of feeds()) {
    try {
      for (const it of await readFeed(url)) {
        if (!seen.has(it.url)) { seen.add(it.url); items.push(it); }
      }
    } catch {
      /* ese medio no respondió: se sigue con los demás */
    }
  }
  const final = items.slice(0, MAX_ITEMS);
  try {
    if (final.length) await setSetting(CACHE_KEY, JSON.stringify({ at: Date.now(), items: final } satisfies Cache));
    else await setSetting(CACHE_KEY, JSON.stringify({ at: old?.at ?? 0, failedAt: Date.now(), items: old?.items ?? [] } satisfies Cache));
  } catch {
    /* no se pudo guardar: no es grave */
  }
  return final.length ? final : old?.items ?? [];
}

/** Noticias disponibles (puede ser una lista vacía si no se pudieron leer). Nunca lanza error. */
export async function getNewsPool(): Promise<NewsItem[]> {
  try {
    const c = await loadCache();
    const now = Date.now();
    if (c && c.items.length && now - c.at < FRESH_MS) return c.items; // vigentes
    if (c?.failedAt && now - c.failedAt < RETRY_MS) return c.items; // falló hace poco: no insistir
    if (!inflight) inflight = refresh(c).finally(() => { inflight = null; });
    return await inflight;
  } catch {
    return [];
  }
}
