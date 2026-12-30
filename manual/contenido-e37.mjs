// Contenido nuevo de los manuales (Evolutivo 37): consistencia visual.
const bloques = [
  { t: "p", x: "Todo el portal usa ahora las mismas reglas de color, avisos y botones, para que se entienda igual en cualquier pantalla." },
  { t: "h3", x: "Colores de los estatus" },
  { t: "table", head: ["Color", "Qué significa", "Ejemplos"], rows: [
    ["Azul", "En proceso", "Reporte En proceso, revisión En ajustes"],
    ["Ámbar", "Pendiente o por revisar", "Reporte Terminado, factura Enviada, revisión Publicada"],
    ["Verde", "Terminado, aprobado o pagado", "Reporte Aprobado o Enviado, factura Pagada, revisión Aprobada"],
    ["Rojo", "Vencido o rechazado", "Factura Vencida, reporte Rechazado"],
    ["Gris", "Borrador o cancelado", "Revisión en borrador, factura Cancelada"],
  ] },
  { t: "h3", x: "Avisos, botones y ayudas" },
  { t: "bullets", x: [
    "Los avisos de «guardado» aparecen <b>flotando en la esquina</b> y se quitan solos; los <b>errores se quedan</b> hasta que los cierres.",
    "El botón azul lleno es solo para la acción principal; <b>Filtrar</b> y los botones de crear documentos son de contorno. Al aprobar, rechazar, activar o desactivar, el botón se desactiva mientras trabaja (no lo pulses dos veces).",
    "Mientras se abre una pantalla verás un <b>esqueleto de carga</b> en lugar de una pantalla en blanco.",
    "Si una lista no tiene datos, la pantalla te dice qué hacer.",
    "En los reportes, cada actividad muestra <b>«Guardado hace un momento»</b> o la hora del último guardado, y avisa si hubo un error.",
    "En Notas, al archivar o enviar a la papelera aparece <b>«Deshacer»</b> unos segundos.",
  ] },
];

export function aplicarE37(secciones) {
  const i = secciones.findIndex((s) => s.id === "faq");
  secciones.splice(i < 0 ? secciones.length : i, 0, { id: "consistencia", titulo: "Colores, avisos y botones: cómo leerlos", bloques });
}
