// Contenido nuevo de los manuales (Evolutivos 32, 33 y 34): Inicio, Facturas, menú, Notas y optimización de imágenes.
const inicio = [
  { t: "p", x: "La primera opción del menú es <b>Inicio</b>. Al entrar al portal ves un saludo y lo que necesita tu atención hoy; cada perfil ve cosas distintas:" },
  { t: "table", head: ["Perfil", "Qué muestra Inicio"], rows: [
    ["ADMINISTRADOR", "Por cobrar, vencido, revisiones esperando al cliente y «Por aprobar» (eliminaciones, reembolsos y tareas por revisar); tareas próximas, revisiones, reportes en proceso y facturas vencidas."],
    ["EDITOR", "Mis tareas de hoy y vencidas, reportes en proceso, revisiones con ajustes, y las listas correspondientes."],
    ["TEAM 311", "Sus tareas de hoy y vencidas, los ajustes de revisión por hacer y los reportes en proceso."],
    ["PROJECT 311", "Tareas por revisar y vencidas, ajustes de revisión por hacer y revisiones esperando al cliente."],
    ["CLIENTE", "Revisiones por aprobar, reportes disponibles y saldo pendiente o vencido."],
  ] },
  { t: "bullets", x: [
    "Cada número es un <b>acceso directo</b>: al pulsarlo se abre la pantalla correspondiente.",
    "Arriba a la derecha están los botones de acceso rápido (nuevo reporte, nueva tarea, revisiones, facturas y notas, según tu perfil).",
    "La lista de reportes que antes era la pantalla de inicio ahora está en <b>Operación › Reportes</b>.",
  ] },
];
const menu = [
  { t: "h3", x: "Cambios en el menú y en las Notas" },
  { t: "bullets", x: [
    "El antiguo «Baúl» ahora se llama <b>Notas</b>; funciona igual y tus notas se conservan. Los enlaces guardados del Baúl siguen funcionando.",
    "<b>Novedades</b> está al final de <b>Configuración</b> (para Administrador y Editor). Un puntito azul avisa cuando hay novedades sin leer.",
    "Se eliminó el módulo «Campañas Meta».",
  ] },
];
const facturas = [
  { t: "h3", x: "Facturas más fáciles de leer" },
  { t: "bullets", x: [
    "El <b>estatus</b> es una etiqueta del tamaño de su texto; al pulsarla se abre la lista de opciones.",
    "La <b>fecha de envío</b> va en dos líneas: la fecha arriba y la hora abajo (igual en Documentos y en Registro de clientes).",
    "<b>Abonado</b> y <b>Saldo</b> son una sola columna: el saldo y, debajo en pequeño, «Abonado $…» cuando hay abonos.",
    "Cada indicador de arriba (Facturado, Cobrado, Pendiente por cobrar y Vencido) tiene un <b>«?»</b> que explica qué mide.",
  ] },
];
const imagenes = [
  { t: "h3", x: "Imágenes más livianas en Revisiones" },
  { t: "bullets", x: [
    "Al subir imágenes a una revisión, el portal las <b>optimiza</b> solo antes de subirlas (máximo 2160 px por lado, misma proporción y buena calidad). Los PNG con transparencia se conservan.",
    "Si subes un <b>video de más de 30 MB</b>, aparece un aviso para que lo exportes más liviano.",
  ] },
];
const almacenamiento = [
  { t: "h3", x: "Almacenamiento (solo ADMINISTRADOR)" },
  { t: "p", x: "En <b>Configuración › Almacenamiento</b> ves cuánto ocupa cada módulo, el espacio libre del disco y las revisiones más pesadas." },
  { t: "bullets", x: [
    "En una revisión <b>ya aprobada</b> puedes borrar las <b>versiones anteriores del arte</b> para liberar espacio. Siempre se pide un <b>motivo</b> y queda registrado en el Log.",
    "No se puede deshacer: la versión vigente del arte se conserva.",
  ] },
];

export function aplicarE34(secciones, perfil) {
  const bloques = [
    { t: "h3", x: "Inicio" }, ...inicio,
    ...menu,
    ...(perfil === "project" ? [] : facturas),
    ...(perfil === "project" ? [] : imagenes),
    ...(perfil === "admin" ? almacenamiento : []),
  ];
  const i = secciones.findIndex((s) => s.id === "faq");
  secciones.splice(i < 0 ? secciones.length : i, 0, { id: "inicio-novedades", titulo: "Inicio, menú y otras mejoras", bloques });
}
