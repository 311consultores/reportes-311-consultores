// Contenido nuevo de los manuales (Evolutivo 36): tablas unificadas y vistas guardadas.
const bloques = [
  { t: "p", x: "Todas las listas del portal (reportes, facturas, documentos, registros, usuarios, log, finanzas y desempeño) se comportan igual y tienen las mismas herramientas." },
  { t: "h3", x: "Lectura más cómoda" },
  { t: "bullets", x: [
    "El <b>encabezado</b> de la tabla se queda fijo arriba al bajar por una lista larga.",
    "El texto muy largo se corta con <b>«…»</b>; pasa el cursor sobre la celda para leerlo completo.",
    "En <b>celular</b> las filas se ven como <b>tarjetas</b>: el dato principal arriba y cada dato con su nombre, en lugar de una tabla que se corta de lado.",
  ] },
  { t: "h3", x: "Barra de herramientas de las listas" },
  { t: "table", head: ["Botón", "Para qué sirve"], rows: [
    ["Columnas", "Marca u oculta las columnas que no uses. Siempre queda al menos una visible. «Mostrar todas» las regresa. Se recuerda por pantalla en tu navegador."],
    ["Compacto", "Reduce el espacio entre filas para ver más renglones. Se recuerda."],
    ["Vistas", "Guarda los filtros que tienes puestos con un nombre (por ejemplo «Vencidas de este mes») y ábrelos con un clic. Son <b>personales</b>: solo tú las ves, en cualquier dispositivo. Cada pantalla admite hasta 20."],
  ] },
  { t: "bullets", x: [
    "Junto a los botones aparece el <b>conteo</b> de resultados.",
    "Los <b>filtros activos</b> se muestran como etiquetas (por ejemplo «Estado: Vencida ✕»). Pulsa la ✕ para quitar uno o <b>Limpiar todo</b>.",
    "Si no hay resultados, el portal lo avisa y te deja quitar los filtros desde ahí.",
    "Para guardar una vista primero aplica algún filtro; el botón «+ Guardar filtros actuales» se activa solo entonces.",
  ] },
];

export function aplicarE36(secciones) {
  const i = secciones.findIndex((s) => s.id === "faq");
  secciones.splice(i < 0 ? secciones.length : i, 0, { id: "tablas-vistas", titulo: "Listas: columnas, compacto y vistas guardadas", bloques });
}
