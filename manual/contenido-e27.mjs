// Contenido nuevo de los manuales (Evolutivo 27): panel de Revisiones para el Content Manager.
const base = [
  { t: "p", x: "Es un panel nuevo de Revisiones pensado para quien arma las parrillas de publicaciones. Se activa <b>persona por persona</b> (el Administrador lo marca en Configuración). Quien no lo tiene activado sigue viendo el panel de siempre." },
  { t: "h3", x: "Tablero «Mi día»" },
  { t: "p", x: "Al entrar a <b>Revisiones</b> verás cuatro columnas, de izquierda a derecha, según lo que toca hacer:" },
  { t: "table", head: ["Columna", "Qué hay ahí"], rows: [
    ["Por terminar", "Borradores que aún no se publican al cliente. Indica si faltan detalles."],
    ["Esperando al cliente", "Revisiones publicadas. Verás «Ya empezó a revisar» o «Aún no la abre», y «Fecha vencida» si ya pasó el límite."],
    ["Cambios por hacer", "El cliente pidió ajustes. Muestra cuántos faltan por hacer."],
    ["Aprobadas", "Aprobadas en los últimos 30 días. Desde aquí puedes duplicar la revisión."],
  ] },
  { t: "bullets", x: [
    "La etiqueta <b>Te toca a ti</b> marca las revisiones donde tú atiendes los ajustes de copy o de arte.",
    "Si una revisión lleva <b>2 días o más sin respuesta</b>, aparece el botón <b>Recordar por WhatsApp</b>: abre WhatsApp con el mensaje ya escrito y tú eliges el chat del cliente.",
    "<b>Ver como lista</b> te lleva a la tabla de siempre.",
  ] },
  { t: "h3", x: "Armar una revisión" },
  { t: "bullets", x: [
    "<b>Vista previa en vivo:</b> al abrir una publicación, a la derecha ves cómo quedará en Facebook o Instagram (cuadrado, vertical o historia) mientras escribes.",
    "<b>Listo para publicar:</b> una lista te dice qué falta (copy, arte, tipo, fecha límite, correos y responsables) con un enlace para ir a corregirlo. El botón «Publicar al cliente» se habilita cuando todo está completo.",
    "<b>Subida rápida:</b> arrastra varias imágenes o videos de una vez; se crea una publicación por archivo (o un solo carrusel si marcas esa casilla).",
    "<b>Tipo sugerido:</b> según el arte se sugiere VIDEO, CARRUSEL o BANNER. Sigue siendo un campo que puedes cambiar.",
    "<b>Duplicar publicación:</b> el ícono de copiar copia texto, tipo y canales, sin arte ni fecha.",
    "<b>Duplicar revisión:</b> crea un borrador nuevo con los textos, tipos y canales; el arte y las fechas se capturan de nuevo y el cliente no recibe ningún aviso.",
    "<b>Aplicar a todas:</b> pon el mismo canal, fecha o tipo en todas las publicaciones de un jalón.",
  ] },
  { t: "h3", x: "Atender los cambios que pidió el cliente" },
  { t: "p", x: "Al <b>guardar el copy nuevo</b> o al <b>usar el arte nuevo</b>, los ajustes pedidos de ese tipo se marcan como hechos automáticamente. Cuando ya no quede ninguno, envía todo al cliente." },
  { t: "h3", x: "Avisos" },
  { t: "p", x: "La campanita te avisa cuando el cliente <b>empieza a revisar</b>, además de los avisos que ya existían (ajustes pedidos, revisión aprobada)." },
];
const admin = [
  { t: "h3", x: "Activar el panel por persona" },
  { t: "steps", x: [
    "Entra a <b>Configuración</b> → sección «Nuevo panel de Revisiones para el Content Manager (piloto)».",
    "Marca a las personas del equipo (Administrador, Editor, PROJECT 311 o TEAM 311) que lo usarán y pulsa <b>Guardar</b>.",
    "Para quitárselo a alguien, desmárcalo y guarda: vuelve a ver el panel de siempre.",
  ] },
];

export function aplicarE27(secciones, perfil) {
  const bloques = perfil === "admin" ? [...base, ...admin] : base;
  const i = secciones.findIndex((s) => s.id === "faq");
  secciones.splice(i < 0 ? secciones.length : i, 0, { id: "panel-content-manager", titulo: "Panel de Revisiones para el Content Manager", bloques });
}
