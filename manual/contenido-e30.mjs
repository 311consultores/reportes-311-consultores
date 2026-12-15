// Contenido nuevo de los manuales (Evolutivo 30): vista previa de anuncios (AD) estilo Meta y tipo ÁLBUM.
const bloques = [
  { t: "h3", x: "Tipo ÁLBUM (antes CARRUSEL)" },
  { t: "p", x: "En una publicación normal, varias imágenes forman un <b>álbum</b> en Facebook y un <b>carrusel</b> en Instagram. El tipo ahora se llama <b>ÁLBUM</b> y la vista previa lo muestra según la red:" },
  { t: "bullets", x: [
    "<b>Facebook:</b> mosaico de fotos (2, 3, 4 o hasta 5 con «+N» si hay más) y el encabezado «agregó N fotos nuevas al álbum».",
    "<b>Instagram:</b> carrusel deslizable con la etiqueta «Carrusel» y «Imagen 1 de N».",
    "Los comentarios del cliente sobre una imagen siguen usando «Imagen N».",
  ] },
  { t: "h3", x: "Vista previa de anuncios (tipo AD)" },
  { t: "p", x: "Cuando el tipo de la publicación es <b>AD</b>, la vista previa imita el Administrador de anuncios de Meta en lugar de un post normal. Se elige la ubicación:" },
  { t: "bullets", x: [
    "<b>Feed de Facebook:</b> «Publicidad», texto principal y, debajo del arte, la tarjeta con dominio, título, descripción y botón.",
    "<b>Feed de Instagram:</b> «Publicidad» y la barra azul del botón al pie del arte.",
    "<b>Historias y Reels:</b> pantalla vertical con el botón en la parte de abajo.",
    "<b>Columna derecha:</b> solo arte, título y dominio.",
  ] },
  { t: "p", x: "Al armar un AD aparece el recuadro <b>Datos del anuncio</b> con título, descripción, botón (Más información, Comprar ahora, Enviar mensaje, Registrarse, Reservar, Descargar, Contactar) y dominio de destino. Todos son opcionales: si faltan, la vista previa muestra textos de ejemplo <i>en cursiva</i> y, sin dominio, usa el nombre del cliente. Si el AD tiene varias imágenes, cada tarjeta del carrusel lleva su propio título y botón." },
  { t: "bullets", x: [
    "El cliente ve la misma vista de anuncio en su revisión; el PDF incluye los datos del anuncio como texto.",
    "Los datos del anuncio se editan mientras la revisión es borrador.",
    "Es una simulación referencial: el aspecto final depende de Meta y del dispositivo.",
    "La <b>Subida rápida</b> se eliminó del armado.",
  ] },
];

export function aplicarE30(secciones) {
  const i = secciones.findIndex((s) => s.id === "faq");
  secciones.splice(i < 0 ? secciones.length : i, 0, { id: "anuncios-y-albumes", titulo: "Anuncios (AD) y álbumes en la vista previa", bloques });
}
