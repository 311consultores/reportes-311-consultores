// Contenido nuevo de los manuales (Evolutivo 24): etapa 2 del nuevo panel de Revisiones para clientes piloto.
// Cada manual llama a aplicarE24(secciones, perfil) al final.

export function aplicarE24(secciones) {
  const i = secciones.findIndex((s) => s.id === "revisiones-piloto");
  if (i < 0) return;
  const s = secciones[i];
  s.bloques.splice(s.bloques.length - 1, 0,
    { t: "h3", x: "Etapa 2: cómo revisa el cliente del piloto, publicación por publicación" },
    { t: "bullets", x: [
      "<b>Una publicación por pantalla</b>, con la vista de cómo se verá en <b>Facebook o Instagram</b> (texto, imágenes o video), selector de formato (<b>Cuadrado, Vertical, Historia</b>) y la fecha en que se publica.",
      "<b>Aprobar esta publicación</b> o <b>Pedir un cambio</b>: en computadora el panel está a la derecha; en celular, en una barra fija abajo. Al aprobar pasa sola a la siguiente que falta.",
      "<b>Deshacer</b>: tras aprobar hay <b>10 segundos</b> para arrepentirse. Si el cliente deshace la última aprobación de una revisión ya aprobada, la revisión vuelve a «Publicada» y <b>el equipo recibe un aviso</b>.",
      "Si aprueba una publicación con un cambio escrito sin enviar, el sistema pregunta <b>«¿Quitarlo y aprobar?»</b>.",
      "<b>Pedir cambios</b>: elige «Texto» o «Imagen o video». En un carrusel toca la imagen concreta (o «Todas las imágenes»); en un video puede usar <b>«Marcar este momento»</b> o escribir el segundo. Puede añadir varios con <b>«+ Otro cambio»</b>. Se guardan solos al escribir.",
      "<b>Terminar y enviar</b> (siempre arriba) abre <b>«Revisa y envía»</b>: lista de publicaciones con su estado y <b>«Revisar →»</b>. El envío se habilita solo cuando ninguna falta; si todo está bien puede usar <b>«Aprobar las N publicaciones que faltan»</b> (pide confirmación).",
      "Pantallas finales: <b>«¡Recibimos tus cambios!»</b> (con 4 pasos de lo que sigue) y <b>«¡Revisión aprobada!»</b> (qué sigue y PDF).",
      "<b>Recorrido guiado</b> de 7 pasos que se muestra solo la primera vez; se puede saltar y volver a ver con el botón <b>«?» › «Ver el recorrido guiado de esta pantalla»</b>.",
    ] },
    { t: "note", k: "info", x: "El flujo interno del equipo no cambia. El «Antes / Ahora» de imágenes llegará en la etapa 3." },
  );
}
