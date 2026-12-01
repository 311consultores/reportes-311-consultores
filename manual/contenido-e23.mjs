// Contenido nuevo de los manuales (Evolutivo 23): piloto del nuevo diseño del panel de Revisiones para clientes (etapa 1).
// Cada manual llama a aplicarE23(secciones, perfil) al final. Bloques: ver build.mjs.

const find = (secciones, id) => secciones.find((s) => s.id === id);

const piloto = (perfil) => ({
  id: "revisiones-piloto",
  titulo: "Nuevo diseño de Revisiones para clientes (piloto)",
  bloques: [
    { t: "p", x: "Estamos mejorando la experiencia de los <b>clientes</b> en el panel de Revisiones para que sea más sencilla de entender. La primera etapa se prueba con <b>clientes piloto</b>: solo ven lo nuevo los clientes que tengan activado el interruptor; <b>todos los demás ven el panel igual que siempre</b>." },
    { t: "note", k: "info", x: "Esta sección no lleva imágenes todavía: describe las pantallas con sus nombres exactos para que las ubiques en el portal." },
    { t: "h3", x: "Qué ve el cliente del piloto" },
    { t: "bullets", x: [
      "<b>«Mis revisiones»</b> en lugar de las pestañas: una tarjeta grande con la revisión que le toca, su <b>fecha límite</b> en palabras («quedan 3 días»), el <b>tiempo estimado</b> («≈ 6 minutos», 1 minuto por publicación con mínimo de 2) y un solo botón: <b>Empezar</b>, <b>Continuar</b>, <b>Ver mis cambios</b>, <b>Ver avance</b> o <b>Ver revisión</b>.",
      "Estados en palabras claras: <b>Falta tu respuesta</b>, <b>Estamos haciendo tus cambios</b>, <b>Ya hicimos tus cambios</b> y <b>Aprobada</b>.",
      "<b>Vocabulario de cliente</b>: «publicación» en lugar de slide, «texto» en lugar de copy, «imagen o video» en lugar de arte, «cambios» en lugar de ajustes y «segunda revisión» en lugar de ronda 2.",
      "En el visor, una <b>barra de avance</b> («Publicación 3 de 6 · 2 aprobadas») cuyos segmentos se pueden tocar: verde = aprobada, naranja = pediste cambios.",
      "Una <b>guía de 3 pasos</b> la primera vez (se puede cerrar y el navegador recuerda que ya se cerró), un botón <b>«?»</b> siempre disponible y el botón <b>¿Dudas? Escríbenos</b> que abre WhatsApp.",
      "Mensajes más claros, por ejemplo «Te faltan 2 publicaciones por revisar: la 3 y la 5. Tócalas para verlas».",
      "<b>Correos nuevos</b>: «Tienes 6 publicaciones por revisar · responde antes del 12 nov», «Ya hicimos tus cambios» y un recordatorio con palabras del cliente.",
      "Al <b>iniciar sesión</b>, si tiene una revisión pendiente, entra directo a «Mis revisiones».",
    ] },
    { t: "h3", x: "Cómo activar o desactivar el piloto para un cliente" },
    { t: "steps", x: [
      "Entra a <b>Clientes y proyectos</b> (lo hacen ADMINISTRADOR y EDITOR; PROJECT 311 solo consulta).",
      "En la tarjeta del cliente presiona el icono de <b>destellos ✨</b> («Nuevo diseño de Revisiones (piloto)»).",
      "Marca <b>Usar el nuevo diseño de Revisiones</b> y presiona <b>Guardar</b>. La tarjeta muestra la etiqueta azul <b>Nuevo diseño de Revisiones</b>.",
      "Para volver al diseño de siempre, desmarca la casilla y guarda. Se aplica de inmediato y no se pierde ninguna información.",
    ] },
    ...(perfil === "admin" ? [
      { t: "h3", x: "El WhatsApp de ayuda (solo ADMINISTRADOR)" },
      { t: "p", x: "En <b>Configuración › WhatsApp para dudas de los clientes</b> escribe un <b>número de 10 dígitos</b> o el <b>enlace de un grupo</b> de WhatsApp y presiona <b>Guardar</b>. Con un número, el mensaje sale ya escrito («Hola, tengo una duda con mi revisión…»); con un grupo, solo se abre el grupo. Si lo dejas vacío, el botón «¿Dudas? Escríbenos» no se muestra." },
    ] : []),
    { t: "note", k: "tip", x: "Elige un cliente de confianza para probar y avísale. Cuando el piloto salga bien, se activa para los demás clientes. Lo que se publique y se apruebe sigue funcionando igual para el equipo: el flujo interno no cambia." },
  ],
});

export function aplicarE23(secciones, perfil) {
  const sec = piloto(perfil);
  const i = secciones.findIndex((s) => s.id === "revisiones");
  if (i >= 0) secciones.splice(i + 1, 0, sec);
  else {
    const f = secciones.findIndex((s) => s.id === "faq");
    secciones.splice(f < 0 ? secciones.length : f, 0, sec);
  }
  const res = find(secciones, "resumen")?.bloques.find((b) => b.t === "table");
  if (res && perfil !== "editor") {
    res.rows.splice(res.rows.length - 1, 0, ["Activar el nuevo diseño de Revisiones a un cliente", "Clientes y proyectos → tarjeta del cliente → icono ✨ → marcar la casilla → Guardar."]);
  }
}
