// Contenido nuevo de los manuales (Evolutivo 21): columna Borradores plegada, tablero a todo lo ancho, recursos en píldora azul,
// frase fija en cada tarea (consejo, noticia o chiste) y «Marcar como listo» en los comentarios.
// Cada manual llama a aplicarE21(secciones, perfil) al final (después de aplicarE20). Bloques: ver build.mjs.

const insertAfter = (secciones, id, ...news) => {
  const i = secciones.findIndex((s) => s.id === id);
  if (i < 0) throw new Error("No se encontró la sección " + id);
  secciones.splice(i + 1, 0, ...news);
};
const find = (secciones, id) => secciones.find((s) => s.id === id);

const tareasE21 = {
  id: "tablero-e21",
  titulo: "Tareas: Borradores plegados, comentarios «listo» y frase de la tarea",
  bloques: [
    { t: "note", k: "info", x: "Esta sección no lleva imágenes todavía: describe las pantallas con sus nombres exactos para que las ubiques en el portal." },

    { t: "h3", x: "La columna Borradores viene plegada" },
    { t: "p", x: "Para dar más espacio a las demás columnas, <b>✏️ BORRADORES</b> aparece <b>plegada</b>: una franja angosta a la izquierda con el título en <b>vertical</b> y un <b>círculo azul</b> con el número de borradores que hay (también se muestra en <b>0</b> cuando no hay ninguno)." },
    { t: "bullets", x: [
      "Haz clic en la franja para <b>desplegar</b> la columna completa. Para volver a plegarla, usa el icono de las dos flechas «<b>«</b>» en el encabezado de la columna.",
      "El navegador <b>recuerda</b> si la dejaste desplegada o plegada, así que no cambia al recargar la página.",
      "Puedes <b>arrastrar una tarjeta sobre la franja</b> para mandarla a Borradores sin desplegarla.",
      "Solo se pliega Borradores: las demás columnas siempre están a la vista. Quien no es ADMINISTRADOR, EDITOR o PROJECT 311 no ve esta columna.",
    ] },

    { t: "h3", x: "Tablero más aprovechado" },
    { t: "p", x: "En la vista <b>Tablero</b> las columnas están <b>más juntas</b> (solo 5 píxeles entre una y otra) y <b>ocupan casi todo el ancho</b> de la pantalla, con márgenes laterales mínimos. El Calendario y las demás páginas se ven igual que antes." },

    { t: "h3", x: "Recursos en forma de píldora azul" },
    { t: "p", x: "Dentro de una tarea, los <b>recursos</b> (los enlaces de Drive u otros) se muestran como una <b>píldora azul claro</b> con letras azul fuerte y el icono de enlace externo. Haz clic en la píldora para abrir el recurso en otra pestaña." },

    { t: "h3", x: "«Marcar como listo» en los comentarios" },
    { t: "p", x: "En el recuadro de <b>Comentarios</b> de una tarea, cada comentario nuevo trae una píldora azul <b>Marcar como listo</b>. Sirve para que la persona a quien se le pidió algo avise que <b>ya lo realizó</b>, sin tener que escribir otro mensaje." },
    { t: "steps", x: [
      "Abre la tarea y ve a <b>Comentarios</b>.",
      "En el comentario con la solicitud, presiona <b>Marcar como listo</b>.",
      "El comentario muestra una píldora verde: <b>✔ Listo por [nombre] · fecha y hora</b>.",
      "Quien escribió el comentario recibe un aviso en la campanita y en la notificación del navegador (no se manda correo).",
    ] },
    { t: "bullets", x: [
      "El botón lo ve y lo puede usar <b>cualquier persona de la tarea que no escribió ese comentario</b>. En tus propios comentarios no aparece.",
      "Si te equivocas, la <b>misma persona que lo marcó</b> puede presionar <b>Deshacer</b>. Nadie más puede deshacerlo.",
      "Solo los comentarios <b>nuevos</b> (escritos después de esta actualización) llevan el botón; los anteriores se quedan como estaban.",
    ] },

    { t: "h3", x: "La frase de cada tarea: consejo, noticia o chiste" },
    { t: "p", x: "En el recuadro naranja del lado derecho de la tarea ya no hay frases al azar de oficina. Ahora, la <b>primera vez</b> que alguien abre la tarea se le asigna una de estas tres categorías, con la misma probabilidad (un tercio cada una), y <b>se queda así para siempre</b>: no cambia cada vez que se abre." },
    { t: "table", head: ["Etiqueta", "Qué contiene"], rows: [
      ["💆 Consejo anti-estrés", "Un consejo breve para reducir el estrés en el trabajo."],
      ["📰 Noticia de diseño, IA y tecnología", "Un titular real, en español, de un medio especializado. Haz clic para leer la nota completa en otra pestaña."],
      ["😂 Chiste godínez", "Un chiste de oficina, siempre apto para el trabajo."],
    ] },
    { t: "note", k: "info", x: "Las noticias se leen de internet y se guardan en el servidor por varias horas, para no cargar el sistema. Si en ese momento no se pueden leer, la tarea recibe un consejo o un chiste en su lugar y no se muestra ningún error." },
  ],
};

export function aplicarE21(secciones, perfil) {
  insertAfter(secciones, "tablero-e20", tareasE21);

  if (perfil === "project") {
    const res = find(secciones, "resumen")?.bloques.find((b) => b.t === "table");
    res?.rows.splice(res.rows.length - 1, 0,
      ["Desplegar o plegar los borradores", "Clic en la franja <b>BORRADORES</b> (o en las flechas del encabezado)."],
      ["Avisar que hice lo que me pidieron", "Abrir la tarea → en el comentario, <b>Marcar como listo</b>."],
    );
  }
  if (perfil === "admin") {
    const res = find(secciones, "resumen")?.bloques.find((b) => b.t === "table");
    res?.rows.splice(res.rows.length - 1, 0, ["Marcar un comentario como listo", "Abrir la tarea → Comentarios → <b>Marcar como listo</b>."]);
  }
}
