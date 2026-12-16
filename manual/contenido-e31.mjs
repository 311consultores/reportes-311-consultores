// Contenido nuevo de los manuales (Evolutivo 31): medidas del arte de los anuncios (AD).
const bloques = [
  { t: "h3", x: "Las tres medidas del arte de un anuncio (AD)" },
  { t: "p", x: "Meta pide tres medidas para que un anuncio se vea bien en cada lugar. En un AD se sube el arte en cada una y la vista previa usa la que corresponde a cada ubicación:" },
  { t: "table", head: ["Medida", "Dónde se usa"], rows: [
    ["1:1 (1080 × 1080)", "Feed de Facebook y feed de Instagram. Es el arte principal y el que forma el carrusel."],
    ["9:16 (1080 × 1920)", "Historias y Reels."],
    ["1200 × 628", "Columna derecha de Facebook."],
  ] },
  { t: "bullets", x: [
    "El arte <b>1:1</b> se sube donde siempre. Las medidas <b>9:16</b> y <b>1200 × 628</b> se suben en el recuadro «Otras medidas del anuncio» (solo aparece cuando el tipo es AD, así que elige el tipo antes de subir).",
    "Cada medida puede ser <b>imagen o video</b>. Las dos medidas adicionales son opcionales y no impiden publicar.",
    "Al subir una <b>imagen</b>, el sistema revisa que tenga la proporción de su medida (con un margen del 2 %) y la rechaza si no; el mensaje dice qué medida detectó. Los videos no se pueden revisar: confirma tú su medida.",
    "Si falta una medida, esa ubicación de la vista previa muestra «Falta el arte 9:16» (o la que sea).",
    "Los AD que ya existían conservan su arte como 1:1.",
  ] },
  { t: "h3", x: "Cambios pedidos por el cliente en un AD" },
  { t: "bullets", x: [
    "El cliente ve las tres versiones y, al pedir un cambio de arte, indica <b>sobre cuál medida</b> es. Esa medida se muestra en el monitor, en la tarea de ajustes y en el PDF.",
    "En el monitor, al subir arte nuevo se elige la medida y se sube <b>solo la que cambió</b>; las demás conservan su arte.",
    "El PDF incluye las miniaturas de las tres medidas de cada AD (los videos solo se mencionan).",
  ] },
];

export function aplicarE31(secciones) {
  const i = secciones.findIndex((s) => s.id === "faq");
  secciones.splice(i < 0 ? secciones.length : i, 0, { id: "medidas-anuncios", titulo: "Medidas del arte de los anuncios (AD)", bloques });
}
