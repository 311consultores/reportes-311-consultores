/** Novedades de la plataforma. Las más nuevas primero. Fecha en formato AAAA-MM-DD. */
export type ChangeEntry = { id: string; date: string; title: string; items: string[] };

export const CHANGELOG: ChangeEntry[] = [
  { id: "e39", date: "2026-12-31", title: "Menú más claro y revisiones más ágiles", items: [
    "Menú lateral: vuelve a abrirse un solo grupo a la vez (al abrir uno, se cierran los demás) y se quitó «Más / Menos»: cada grupo muestra todas sus opciones.",
    "El botón para contraer el menú ahora es un botón claro con texto («Contraer menú») y se puede seguir usando el modo de solo íconos.",
    "Revisiones, vista del cliente: «Siguiente publicación» es ahora un botón principal, siempre a la vista junto a «Aprobar» y «Pedir un cambio». También hay flechas ‹ › junto al título y la tecla →. Al aprobar aparece «¡Aprobada! Siguiente: publicación N de M».",
    "Nuevo tipo de comentario «Nota» para temas que no son de texto ni de imagen. La escriben el cliente y el equipo, se guarda en la publicación donde se escribe y se puede marcar como atendida. Las notas del cliente generan una subtarea, igual que los demás cambios.",
    "Revisiones, equipo: «Ajustes pedidos» queda debajo del copy y del arte nuevo, y arriba de cada publicación aparece «Ajustes pendientes (N)».",
    "El copy de los ajustes ya no se guarda como «Versión 2»: se guarda solo mientras escribes. Las versiones anteriores se consultan con el botón discreto «Consulta historial» (fecha, hora y autor).",
  ] },
  { id: "e38", date: "2026-12-31", title: "Accesibilidad y ayuda en cada pantalla", items: [
    "Botón «?» arriba a la derecha en cada pantalla: explica para qué sirve, cómo se usa y trae un consejo. Desde ahí también puedes repetir el recorrido de bienvenida y descargar el manual de tu perfil en PDF.",
    "Recorrido de bienvenida la primera vez que entras al Inicio: te muestra tu menú, el buscador y la ayuda según tu rol.",
    "Más ayudas con «?» en los porcentajes de Finanzas y en los indicadores de Desempeño; funcionan también al tocar en celular.",
    "Nuevo en «Mi perfil › Apariencia»: texto grande, que se guarda en tu cuenta.",
    "Mejor contraste de textos secundarios, enlaces y botones azules (modo claro y oscuro).",
    "Las ventanas emergentes mantienen el foco dentro de ellas y, al cerrarse, regresan al botón que las abrió.",
    "En celular y tabletas, botones y campos con zona de toque más cómoda.",
    "Mensajes de error más claros: dicen qué pasó y qué hacer.",
  ] },
  { id: "e37", date: "2026-12-30", title: "Consistencia visual: colores, avisos, vacíos y deshacer", items: [
    "Los estatus usan una sola regla de color en todo el sistema (azul = en proceso, ámbar = pendiente o por revisar, verde = terminado, aprobado o pagado, rojo = vencido o rechazado, gris = borrador o cancelado) y todas las etiquetas tienen la misma forma y tamaño (reportes, facturas, revisiones, reembolsos, registros, documentos, préstamos y nómina).",
    "Botones con jerarquía clara: azul lleno solo para la acción principal; los botones de filtrar y de crear documentos pasaron a contorno. Los botones de aprobar, rechazar, activar y desactivar ahora se desactivan y dicen «Procesando…» mientras trabajan, para evitar el doble clic.",
    "Avisos flotantes en la esquina: los de «guardado» se quitan solos y los errores se quedan hasta que los cierres. Reemplazan a los textos sueltos que aparecían junto a los botones.",
    "Mientras se abre una pantalla se ve un esqueleto de carga en lugar de una pantalla en blanco.",
    "Las listas sin datos (reportes, facturas, documentos, revisiones y registros) dicen qué hacer y ofrecen el botón correspondiente.",
    "En los reportes, cada actividad indica «Guardado hace un momento» o la hora del último guardado, y avisa si hubo un error.",
    "Notas: al archivar una nota o enviarla a la papelera aparece «Deshacer» unos segundos.",
  ] },
  { id: "e36", date: "2026-12-29", title: "Tablas unificadas y vistas guardadas", items: [
    "Todas las listas del sistema (reportes, facturas, documentos, registros, usuarios, log, finanzas, desempeño y las listas de tareas) comparten el mismo estilo: el encabezado se queda fijo al bajar y el texto muy largo se corta con «…» y se lee completo al pasar el cursor.",
    "Nuevo selector de «Columnas» para mostrar u ocultar las que no uses (se recuerda por pantalla) y modo «Compacto» con menos espacio entre filas (se recuerda).",
    "Los filtros activos aparecen como etiquetas (por ejemplo «Estado: Vencida ✕») que se quitan con un clic, con «Limpiar todo» y el conteo de resultados. Si no hay resultados, la pantalla lo avisa y te ayuda a quitar los filtros.",
    "Nuevas «Vistas»: guarda una combinación de filtros con un nombre (por ejemplo «Vencidas de este mes») y ábrela con un clic. Son personales: solo tú las ves.",
    "En celular, las filas de las tablas se ven como tarjetas, con el dato principal arriba y cada dato con su nombre, en lugar de una tabla que se corta de lado.",
  ] },
  { id: "e35", date: "2026-12-28", title: "Buscador, menú más ágil y barra inferior en celular", items: [
    "Nuevo buscador global: se abre con ⌘K (Ctrl+K en Windows) o con el botón «Buscar». Encuentra reportes, clientes, proyectos, tareas, revisiones, facturas y notas según lo que tu perfil puede ver, y ofrece atajos como «Ir a Facturas» o «Nuevo reporte». El cliente solo busca en sus propios reportes, revisiones y facturas.",
    "Menú más corto: las opciones menos usadas están bajo «Más» dentro de su grupo. Ahora los grupos pueden estar abiertos a la vez y el menú recuerda cuáles dejaste abiertos.",
    "Nuevo botón para contraer el menú a solo íconos en computadora (se recuerda tu elección).",
    "Migas de pan arriba en las pantallas internas (por ejemplo Inicio › Reportes › 311CEM014) para volver a la lista con un clic; ya no hay botones «Volver» sueltos en reportes, revisiones, facturas, documentos y registros.",
    "En celular hay una barra inferior con Inicio, Reportes, Tareas y Revisiones (el cliente: Inicio, Reportes, Revisiones y Facturas) y «Más» para abrir el menú completo, con los globitos de pendientes.",
  ] },
  { id: "e34", date: "2026-12-20", title: "Nueva pantalla de Inicio", items: [
    "Nuevo «Inicio» para cada perfil, con lo que necesita tu atención hoy: indicadores (por cobrar, vencido, tareas del día, revisiones por aprobar, según tu rol), tus tareas próximas, revisiones, reportes en proceso y facturas vencidas.",
    "Botones de acceso rápido: nuevo reporte, nueva tarea, revisiones, facturas y notas.",
    "La lista de reportes ahora vive en «Reportes» (dirección /reportes); el menú tiene «Inicio» como primera opción.",
  ] },
  { id: "e33", date: "2026-12-19", title: "Facturas más legibles, Notas y limpieza del menú", items: [
    "Facturas: el estatus ahora es una etiqueta del largo de su texto (al pulsarla se abre la lista de opciones) y la fecha de envío se muestra en dos líneas, fecha arriba y hora abajo. Lo mismo en las listas de Documentos y de Registro de clientes.",
    "Facturas: «Abonado» y «Saldo» se unificaron en una sola columna «Saldo», con «Abonado» pequeño debajo cuando hay abonos, para que la tabla se corte menos.",
    "Facturas: cada indicador de arriba (Facturado, Cobrado, Pendiente por cobrar y Vencido) tiene un «?» que explica qué mide.",
    "El menú «Baúl» ahora se llama «Notas» (la dirección es /notas; los enlaces guardados del Baúl siguen funcionando).",
    "«Novedades» pasó al final de Configuración.",
    "Se eliminó el módulo «Campañas Meta» (menú, pantallas y la guía con IA).",
  ] },
  { id: "e32", date: "2026-12-17", title: "Imágenes más livianas y pantalla de Almacenamiento", items: [
    "Las imágenes que se suben a Revisiones se optimizan en el navegador antes de subirlas (calidad alta y máximo 2160 px por lado, con la misma proporción). Los PNG con transparencia se conservan.",
    "Al subir un video de más de 30 MB aparece un aviso para exportarlo más liviano.",
    "Nueva pantalla «Almacenamiento» (solo Administrador): cuánto ocupa cada módulo, el espacio libre del disco y las revisiones más pesadas.",
    "El Administrador puede borrar las versiones anteriores del arte de una revisión ya aprobada (con motivo; queda en el historial).",
  ] },
  { id: "e31", date: "2026-12-16", title: "Medidas del arte de los anuncios (AD)", items: [
    "Un AD ahora acepta el arte en tres medidas: 1:1, 9:16 y 1200 × 628, cada una en imagen o video. Las medidas 9:16 y 1200 × 628 son opcionales.",
    "Las imágenes se validan por su proporción (con un margen del 2 %) al subirlas.",
    "La vista previa usa la medida que corresponde a cada ubicación y avisa cuando falta alguna.",
    "El cliente indica sobre cuál medida pide un cambio, y el equipo sube el arte nuevo solo de la medida que cambió. El PDF incluye las tres medidas.",
  ] },
  { id: "e30", date: "2026-12-15", title: "Vista previa de anuncios (AD) estilo Meta", items: [
    "Al elegir el tipo AD, la vista previa imita el Administrador de anuncios de Meta: feed de Facebook, feed de Instagram, Historias y Reels, y Columna derecha.",
    "Nuevos datos del anuncio: título, descripción, botón y dominio; en carruseles, título y botón por tarjeta.",
    "El tipo CARRUSEL ahora se muestra como ÁLBUM: mosaico en Facebook y carrusel en Instagram.",
    "Se eliminó la «Subida rápida» del armado de revisiones.",
  ] },
  { id: "e29", date: "2026-12-11", title: "Responsables de revisiones y panel del cliente", items: [
    "Editores y PROJECT 311 ya pueden ser responsables de copy y de arte en una revisión, igual que el TEAM 311.",
    "Corrección: los clientes con usuario vuelven a ver en su panel las revisiones publicadas de su empresa.",
  ] },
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
