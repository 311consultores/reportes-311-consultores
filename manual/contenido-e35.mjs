// Contenido nuevo de los manuales (Evolutivo 35): buscador global, menú, migas de pan y barra inferior en celular.
const bloques = (perfil) => [
  { t: "h3", x: "Buscador global (⌘K)" },
  { t: "bullets", x: [
    "Se abre con <b>⌘K</b> (en Windows, <b>Ctrl + K</b>) o con el botón <b>Buscar</b> de arriba a la derecha. En celular es la <b>lupa</b> del encabezado.",
    perfil === "cliente"
      ? "Busca solo en <b>tus</b> reportes, revisiones y facturas."
      : "Encuentra <b>reportes</b> (por folio, cliente o proyecto), <b>clientes</b>, <b>proyectos</b>, <b>tareas</b>, <b>revisiones</b> (también por su código de 4 números), <b>facturas</b> y <b>notas</b>, siempre limitado a lo que tu perfil puede ver.",
    "Sin escribir nada muestra <b>atajos</b>: «Nuevo reporte», «Ir a Facturas», etc. Muévete con las flechas, entra con <b>Enter</b> y cierra con <b>Esc</b>.",
    "Para buscar escribe al menos 2 letras.",
  ] },
  { t: "h3", x: "Menú y migas de pan" },
  { t: "bullets", x: [
    "Las opciones menos usadas están bajo <b>Más</b> dentro de su grupo (Las Retas, Registro de clientes, Documentos y Desempeño).",
    "Puedes tener <b>varios grupos abiertos</b> a la vez; el menú recuerda cuáles dejaste abiertos.",
    "El botón <b>«‹‹»</b> arriba del menú lo contrae a solo íconos en computadora (y «››» lo expande). Se recuerda tu elección. En ese modo no se ve el pie con tu nombre y «Cerrar sesión»: expande el menú para usarlos.",
    "En las pantallas internas aparecen <b>migas de pan</b> arriba (por ejemplo <b>Inicio › Reportes › 311CEM014</b>): un clic en un nivel te regresa a esa lista.",
  ] },
  { t: "h3", x: "Barra inferior en celular" },
  { t: "p", x: perfil === "cliente"
    ? "En celular hay una barra fija abajo con <b>Inicio, Reportes, Revisiones y Facturas</b>, y <b>Más</b> abre el menú completo."
    : perfil === "project"
      ? "En celular hay una barra fija abajo con <b>Inicio, Tareas, Revisiones y Notas</b>, y <b>Más</b> abre el menú completo."
      : "En celular hay una barra fija abajo con <b>Inicio, Reportes, Tareas y Revisiones</b>, y <b>Más</b> abre el menú completo. Los <b>globitos rojos</b> muestran lo pendiente; en «Más» se suman los pendientes de las opciones que no están en la barra." },
];

export function aplicarE35(secciones, perfil) {
  const i = secciones.findIndex((s) => s.id === "faq");
  secciones.splice(i < 0 ? secciones.length : i, 0, { id: "buscador-navegacion", titulo: "Buscador, menú y barra inferior", bloques: bloques(perfil) });
}
