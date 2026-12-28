/** Preparación del arte en el navegador antes de subirlo (Evolutivo 32): optimiza imágenes y avisa del peso de los videos. */
const MAX_SIDE = 2160; // las revisiones no necesitan más
const QUALITY = 0.88; // visualmente idéntico al original
const SKIP_BELOW = 400 * 1024; // lo que ya es liviano no se toca
const VIDEO_WARN = 30 * 1024 * 1024;

export const fmtMB = (bytes: number) => `${(bytes / 1048576).toFixed(bytes < 10 * 1048576 ? 1 : 0)} MB`;

/** ¿El PNG tiene partes transparentes? Se revisa sobre una versión pequeña. */
async function hasAlpha(file: File): Promise<boolean> {
  try {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, 256 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * s)); c.height = Math.max(1, Math.round(bmp.height * s));
    const ctx = c.getContext("2d");
    if (!ctx) return true;
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 255) return true;
    return false;
  } catch {
    return true; // ante la duda, no se convierte
  }
}

/** Dimensiones de una imagen sin cargarla completa en la página. */
async function dims(file: Blob): Promise<{ w: number; h: number } | null> {
  try { const b = await createImageBitmap(file); const r = { w: b.width, h: b.height }; b.close(); return r; } catch { return null; }
}

/**
 * Devuelve el archivo listo para subir y, si hay algo que contar, una nota para la persona.
 * - Imágenes JPG/PNG: máximo 2160 px por lado, calidad ~88, misma proporción. El PNG con transparencia sigue siendo PNG; el resto pasa a JPG.
 *   Si el resultado no queda más liviano, se sube el original.
 * - Videos: no se tocan; solo se avisa si pesan más de ~30 MB.
 */
export async function prepareUpload(original: File): Promise<{ file: File; note?: string }> {
  if (original.type.startsWith("video/")) {
    return original.size > VIDEO_WARN ? { file: original, note: `El video pesa ${fmtMB(original.size)}. Conviene exportarlo en H.264 a 1080p para que cargue más rápido (se sube tal cual).` } : { file: original };
  }
  if (original.type !== "image/jpeg" && original.type !== "image/png") return { file: original };
  const d = await dims(original);
  const big = !!d && Math.max(d.w, d.h) > MAX_SIDE;
  if (original.size < SKIP_BELOW && !big) return { file: original };
  try {
    const keepPng = original.type === "image/png" && (await hasAlpha(original));
    const { default: compress } = await import("browser-image-compression");
    const blob = await compress(original, {
      maxSizeMB: 100, // el peso lo define la calidad, no un tope
      maxWidthOrHeight: MAX_SIDE,
      initialQuality: QUALITY,
      useWebWorker: true,
      alwaysKeepResolution: false,
      fileType: keepPng ? "image/png" : "image/jpeg",
    });
    if (blob.size >= original.size && !big) return { file: original };
    const ext = keepPng ? "png" : "jpg";
    const file = new File([blob], original.name.replace(/\.\w+$/, "") + "." + ext, { type: keepPng ? "image/png" : "image/jpeg" });
    return { file, note: `Imagen optimizada: ${fmtMB(original.size)} → ${fmtMB(file.size)}` };
  } catch {
    return { file: original };
  }
}
