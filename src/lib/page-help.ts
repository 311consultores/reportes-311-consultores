/** Ayuda de cada pantalla (botón «?» arriba a la derecha). Texto en español de México, sin tecnicismos. */
export type PageHelp = { title: string; what: string; steps: string[]; tip?: string };

const H: Record<string, PageHelp> = {
  "/": {
    title: "Inicio",
    what: "Es tu punto de partida: resume lo que necesita tu atención hoy según tu perfil.",
    steps: ["Revisa los indicadores de arriba; al tocar uno se abre la pantalla con el detalle.", "Mira tus tareas próximas, revisiones y reportes en proceso.", "Usa los botones de acceso rápido para crear un reporte, una tarea o una revisión."],
    tip: "Para buscar cualquier cosa desde aquí, pulsa el buscador o las teclas ⌘K (Ctrl+K en Windows).",
  },
  "/reportes": {
    title: "Reportes",
    what: "Aquí viven los reportes de actividades que se entregan a cada cliente, con su folio y su estatus.",
    steps: ["Usa los filtros de estatus y el periodo para encontrar un reporte.", "Abre un reporte para capturar actividades, subir evidencias o ver su historial.", "Un reporte pasa por: En proceso → Terminado → Aprobado → Enviado. Si lo rechazan, regresa a quien lo capturó con un comentario."],
    tip: "Las actividades se guardan solas; verás «Guardado hace un momento» junto a cada una.",
  },
  "/reportes/nuevo": {
    title: "Nuevo reporte",
    what: "Crea el reporte de un periodo para un cliente y su proyecto.",
    steps: ["Elige el cliente y el proyecto (si no existe, créalo con «+ Crear proyecto»).", "Indica las fechas del periodo y quiénes participaron.", "Al crearlo se genera el folio y podrás capturar las actividades."],
  },
  "/tareas": {
    title: "Tareas",
    what: "Tablero del trabajo del equipo: cada tarjeta es una tarea con responsable, fecha de entrega y chat.",
    steps: ["Las columnas son Pendiente, En proceso, Para revisar y Terminada.", "Abre una tarea para ver subtareas, recursos, chat e historial.", "Cuando termines tu parte, pásala a «Para revisar»; quien gestiona las tareas la acepta o la devuelve.", "Cambia entre Tablero, Calendario y Programadas con los botones de arriba."],
    tip: "Las fechas de entrega vencidas se marcan en rojo.",
  },
  "/revisiones": {
    title: "Revisiones",
    what: "Aquí se arman las publicaciones de redes y los clientes las aprueban o piden cambios.",
    steps: ["«Mi día» muestra lo que toca atender hoy.", "Abre una revisión para armar las publicaciones (texto, imagen o video) y ver cómo se verán.", "Al publicarla, el cliente recibe un correo con su código y su enlace.", "Cuando el cliente pide ajustes, se crea una tarea automática con un punto por cada comentario."],
    tip: "El código de 4 números de cada revisión se puede copiar o cambiar dentro de ella.",
  },
  "/notas": {
    title: "Notas",
    what: "Tus notas personales: texto o listas, con colores, etiquetas y recordatorios.",
    steps: ["Crea una nota y elige su color; puedes fijarla arriba.", "Compártela con personas concretas si quieres que la vean o la editen.", "Al archivar o enviar a la papelera aparece «Deshacer» unos segundos; la papelera guarda 30 días."],
    tip: "Nadie más puede ver tus notas, ni el Administrador, salvo las que tú compartas.",
  },
  "/facturas": {
    title: "Facturas y recibos",
    what: "Control de lo que se factura, se cobra y está vencido.",
    steps: ["Los indicadores de arriba resumen Facturado, Cobrado, Pendiente por cobrar y Vencido (toca el «?» de cada uno).", "Cambia el estatus con la etiqueta de cada fila: Enviada, Pagada o Cancelada. «Vencida» se marca sola.", "Abre una factura para ver sus archivos, abonos e historial."],
    tip: "Solo el Administrador marca una factura como pagada o registra abonos.",
  },
  "/documentos": {
    title: "Documentos",
    what: "Genera recibos de pago, acuerdos de confidencialidad y contratos con la imagen de 311.",
    steps: ["Elige el tipo de documento y llena los datos.", "Revisa la vista previa; descárgalo en PDF o Word, o envíalo por correo.", "El historial guarda lo que ya se generó o envió."],
    tip: "Antes de usarlos por primera vez, el Administrador debe llenar los datos de la empresa en Documentos › Configuración.",
  },
  "/clientes": {
    title: "Clientes y proyectos",
    what: "Catálogo de clientes con sus datos de contacto y sus proyectos.",
    steps: ["Cada tarjeta es un cliente; ábrela para ver sus proyectos y datos.", "Agrega proyectos con sus correos de contacto.", "Si un cliente está duplicado, usa «Fusionar con otro cliente»."],
    tip: "El prefijo del folio de cada cliente es único y no se repite.",
  },
  "/registros": {
    title: "Registro de clientes",
    what: "Solicitudes de alta que llegan desde el formulario público de clientes nuevos.",
    steps: ["Revisa los datos fiscales y la constancia que envió la persona.", "Si coincide con un cliente existente, el portal te avisa.", "Al aprobarlo se crea el cliente en el catálogo."],
  },
  "/finanzas": {
    title: "Finanzas",
    what: "Dónde está el dinero de la empresa: cajas, gastos, movimientos, nómina y préstamos (solo Administrador).",
    steps: ["Cada tarjeta de caja abre su historial.", "Cuando una factura se marca pagada, su dinero se reparte solo entre las cajas según los porcentajes.", "En Nómina se programa y se paga cada semana."],
    tip: "Revisa los porcentajes en la pestaña Porcentajes antes de capturar cobros nuevos.",
  },
  "/desempeno": {
    title: "Desempeño",
    what: "Mide el trabajo del equipo con los datos de las tareas (solo Administrador).",
    steps: ["Filtra por periodo, persona, cliente o área.", "Toca el nombre de una persona para ver su ficha individual.", "El color verde, ámbar o rojo compara contra la meta que tú configuras."],
    tip: "Cada indicador tiene un «?» que explica cómo se calcula.",
  },
  "/reembolsos": {
    title: "Reembolsos",
    what: "Solicitudes de devolución de gastos que el equipo pagó de su bolsa.",
    steps: ["Quien gastó captura el concepto, el monto y, si lo tiene, el comprobante.", "El Administrador aprueba o rechaza (con motivo) y paga desde una caja.", "Cada cambio de estatus avisa a la persona."],
  },
  "/usuarios": {
    title: "Usuarios",
    what: "Alta y edición de las personas que usan el portal y de sus roles.",
    steps: ["Usa las pestañas para ver cada rol.", "Edita foto, correo, áreas y proyectos asignados.", "Si una persona ya tiene historial no se elimina: se desactiva."],
  },
  "/configuracion": {
    title: "Configuración general",
    what: "Ajustes de la empresa: logo, áreas, avisos y pilotos.",
    steps: ["Cada tarjeta guarda su propio ajuste.", "Los cambios aplican de inmediato para todo el equipo."],
  },
  "/eliminaciones": {
    title: "Log",
    what: "Solicitudes por autorizar (eliminar o editar) y el historial de lo que se eliminó o se fusionó.",
    steps: ["Revisa cada solicitud y su motivo.", "Aprueba o rechaza; queda registrado quién decidió y cuándo."],
  },
  "/almacenamiento": {
    title: "Almacenamiento",
    what: "Cuánto espacio ocupa cada módulo y cuánto queda en el disco.",
    steps: ["Revisa qué módulo pesa más.", "En revisiones aprobadas puedes borrar las versiones anteriores del arte para liberar espacio (con motivo)."],
  },
  "/aplicacion": {
    title: "App y avisos",
    what: "Instala el portal como app en tu celular y elige qué avisos recibes.",
    steps: ["Sigue las instrucciones de tu dispositivo para instalar la app.", "Activa las notificaciones del navegador en cada dispositivo donde las quieras."],
  },
  "/novedades": {
    title: "Novedades",
    what: "Lista de los cambios y mejoras que se han hecho al portal.",
    steps: ["Lo más reciente aparece arriba; un punto azul en el menú indica que hay algo nuevo."],
  },
  "/perfil": {
    title: "Mi perfil",
    what: "Tus datos personales y la apariencia del portal.",
    steps: ["Cambia tu foto, cumpleaños y teléfono.", "En Apariencia elige texto normal o grande; se guarda en tu cuenta."],
  },
  "/retas": {
    title: "Las Retas",
    what: "Un juego para el descanso, con ranking del mes y de siempre. No afecta tu desempeño.",
    steps: ["Salta con espacio o ↑ y agáchate con ↓ (en celular, con los botones)."],
  },
};

/** Busca la ayuda de la ruta más específica: /reportes/abc → /reportes. */
export function helpFor(path: string): PageHelp | null {
  if (H[path]) return H[path];
  const parts = path.split("/").filter(Boolean);
  while (parts.length) {
    const p = "/" + parts.join("/");
    if (H[p]) return H[p];
    parts.pop();
  }
  return null;
}
