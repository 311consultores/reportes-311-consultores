/** Novedades de la plataforma. Las más nuevas primero. Fecha en formato AAAA-MM-DD. */
export type ChangeEntry = { id: string; date: string; title: string; items: string[] };

export const CHANGELOG: ChangeEntry[] = [
  { id: "e28", date: "2026-12-10", title: "Revisiones por código, abonos, cumpleaños y novedades", items: [
    "La nueva pantalla de Revisiones («Mi día» y el armador con vista previa) ya es la predeterminada para todos.",
    "Los clientes entran a su revisión con un código de 4 números (en /r) o con el enlace directo que reciben por correo o WhatsApp. Ya no necesitan usuario ni contraseña para revisar.",
    "En cada revisión se ve el código, se puede copiar y generar uno nuevo (el anterior deja de funcionar). Los clientes con usuario siguen entrando a Facturas y demás secciones.",
    "Eliminar revisiones: el Administrador las borra directo y los demás pueden solicitarlo; siempre con motivo y se aprueba en «Eliminaciones».",
    "Abonos a facturas: el Administrador registra pagos parciales; la factura muestra Abonado y Saldo y pasa sola a Pagada al completar el total. Un abono puede anularse con motivo.",
    "Banner de cumpleaños con foto y felicitación, y la opción de dejar mensajes al cumpleañero. Tus mensajes recibidos quedan en «Mi perfil».",
    "Nueva sección «Novedades» (esta página) para Administradores y Editores.",
  ] },
  { id: "e27", date: "2026-12-02", title: "Panel del Content Manager", items: [
    "«Mi día»: tablero con lo que toca atender hoy en las revisiones.",
    "Armador con vista previa en vivo, indicador «Listo para publicar», carga rápida de artes, duplicar revisión y aplicar a todas las láminas.",
    "Los ajustes solicitados se marcan como resueltos automáticamente al subir la nueva versión.",
    "Avisos en la campanita sobre el avance de cada revisión.",
  ] },
  { id: "e26", date: "2026-11-24", title: "Facturas: estados y columnas ordenables", items: [
    "Lista de facturas con estados más claros (Borrador, Enviada, Vencida, Pagada, Cancelada).",
    "Todas las columnas de las tablas se pueden ordenar con un clic.",
  ] },
  { id: "e25", date: "2026-11-17", title: "Mejoras de operación", items: [
    "Ajustes de rendimiento y pulido en tablas, filtros y avisos del portal.",
  ] },
  { id: "e24", date: "2026-11-10", title: "Mejoras en revisiones y avisos", items: [
    "Mejoras en el flujo de revisiones con clientes y en los recordatorios por correo y WhatsApp.",
  ] },
  { id: "e23", date: "2026-11-03", title: "Mejoras generales", items: [
    "Ajustes en el portal para el equipo: mejoras de navegación y detalles de diseño.",
  ] },
];

export const NEW_DAYS = 7;
