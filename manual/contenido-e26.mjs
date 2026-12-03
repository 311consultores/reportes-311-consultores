// Contenido nuevo de los manuales (Evolutivo 26): estatus de facturas como lista (Enviada, Pagada, Cancelada) y columnas ordenables.
// Cada manual llama a aplicarE26(secciones, perfil) al final.

const sort = { t: "note", k: "tip", x: "<b>Ordenar las listas:</b> en casi todas las tablas del portal puedes hacer clic en el <b>título de una columna</b> para ordenarla de menor a mayor; otro clic la ordena de mayor a menor (la flechita ↑ ↓ lo indica). En <b>Facturas y recibos</b> ordena todo el listado, no solo lo que ves en pantalla." };

const estatus = (perfil) => [
  { t: "h3", x: "Cambiar el estatus (lista desplegable)" },
  { t: "p", x: "El estatus de cada documento es ahora una <b>lista desplegable</b> (con una flechita) en la lista de facturas y en el detalle del documento. Estas son las opciones:" },
  { t: "table", head: ["Estatus", "Qué significa", "Quién lo cambia"], rows: [
    ["Enviada", "Ya se mandó al cliente y se espera el pago. Si pasó la fecha límite se muestra «Vencida» (sigue siendo Enviada, solo es un aviso).", "—"],
    ["Pagada", "El dinero ya entró. Se registra la cuenta y la fecha del cobro; el monto es siempre el <b>total del documento</b>.", "<b>Solo el Administrador</b>"],
    ["Cancelada", "El documento ya no cuenta: no es pendiente, ni vencido, ni ingreso, y deja de recibir recordatorios por correo.", "Administrador y Editor (si estaba Enviada). Si estaba Pagada, solo el Administrador."],
  ] },
  ...(perfil === "admin" ? [
    { t: "steps", x: [
      "<b>Registrar un cobro:</b> en la lista elige <b>Pagada</b> en un documento Enviado o Vencido. Se abre la ventana de cobro con el monto: elige la <b>cuenta receptora</b> y la <b>fecha en que entró el dinero</b> y confirma. El documento no cambia hasta que confirmas.",
      "<b>Cancelar un documento que no se ha pagado:</b> elige <b>Cancelada</b> y confirma. No pide motivo; queda en el historial.",
      "<b>Cancelar un documento que ya estaba Pagado</b> (por ejemplo, se registró por error): elige <b>Cancelada</b>. El ingreso que se había repartido se <b>cancela en todas las cajas</b>. Si alguna caja ya no tiene saldo suficiente porque se gastó, el portal lo avisa y no cancela: ajusta primero ese movimiento.",
      "<b>Revertir un pago:</b> en un documento Pagado elige <b>Enviada (revertir pago)</b> y escribe el motivo. El ingreso se cancela en las cajas y el documento vuelve a «Enviada».",
      "<b>Reactivar un documento cancelado:</b> elige <b>Enviada (reactivar)</b> y escribe el motivo. Solo el Administrador puede hacerlo.",
    ] },
    { t: "note", k: "info", x: "Los totales «Facturado», «Cobrado», «Pendiente» y «Vencido», el flujo de Finanzas y el reparto a las cajas <b>no incluyen documentos cancelados</b>. Una factura <b>Enviada</b> nunca cuenta como ingreso; solo cuenta cuando se cambia a <b>Pagada</b>, en la fecha de cobro." },
  ] : [
    { t: "steps", x: [
      "<b>Cancelar un documento Enviado o Vencido:</b> abre la lista del estatus, elige <b>Cancelada</b> y confirma. No pide motivo; queda en el historial.",
      "Los documentos <b>Pagados</b> y <b>Cancelados</b> los ve como una etiqueta (sin lista): registrar el cobro, revertirlo, cancelar uno ya pagado o reactivar un cancelado solo lo hace el <b>Administrador</b>.",
    ] },
    { t: "note", k: "warn", x: "Desde el Evolutivo 26, <b>el Editor ya no registra cobros</b>. Cuando un cliente pague, avisa al Administrador para que cambie el documento a «Pagada»." },
  ]),
  { t: "bullets", x: [
    "En el filtro <b>Estatus</b> ya existe la opción <b>Cancelada</b>. Los documentos cancelados salen en la lista y en la exportación a Excel con su estatus, pero <b>no se suman</b> en los totales.",
    "Un documento Cancelado ya no se puede corregir ni pedir su eliminación; el Administrador puede reactivarlo.",
    "Tu cliente ve el estatus de sus documentos igual que antes, en solo lectura.",
  ] },
  sort,
];

export function aplicarE26(secciones, perfil) {
  if (perfil === "project") {
    const i = secciones.findIndex((s) => s.id === "faq");
    secciones.splice(i < 0 ? secciones.length : i, 0, { id: "ordenar", titulo: "Ordenar las tablas", bloques: [sort] });
    return;
  }
  const bloques = estatus(perfil);
  const fac = secciones.find((s) => s.id === "facturas");
  if (fac && perfil === "editor") {
    // El Editor ya no registra cobros: se actualiza lo que decía la sección
    const iPagar = fac.bloques.findIndex((b) => b.t === "h3" && b.x === "Marcar un documento como pagado");
    if (iPagar >= 0) {
      const fin = fac.bloques.findIndex((b, k) => k > iPagar && b.t === "table");
      fac.bloques.splice(iPagar, fin - iPagar + 1, { t: "h3", x: "Marcar un documento como pagado" }, { t: "note", k: "warn", x: "Desde el Evolutivo 26 <b>solo el Administrador registra el cobro</b> (cuenta receptora y fecha). Si tu cliente ya pagó, avísale al Administrador. Lo que sí puedes hacer es <b>cancelar</b> un documento Enviado o Vencido (más abajo, «Cambiar el estatus»)." });
    }
    for (const b of fac.bloques) {
      if (b.t === "bullets") b.x = b.x.map((x) => x.replace("Estatus del documento. Si no está pagado, es un botón: haz clic para marcarlo como pagado", "Estatus del documento: una lista desplegable para cambiarlo (ver «Cambiar el estatus»)"));
    }
    const iVer = fac.bloques.findIndex((b) => b.t === "h3" && b.x === "Buscar, filtrar y exportar");
    fac.bloques.splice(iVer >= 0 ? iVer : fac.bloques.length, 0, ...bloques);
    const res = secciones.find((s) => s.id === "resumen")?.bloques.find((b) => b.t === "table");
    if (res) res.rows.push(["Cancelar una factura o recibo", "Facturas → lista del estatus del documento → Cancelada → confirmar."]);
    return;
  }
  // ADMINISTRADOR: sección propia, antes de las preguntas frecuentes
  const i = secciones.findIndex((s) => s.id === "faq");
  secciones.splice(i < 0 ? secciones.length : i, 0, { id: "facturas-estatus", titulo: "Estatus de facturas y recibos: Pagada y Cancelada", bloques });
  const res = secciones.find((s) => s.id === "resumen")?.bloques.find((b) => b.t === "table");
  if (res) res.rows.push(["Registrar un cobro o cancelar un documento", "Facturas → lista del estatus → Pagada (cuenta y fecha) o Cancelada."]);
}
