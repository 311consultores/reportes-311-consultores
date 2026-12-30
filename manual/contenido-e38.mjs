// Contenido nuevo de los manuales (Evolutivo 38): accesibilidad y ayuda en cada pantalla.
const bloques = [
  { t: "h3", x: "Ayuda en cada pantalla" },
  { t: "bullets", x: [
    "Arriba a la derecha hay un botón <b>«?»</b>. Al pulsarlo explica para qué sirve la pantalla en la que estás, cómo se usa y trae un consejo.",
    "Desde ese mismo botón puedes <b>repetir el recorrido de bienvenida</b> y <b>descargar el manual</b> que corresponde a tu perfil en PDF.",
    "El <b>recorrido de bienvenida</b> aparece solo la primera vez que entras al Inicio y muestra tu menú, el buscador y la ayuda.",
    "Los pequeños <b>«?»</b> junto a un indicador (por ejemplo en Finanzas › Porcentajes y en Desempeño) explican qué significa; en celular se tocan.",
  ] },
  { t: "h3", x: "Accesibilidad" },
  { t: "bullets", x: [
    "<b>Texto grande:</b> en <i>Mi perfil › Apariencia</i> elige «Normal» o «Grande». Se aplica al instante y se guarda en tu cuenta.",
    "Los textos secundarios, enlaces y botones azules tienen mejor contraste, en modo claro y oscuro.",
    "Las ventanas emergentes se cierran con <b>Esc</b>, mantienen el foco dentro de ellas y, al cerrarse, regresan al botón que las abrió.",
    "En celular y tableta los botones y campos tienen una zona de toque más cómoda.",
    "Los mensajes de error dicen qué pasó y qué hacer.",
  ] },
];

export function aplicarE38(secciones) {
  const i = secciones.findIndex((s) => s.id === "faq");
  secciones.splice(i < 0 ? secciones.length : i, 0, { id: "ayuda-accesibilidad", titulo: "Ayuda en cada pantalla y accesibilidad", bloques });
}
