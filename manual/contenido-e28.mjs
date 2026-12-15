// Contenido nuevo de los manuales (Evolutivos 28 y 29): acceso del cliente por código, eliminar revisiones, abonos, cumpleaños y novedades.
const revisiones = [
  { t: "p", x: "El panel nuevo de Revisiones («Mi día» y el armado con vista previa) es el único para todo el equipo. «Ver como lista» sigue disponible." },
  { t: "h3", x: "Cómo entra el cliente: código de 4 números" },
  { t: "bullets", x: [
    "Cada revisión tiene un <b>código de 4 números</b>. El cliente lo escribe en <b>/r</b> (por ejemplo, proyectos.311consultores.com/r) y ve únicamente esa revisión; no necesita usuario ni contraseña.",
    "Los correos y mensajes de WhatsApp al cliente llevan un <b>enlace directo</b> que ya trae el acceso.",
    "La primera vez en cada dispositivo se le pide su <b>nombre</b> (el correo es opcional); queda registrado quién comenta o aprueba.",
    "Después de aprobada, el código sigue funcionando para ver el resumen y el PDF.",
    "Tras <b>5 intentos fallidos</b> desde el mismo lugar, hay que esperar 15 minutos.",
    "Los clientes que ya tienen usuario siguen entrando a Facturas y demás secciones, y ven sus revisiones publicadas en <b>Revisiones</b> de su menú.",
  ] },
  { t: "h3", x: "Ver, copiar y cambiar el código" },
  { t: "p", x: "Dentro de la revisión, el panel de acceso muestra el código y permite <b>copiar el código</b>, <b>copiar el enlace</b> y <b>Generar nuevo</b> (el código y el enlace anteriores dejan de funcionar). El código no caduca solo: deja de servir si lo regeneras o si eliminas la revisión. Lo pueden ver Administrador, Editor y PROJECT 311." },
  { t: "h3", x: "Eliminar una revisión" },
  { t: "bullets", x: [
    "El <b>Administrador</b> la elimina directo; Editor, PROJECT 311 y TEAM 311 pueden <b>solicitar</b> la eliminación y el Administrador la autoriza en «Eliminaciones».",
    "Siempre se pide un <b>motivo</b>. Se borra todo (archivos, comentarios y versiones) y <b>no se puede deshacer</b>.",
    "Mientras la solicitud espera, la revisión muestra «Eliminación pendiente».",
  ] },
  { t: "h3", x: "Responsables de copy y arte" },
  { t: "p", x: "Pueden ser personas del TEAM 311, Editores o PROJECT 311 (los Administradores no). Reciben los avisos y ven sus ajustes en «Mi día»." },
];
const abonos = [
  { t: "h3", x: "Abonos a facturas (solo Administrador)" },
  { t: "steps", x: [
    "Abre una factura Enviada o Vencida y pulsa <b>Registrar abono</b>.",
    "Escribe el monto (no puede ser mayor al saldo), la cuenta donde entró y la fecha de cobro.",
    "La factura muestra <b>Abonado</b> y <b>Saldo</b>, y sigue como Enviada o Vencida mientras haya saldo. Al sumar el total pasa sola a <b>Pagada</b>.",
  ] },
  { t: "bullets", x: [
    "Cada abono cuenta como ingreso en su fecha de cobro y se reparte a las cajas en la misma proporción que un pago completo.",
    "Un abono se puede <b>anular</b> con motivo; el movimiento de las cajas se revierte.",
    "Cancelar una factura con abonos revierte todos sus abonos. Los totales de Pendiente y Vencido usan el saldo.",
    "Los clientes también ven los abonos y el saldo en su factura.",
  ] },
];
const comunes = [
  { t: "h3", x: "Banner de cumpleaños" },
  { t: "p", x: "El día del cumpleaños de alguien del equipo interno aparece arriba un banner con su foto y una felicitación. Se puede cerrar y no muestra edad ni fecha de nacimiento." },
  { t: "bullets", x: [
    "<b>Dejar un mensaje</b> (hasta 280 caracteres) aparece como tarjeta con tu nombre. Quien cumple años no puede escribirse a sí mismo, pero ve todos los mensajes y recibe un aviso en la campanita.",
    "Los mensajes recibidos quedan en <b>Mi perfil → Mis mensajes de cumpleaños</b>. Solo su autor o el Administrador puede borrar un mensaje.",
  ] },
];
const novedades = [
  { t: "h3", x: "Novedades" },
  { t: "p", x: "Administradores y Editores tienen en el menú la sección <b>Novedades</b>, de solo lectura, con las últimas actualizaciones de la plataforma. Un punto azul indica que hay algo nuevo y se apaga al abrirla." },
];

export function aplicarE28(secciones, perfil) {
  const bloques = [...revisiones, ...(perfil === "admin" ? abonos : []), ...comunes, ...(perfil === "project" ? [] : novedades)];
  const i = secciones.findIndex((s) => s.id === "faq");
  secciones.splice(i < 0 ? secciones.length : i, 0, { id: "novedades-e28", titulo: "Acceso por código, abonos, cumpleaños y novedades", bloques });
}
