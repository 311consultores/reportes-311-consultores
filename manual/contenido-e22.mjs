// Contenido nuevo de los manuales (Evolutivo 22): vista «Programadas» y «Cargar tareas en lote» desde Excel o CSV.
// (La nómina con bonos y pendientes y los ingresos directos en más cajas están en contenido-e20.mjs.)
// Cada manual llama a aplicarE22(secciones, perfil) al final. Bloques: ver build.mjs.

const find = (secciones, id) => secciones.find((s) => s.id === id);
const insertAfter = (secciones, id, ...news) => {
  const i = secciones.findIndex((s) => s.id === id);
  if (i < 0) throw new Error("No se encontró la sección " + id);
  secciones.splice(i + 1, 0, ...news);
};

const tareasE22 = {
  id: "tareas-e22",
  titulo: "Tareas programadas y tareas en lote",
  bloques: [
    { t: "note", k: "info", x: "Esta sección no lleva imágenes todavía: describe las pantallas con sus nombres exactos para que las ubiques en el portal." },

    { t: "h3", x: "La vista «Programadas»" },
    { t: "p", x: "Una tarea <b>programada</b> es la que todavía no aparece para la persona asignada: tú le pusiste una fecha y hora de aparición. Ya no se queda en el tablero: tiene su propia vista, la tercera del selector de arriba, junto a <b>Tablero</b> y <b>Calendario</b>, con un contador: <b>Programadas (12)</b>. Solo la ven ADMINISTRADOR, EDITOR y PROJECT 311; el TEAM 311 nunca ve las programadas." },
    { t: "bullets", x: [
      "Es un <b>calendario de 30 días</b> desde hoy. Cada tarea está en el día en que <b>va a aparecer</b> (no en el de su entrega). Con <b>Siguientes</b> y <b>Anteriores</b> avanzas de 30 en 30 días; <b>Hoy</b> regresa al inicio.",
      "Cada día muestra las primeras <b>3 tareas</b>; si hay más, presiona <b>«+N más»</b> para ver la lista completa de ese día.",
      "Para <b>cambiar la fecha de aparición</b>, arrastra la tarea a otro día. Conserva la hora, y el portal no te deja pasarla de su fecha de entrega ni a un momento que ya pasó.",
      "Haz clic en una tarea para abrir su ventana de siempre (detalle y edición). Los <b>filtros</b> (persona, cliente, proyecto, área) y el buscador también funcionan en esta vista.",
      "En el celular, los 30 días se muestran como una <b>lista agrupada por día</b>.",
      "Cuando llega la fecha, la tarea <b>aparece sola en PENDIENTE</b> y sale de «Programadas». Si a una persona le aparecen varias tareas a la vez, recibe <b>un solo aviso resumen</b> en lugar de un correo por tarea.",
      "Las programadas <b>ya no salen</b> en el Tablero ni en el Calendario de entregas.",
    ] },

    { t: "h3", x: "Cargar tareas en lote (desde Excel o CSV)" },
    { t: "p", x: "Cuando tengas el plan de trabajo de un proyecto completo, puedes crear <b>todas sus tareas de una vez</b> subiendo un archivo. El botón <b>Cargar tareas en lote</b> está junto a «Nueva tarea» y lo ven ADMINISTRADOR, EDITOR y PROJECT 311. Acepta <b>.xlsx</b>, <b>.xls</b> y <b>.csv</b>, con un máximo de <b>100 tareas</b> y 2 MB por archivo." },
    { t: "table", head: ["Columna", "Qué lleva"], rows: [
      ["CLIENTE · PROYECTO · ÁREA", "Nombres tal como están en el portal (sin importar mayúsculas ni tildes: «diseño» = «DISEÑO»)."],
      ["ASIGNADO A", "Una o varias personas separadas por <b>coma o punto y coma</b>, por <b>nombre</b> o por <b>correo</b>."],
      ["NOMBRE DE LA TAREA", "Obligatorio."],
      ["FECHA Y HORA DE ENTREGA", "«2026-12-15 18:00» o «15/12/2026 18:00» (también las fechas de Excel). Si trae solo la fecha, se usan las <b>18:00</b>."],
      ["DESCRIPCIÓN", "Texto libre."],
      ["RECURSO 1 a RECURSO 5", "Un enlace (el título será «Recurso 1», «Recurso 2»…) o «<b>Título | enlace</b>»."],
    ] },
    { t: "steps", x: [
      "Presiona <b>Cargar tareas en lote</b>.",
      "Presiona <b>Descargar plantilla</b>: es un Excel con las 12 columnas, una fila de ejemplo (se excluye sola) y una hoja <b>Catálogo</b> con los nombres exactos de clientes, proyectos, áreas y personas activas, tal como están hoy en el portal.",
      "Para que <b>Claude</b> te entregue el archivo ya listo, presiona <b>Texto para pegarle a Claude</b>, copia el texto y pégalo junto con el plan de trabajo (y adjúntale la plantilla). Claude te devuelve un Excel con las columnas correctas.",
      "Arrastra el archivo a la ventana (o presiona <b>Elegir archivo</b>). Se lee en tu navegador y <b>no se guarda</b> en el servidor.",
      "Revisa la <b>vista previa</b>: cada tarea es una tarjeta editable con selectores de <b>Cliente</b>, <b>Proyecto</b> (solo los del cliente elegido), <b>Área</b> y <b>Asignado a</b>. Lo que no coincidió con el portal queda <b>vacío y en rojo</b> para que lo elijas; abajo de la tarjeta verás lo que decía el archivo.",
      "Arriba elige dónde <b>nacen</b> las tareas: <b>PENDIENTE</b> o <b>BORRADORES</b>.",
      "Si quieres que aparezcan después, activa <b>Programar</b> en cada tarea y elige la fecha (la hora por defecto es 8:00), o usa <b>Programar las seleccionadas</b> para aplicar la misma fecha a todas. Los borradores no se programan.",
      "Presiona <b>Importar N tareas</b>.",
    ] },
    { t: "bullets", x: [
      "En la vista previa puedes <b>editar cualquier campo</b>, <b>excluir</b> una fila con su casilla, <b>eliminarla</b> y usar <b>Excluir las filas con errores</b>. Solo se importan las filas <b>correctas</b>; las que tienen errores se quedan fuera y se te dice por qué.",
      "Si ya existe una tarea con el mismo nombre en ese proyecto, la fila muestra un <b>aviso</b> (no bloquea).",
      "El portal <b>nunca crea</b> clientes, proyectos, áreas ni personas nuevas: solo elige entre los que ya existen.",
      "Las tareas del lote no llevan subtareas. En su historial queda la nota «Creada en lote».",
      "Si nacen en PENDIENTE, cada persona recibe <b>un solo aviso resumen</b> («Tienes 7 tareas nuevas») por la campanita, el navegador y el correo; las programadas avisan cuando aparecen.",
    ] },
    { t: "note", k: "tip", x: "Si acabas de crear o reasignar áreas, usuarios o clientes, <b>recarga la pantalla de Tareas</b> antes de descargar la plantilla: la hoja «Catálogo» se arma con los datos que tenía la pantalla al cargar." },
  ],
};

export function aplicarE22(secciones, perfil) {
  insertAfter(secciones, "tablero-e21", tareasE22);
  const res = find(secciones, "resumen")?.bloques.find((b) => b.t === "table");
  if (res && perfil !== "editor") {
    res.rows.splice(res.rows.length - 1, 0,
      ["Ver las tareas que todavía no aparecen", "Tareas → vista <b>Programadas</b> (calendario de 30 días)."],
      ["Crear muchas tareas de una vez", "Tareas → <b>Cargar tareas en lote</b> → descargar plantilla, subir Excel o CSV, revisar la vista previa → Importar."],
    );
  }
  if (perfil === "admin" || perfil === "project") {
    const faq = find(secciones, "faq")?.bloques.find((b) => b.t === "faq");
    faq?.items.push(
      ["Programé una tarea y ya no la veo en el tablero.", "Es lo esperado: las tareas programadas están en la vista <b>Programadas</b> hasta que llega su fecha de aparición."],
      ["En la carga en lote una fila sale en rojo.", "Algún dato no coincidió con el portal (cliente, proyecto, área, persona o fecha). Elígelo en el selector de esa fila, o exclúyela y se importan las demás."],
    );
  }
}
