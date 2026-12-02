// Propuesta de rediseño del panel de Revisiones para el CONTENT MANAGER (equipo). Solo propuesta: no cambia el sistema.
// Uso: node manual/propuesta-content-manager.mjs  ->  manual/Propuesta-Revisiones-CONTENT-MANAGER.pdf
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { launch, ROOT, ASSETS } from "./lib.mjs";
import { baseCss } from "./propuesta-base-css.mjs";

const img = (f) => pathToFileURL(f).href;
const logo311 = img(path.join(ASSETS, "logo-311.png"));
const logoCliente = img(path.join(ASSETS, "logo-aurora.png"));
const FECHA = "2 de diciembre de 2026";

// ---------------------------------------------------------------- piezas
const GR = [["#ff9a3c", "#ff5e62", "Nuevo menú de otoño"], ["#11998e", "#38ef7d", "2×1 en café los martes"], ["#4776e6", "#8e54e9", "Abrimos los domingos"], ["#f7971e", "#ffd200", "Cierre de temporada"]];
const art = (n, cls = "") => `<div class="art ${cls}" style="background:linear-gradient(135deg,${GR[n - 1][0]},${GR[n - 1][1]})"><b>${GR[n - 1][2]}</b><i>Casa Aurora</i></div>`;
const pk = (n, key, c = "r") => `<span class="pin ${c}" data-k="${key}">${n}</span>`;
const pin = (n, x, y, c = "r") => `<span class="pin ${c}" style="left:${x}%;top:${y}%">${n}</span>`;
const hd = (tag, title, sub) => `<header class="hd"><span class="tag">${tag}</span><h2>${title}</h2><p>${sub}</p></header>`;
const foot = (n) => `<div class="foot"><span>Propuesta · Panel de Revisiones para el Content Manager · 311 Consultores</span><span>${n}</span></div>`;
const li = (items) => `<ul class="ul">${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;
const browser = (url, inner, cls = "") => `<div class="browser ${cls}"><div class="bar"><i></i><i></i><i></i><span>${url}</span></div><div class="bd">${inner}</div></div>`;
const sidebar = (on = "Revisiones") => `<div class="side"><img src="${logo311}" alt=""><p class="cl">Ana · Content Manager</p>${["Inicio", "Tareas", "Revisiones", "Clientes"].map((x) => `<a class="${x === on ? "on" : ""}">${x}${x === "Revisiones" && on === "Revisiones" ? " <b>2</b>" : ""}</a>`).join("")}</div>`;
const fd = (n, t) => `<div class="fd"><span class="pin r inl">${n}</span><div>${t}</div></div>`;
const post = (n, cap, ch = "Facebook") => `<div class="post"><div class="ph"><img src="${logoCliente}" alt=""><div><b>Casa Aurora</b><span>${ch} · Se publica el sáb 12 dic</span></div></div><p class="cap">${cap}</p>${art(n)}</div>`;

const pages = [];

// 1 · Portada
pages.push(`<section class="page cover"><div class="c1"></div><div class="c2"></div>
<div class="cl"><img class="logo" src="${logo311}" alt="311 Consultores">
  <div class="tx"><span class="tag">Propuesta de diseño · UX/UI · Equipo</span>
  <h1>Del borrador a «aprobada»<br>en menos pasos y<br>sin confusiones</h1>
  <p>Análisis y propuesta para el panel de <b>Revisiones</b> desde el punto de vista del <b>Content Manager</b>: qué se complica hoy, qué proponemos y cómo lo entregaríamos.</p></div>
  <p class="meta">${FECHA} · Documento de propuesta: <b>todavía no se ha programado nada</b>. Las pantallas son esquemas de diseño con datos de ejemplo.</p></div>
<div class="art-col"><div class="m1">${post(1, "Estrena nuestro menú de otoño ☕🍂 Esta semana en todas las sucursales.")}</div>
<div class="m2"><div class="mini2"><b>Mi día</b><span class="chip o">2 ajustes por hacer</span><span class="chip b">1 esperando al cliente</span><span class="chip g">3 aprobadas</span></div></div></div></section>`);

// 2 · Resumen
pages.push(`<section class="page">${hd("RESUMEN", "La propuesta en una página", "Lo esencial para decidir rápido")}
<div class="three">
<div class="col"><h3>🔎 Qué encontramos</h3>${li([
  "Para <b>armar</b> una revisión hay que llenar 6 datos antes de ver el primer slide, y «Publicar» está solo al inicio de la página.",
  "Si algo falta, el error dice <i>«Estos slides necesitan copy y arte: 2, 5»</i> y obliga a buscar slide por slide.",
  "Para <b>atender cambios</b> del cliente son <b>5 acciones por cada cambio</b>; es fácil olvidar una y «Enviar al cliente» se bloquea sin explicar por qué.",
  "La lista es una <b>tabla con términos internos</b> (Borrador, En ajustes, Ronda): no dice qué le toca hacer hoy.",
  "No se ve <b>si el cliente ya empezó</b> la revisión ni cuánto lleva.",
])}</div>
<div class="col"><h3>💡 Qué proponemos</h3>${li([
  "<b>Tablero «Mi día»</b> con cuatro columnas y una sola acción por tarjeta.",
  "<b>Constructor en dos columnas</b>: slides a la izquierda y vista previa en vivo a la derecha.",
  "<b>Lista «Listo para publicar»</b> con ✔/✖ por slide que lleva directo al campo que falta.",
  "<b>Subida rápida</b> (arrastrar varios archivos), <b>duplicar</b> slide o revisión y «aplicar a todos».",
  "<b>Espacio de ajustes</b>: lo que pidió el cliente al lado del editor; al guardar, el ajuste se marca solo.",
  "<b>Avisos al CM</b> en la campanita y lenguaje unificado.",
])}</div>
<div class="col"><h3>🎯 Qué ganamos</h3>${li([
  "<b>Menos clics</b> por revisión y por cambio atendido.",
  "<b>Menos errores</b>: no se publica ni se devuelve algo incompleto.",
  "<b>Prioridades claras</b>: qué vence primero y a quién hay que recordarle.",
  "<b>Mismas reglas de fondo</b>: el cliente, las tareas de ajustes y los correos no cambian.",
  "Entrega <b>en una sola actualización</b> y con <b>interruptor</b> para probar antes de activarlo a todos.",
])}</div></div>
<div class="hv"><div class="h1"><b>Hoy</b><span>Tabla con jerga</span><span>6 datos antes del 1.er slide</span><span>5 acciones por cambio</span><span>Errores que no señalan dónde</span></div><div class="ar">→</div><div class="h2"><b>Propuesta</b><span>Tablero «Mi día»</span><span>Constructor con vista previa</span><span>Un espacio por ajuste</span><span>Lista «Listo para publicar»</span></div></div>
<div class="path"><span>1 · Veo mi día</span><i>›</i><span>2 · Armo (arrastro y listo)</span><i>›</i><span>3 · Reviso ✔ y publico</span><i>›</i><span>4 · Atiendo ajustes</span><i>›</i><span class="g">5 · Devuelvo y espero</span></div>
${foot(2)}</section>`);

// 3 · Recorrido de hoy
const stage = (n, t, d, f) => `<div class="st"><div class="n">${n}</div><b>${t}</b><p>${d}</p>${f ? `<div class="fr">⚠ ${f}</div>` : `<div class="fr okk">✔ Funciona bien</div>`}</div>`;
pages.push(`<section class="page">${hd("DIAGNÓSTICO", "El recorrido de hoy del Content Manager", "De «Nueva revisión» a «Aprobada», y dónde se pierde tiempo")}
<div class="journey">
${stage(1, "Crea la revisión", "Cliente, proyecto, título, responsable de copy y de arte, fecha límite y correos.", "6 datos antes de ver el primer slide; responsables se eligen de cero cada vez.")}
${stage(2, "Arma los slides", "Uno por uno: título, tipo, copy, canales, fecha y arte.", "Tipo, canales y fecha se repiten en cada slide; no hay duplicar.")}
${stage(3, "Revisa y publica", "Botón «Publicar al cliente» arriba. «Simular vista en redes» abre una ventana aparte.", "Los faltantes salen como número de slide, sin enlace al campo.")}
${stage(4, "Espera al cliente", "La lista muestra «Esperando al cliente» y la fecha límite en la tabla.", "No se ve si ya empezó, cuánto lleva ni cuándo recordarle.")}
${stage(5, "Atiende los cambios", "Se crea una tarea con subtareas. Por cada cambio: guardar copy, subir arte, usar arte nuevo, «Ajuste hecho», nota.", "5 acciones por cambio; fácil olvidar una.")}
${stage(6, "Devuelve al cliente", "«Enviar al cliente» solo se activa cuando todos los ajustes están hechos.", "Si falta uno, no explica cuál.")}
${stage(7, "Cierre", "Aviso de aprobación y PDF resumen.", "")}
</div>
<div class="note b"><b>Lectura rápida:</b> el mayor ahorro está en los pasos <b>2, 5 y 6</b> (armar, atender y devolver). Lo que sí funciona (autoguardado, versiones de copy y arte, tareas automáticas, mensaje de WhatsApp, PDF) <b>se conserva</b>.</div>
${foot(3)}</section>`);

// 4 · Hoy: lista
pages.push(`<section class="page">${hd("DIAGNÓSTICO · 1 de 3", "Hoy: la lista de revisiones", "Esquema fiel de la pantalla actual, con datos de ejemplo")}
<div class="split w15"><div class="shotw">${browser("proyectos.311consultores.com/revisiones", `<div class="portal">${sidebar()}<div class="main"><h4>Revisiones</h4>
<div class="tabs2" data-pk="4A"><span class="on">Todas</span><span>Borradores · 1</span><span>Esperando al cliente · 2</span><span>Ajustes por hacer · 1</span><span>Aprobadas · 3</span></div>
<table class="mt"><thead><tr><th>Revisión</th><th>Cliente</th><th>Estado</th><th data-pk="4B">Ronda</th><th>Avance</th><th>Responsables</th><th data-pk="4C">Responder antes de</th><th></th></tr></thead><tbody>
<tr><td><b>Parrilla de diciembre</b><br><small>4 slide(s)</small></td><td>Casa Aurora</td><td><span class="chip o">En ajustes</span></td><td>2</td><td>2 de 4</td><td><small>Copy: Ana<br>Arte: Luis</small></td><td>05 dic 2026</td><td><span class="bt o s2" data-pk="4D">Abrir</span></td></tr>
<tr><td><b>Promos de enero</b><br><small>6 slide(s)</small></td><td>Horizonte</td><td><span class="chip b">Publicada</span></td><td>1</td><td>0 de 6</td><td><small>Copy: Ana<br>Arte: Mariana</small></td><td>09 dic 2026</td><td><span class="bt o s2">Abrir</span></td></tr>
<tr><td><b>Campaña Reyes</b><br><small>3 slide(s)</small></td><td>Estudio Sol</td><td><span class="chip">Borrador</span></td><td>—</td><td>0 de 3</td><td><small>Copy: Luis<br>Arte: —</small></td><td>—</td><td><span class="bt o s2">Continuar</span></td></tr>
</tbody></table></div></div>`, "tall")}${pk("A", "4A")}${pk("B", "4B")}${pk("C", "4C")}${pk("D", "4D")}</div>
<div class="finds">
${fd("A", "<b>Pestañas por estado interno.</b> «En ajustes» o «Publicada» no dicen quién tiene la pelota ni qué hacer ahora.")}
${fd("B", "<b>«Ronda» y «Avance» son datos, no acciones.</b> Un 2 y un «2 de 4» obligan a interpretar.")}
${fd("C", "<b>La fecha límite es solo una columna.</b> No hay color de urgencia ni «quedan 2 días».")}
${fd("D", "<b>El botón siempre es «Abrir».</b> No anticipa lo que sigue: terminar, atender ajustes o recordar al cliente.")}
<div class="note n"><b>Además:</b> no se ve <b>si el cliente ya empezó</b> la revisión, y no hay filtro de <b>«las que me tocan»</b> aunque cada revisión tiene responsable de copy y de arte.</div>
</div></div>${foot(4)}</section>`);

// 5 · Hoy: constructor
pages.push(`<section class="page">${hd("DIAGNÓSTICO · 2 de 3", "Hoy: armar la revisión (constructor)", "Esquema fiel de la pantalla actual, con datos de ejemplo")}
<div class="split wide"><div class="shotw">${browser("proyectos.311consultores.com/revisiones/…", `<div class="portal">${sidebar()}<div class="main"><div class="rowb"><h4>Promos de enero</h4><span class="bt" data-pk="5b">Publicar al cliente</span></div>
<div class="meta3" data-pk="5a"><span>Cliente</span><span>Proyecto</span><span>Título</span><span>Ajustes de COPY los atiende</span><span>Ajustes de ARTE los atiende</span><span>El cliente debe responder antes del</span><span class="w2">Correos a los que se avisa</span></div>
<div class="rowb"><h6>Slides (3)</h6><span class="bt s2">+ Agregar slide</span></div>
<div class="sl"><b>1</b> ⠿ Nuevo menú de otoño <i>CARRUSEL</i> ✔ <u>⌄</u></div>
<div class="sl open"><b>2</b> ⠿ 2×1 en café <i>BANNER</i> <u>⌃</u>
<div class="g3"><div><small>Título del slide (opcional)</small><div class="inp"></div></div><div><small>Tipo (obligatorio)</small><div class="inp" data-pk="5c">Elige…</div></div><div><small>Fecha de publicación (opcional)</small><div class="inp"></div></div></div>
<small>Copy</small><div class="inp tall2">Los martes el segundo café va por nuestra cuenta…</div><div class="g3"><div><small>Canales</small><div class="inp" data-pk="5d">☑ Facebook ☐ Instagram</div></div><div><small>Arte · Imagen</small><div class="inp">＋ Subir</div></div><div><span class="bt s2" data-pk="5e">Simular vista en redes</span></div></div></div>
<div class="sl"><b>3</b> ⠿ Abrimos los domingos <i>—</i> ⚠ <u>⌄</u></div></div></div>`, "tall")}${pk(1, "5a")}${pk(2, "5b")}${pk(3, "5c")}${pk(4, "5d")}${pk(5, "5e")}</div>
<div class="finds sm">
${fd(1, "<b>Alta · Seis datos de configuración siempre abiertos</b> antes del primer slide. Los responsables de copy y arte se eligen de cero en cada revisión.")}
${fd(2, "<b>Alta · «Publicar» solo arriba.</b> Con 12 slides abiertos, el botón queda lejos y el error <i>«Estos slides necesitan copy y arte: 2, 5»</i> no lleva al campo.")}
${fd(3, "<b>Media · «Tipo» se pide a mano</b> aunque el sistema ya sabe si se subió una imagen, varias o un video.")}
${fd(4, "<b>Media · Canal y fecha se capturan slide por slide;</b> no existe «aplicar a todos» ni «duplicar slide».")}
${fd(5, "<b>Alta · La simulación es una ventana aparte.</b> El cliente ve su publicación completa y el CM la prueba menos de lo que debería.")}
</div></div>${foot(5)}</section>`);

// 6 · Hoy: ajustes
pages.push(`<section class="page">${hd("DIAGNÓSTICO · 3 de 3", "Hoy: atender los cambios del cliente", "Por cada cambio pedido, cinco acciones separadas")}
<div class="split wide"><div class="shotw">${browser("proyectos.311consultores.com/revisiones/…", `<div class="portal">${sidebar()}<div class="main"><div class="rowb"><h4>Parrilla de diciembre <span class="chip o">En ajustes · 2.ª ronda</span></h4><span class="bt dis">Enviar al cliente</span></div>
<p class="hint">Todavía faltan 2 ajustes por marcar como hechos.</p>
<div class="sl open"><b>1</b> Nuevo menú de otoño <i>COPY + ARTE</i>
<div class="adj"><small>Casa Aurora · Copy · ronda 1</small><p data-pk="6a">Cambiar la fecha por «esta semana».</p><span class="bt s2" data-pk="6b">Guardar copy</span> <label>☐ Ajuste hecho</label> <span class="inp s3" data-pk="6e">Nota para el cliente…</span></div>
<div class="adj"><small>Casa Aurora · Arte · imagen 2 · ronda 1</small><p>La segunda imagen se ve oscura.</p><span class="bt s2">Subir arte</span> <span class="bt s2" data-pk="6c">Usar el arte nuevo (versión 2)</span> <label data-pk="6d">☐ Ajuste hecho</label></div></div><div class="sl"><b>2</b> 2×1 en café los martes <i>COPY</i> ✔ <u>⌄</u></div><div class="sl"><b>3</b> Abrimos los domingos <i>ARTE</i> ✔ <u>⌄</u></div><div class="sl"><b>4</b> Cierre de temporada <i>COPY</i> <u>⌄</u></div></div></div>`, "tall")}${pk(1, "6a")}${pk(2, "6b")}${pk(3, "6c")}${pk(4, "6d")}${pk(5, "6e")}</div>
<div class="finds sm">
${fd(1, "<b>1 · Leer</b> lo que pidió el cliente.")}
${fd(2, "<b>2 · Editar y «Guardar copy»</b>, o <b>subir el arte</b>.")}
${fd(3, "<b>3 · «Usar el arte nuevo»</b>: sin esto el cliente sigue viendo el anterior.")}
${fd(4, "<b>4 · «Ajuste hecho»</b> y <b>5 · la nota</b> opcional.")}
<div class="note n"><b>El riesgo:</b> guardar el texto y olvidar marcar el ajuste, o subir el arte sin aplicarlo. Entonces «Enviar al cliente» sigue bloqueado y no dice cuál falta. Además, el cliente <b>no ve el arte nuevo</b> hasta aplicarlo y nada lo avisa con claridad.</div></div></div>${foot(6)}</section>`);

// 7 · Lenguaje y principios
pages.push(`<section class="page">${hd("BASES DEL DISEÑO", "Un mismo idioma y 7 principios", "El cliente ya habla de «publicaciones»: el equipo debería usar las mismas palabras")}
<div class="two"><div><h3>📖 Glosario sugerido</h3><table class="tb"><thead><tr><th>Hoy (equipo)</th><th>Propuesta</th></tr></thead><tbody>
<tr><td>Slide</td><td><b>Publicación</b> (igual que el cliente)</td></tr><tr><td>Ronda 2</td><td><b>Segunda revisión</b></td></tr><tr><td>Borrador</td><td><b>Por terminar</b></td></tr><tr><td>Publicada</td><td><b>Esperando al cliente</b></td></tr><tr><td>En ajustes</td><td><b>Cambios por hacer</b></td></tr><tr><td>Ajuste hecho</td><td><b>Listo ✔</b> (se marca solo al guardar)</td></tr><tr><td>Usar el arte nuevo</td><td><b>Mostrar al cliente la imagen nueva</b></td></tr><tr><td>Tipo (BANNER, VIDEO…)</td><td><b>Tipo de publicación</b> (sugerido, editable)</td></tr></tbody></table></div>
<div><h3>🧭 Principios</h3><ol class="pr"><li><b>Lo urgente primero.</b> Cada pantalla dice qué vence antes.</li><li><b>Una acción por tarjeta.</b> Un solo botón claro.</li><li><b>Ver como el cliente.</b> Vista previa siempre a la mano.</li><li><b>Escribir una vez.</b> Lo repetido se copia o se aplica a todos.</li><li><b>Errores que señalan.</b> Cada ✖ lleva al campo que falta.</li><li><b>Guardado visible.</b> «Guardado ✓» siempre.</li><li><b>El flujo de fondo no cambia:</b> mismas reglas, tareas y correos.</li></ol></div></div>${foot(7)}</section>`);

// 8 · Propuesta A
const card = (t, cl, chip, st, act, o = "") => `<div class="kc ${o}"><b>${t}</b><small>${cl}</small>${chip}<p>${st}</p><span class="bt s2">${act}</span></div>`;
pages.push(`<section class="page">${hd("PROPUESTA A", "Tablero «Mi día»", "La pantalla principal de Revisiones para el equipo: qué hacer, en qué orden")}
<div class="shotw">${browser("proyectos.311consultores.com/revisiones", `<div class="portal">${sidebar()}<div class="main"><div class="rowb"><h4>Mi día</h4><span><span class="tabs2 in"><span class="on">Las que me tocan</span><span>Todas</span></span> <span class="bt">＋ Nueva revisión</span></span></div>
<div class="kb">
<div class="kcol"><h6>📝 Por terminar <i>1</i></h6>${card("Campaña Reyes", "Estudio Sol · 3 publicaciones", `<span class="chip">Faltan arte y fecha</span>`, "Te toca: Luis (arte)", "Terminar y publicar").replace("<span class=\"bt s2\">","<span class=\"bt s2\" data-pk=\"8a\">")}</div>
<div class="kcol"><h6>⏳ Esperando al cliente <i>2</i></h6>${card("Promos de enero", "Horizonte · 6 publicaciones", `<span class="chip r" data-pk="8b">Vence mañana</span>`, "Empezó hace 2 h · 3 de 6 revisadas", "Recordar al cliente", "u")}${card("Menú 2027", "Casa Aurora · 4 publicaciones", `<span class="chip b">Quedan 4 días</span>`, "Aún no empieza", "Recordar al cliente")}</div>
<div class="kcol"><h6>🛠️ Cambios por hacer <i>1</i></h6>${card("Parrilla de diciembre", "Casa Aurora · 2.ª revisión", `<span class="chip o">Responder en 2 días</span>`, "<span data-pk=\"8c\">2 de 5 cambios hechos</span>", "Hacer 3 cambios", "w")}</div>
<div class="kcol"><h6>✅ Aprobadas <i>3</i></h6>${card("Otoño 2026", "Casa Aurora", `<span class="chip g" data-pk="8d">Aprobada el 28 nov</span>`, "6 publicaciones", "Descargar PDF")}${card("Black Friday", "Horizonte", `<span class="chip g">Aprobada el 21 nov</span>`, "4 publicaciones", "Descargar PDF")}</div>
</div></div></div>`, "stage")}${pk("1", "8a", "b")}${pk("2", "8b", "b")}${pk("3", "8c", "b")}${pk("4", "8d", "b")}</div>
<div class="calls"><div><span class="pin b">1</span><p><b>Una acción por tarjeta</b> con el verbo correcto: terminar, recordar, hacer cambios.</p></div><div><span class="pin b">2</span><p><b>Urgencia en color</b> (rojo: vence hoy o mañana) y «cuántos días quedan».</p></div><div><span class="pin b">3</span><p><b>Avance concreto:</b> «2 de 5 cambios hechos» y quién tiene pendiente.</p></div><div><span class="pin b">4</span><p><b>Estado del cliente:</b> si ya empezó la revisión y cuántas publicaciones lleva.</p></div></div>
${foot(8)}</section>`);

// 9 · Constructor propuesto
pages.push(`<section class="page">${hd("PROPUESTAS B y E", "Constructor en dos columnas y lista «Listo para publicar»", "Se arma a la izquierda, se ve como lo verá el cliente a la derecha")}
<div class="shotw">${browser("proyectos.311consultores.com/revisiones/…", `<div class="portal">${sidebar()}<div class="main2"><div class="rowb"><h4>Promos de enero <small class="gd">Guardado ✓</small></h4><span class="bt g big0" data-pk="9a">Publicar (5 de 6 listas)</span></div>
<div class="dbar">▸ Datos generales · Horizonte · Responder antes del 09 dic · Copy: Ana · Arte: Mariana <u>Editar</u></div>
<div class="c2">
<div><div class="sl2 on"><b>1</b> Promo 1 <i>✔</i></div><div class="sl2 sel"><b>2</b> 2×1 en café <i>✔</i></div><div class="sl2 bad"><b>3</b> Abrimos los domingos <i class="x" data-pk="9b">✖ Falta arte</i></div><div class="sl2"><b>4</b> Cierre <i>✔</i></div>
<div class="drop" data-pk="9c">⬆ Arrastra aquí imágenes o videos: se crea un slide por archivo</div>
<div class="chk"><b>Listo para publicar</b><p>✔ Copy en 5 de 6 · ✖ Slide 3: <u>falta arte</u></p><p>✔ Canales · ✔ Fechas · ✔ Tipo</p></div></div>
<div><div class="rowb"><span class="tabs2"><span class="on">Facebook</span><span>Instagram</span></span><span class="tabs2"><span class="on">Cuadrado</span><span>Vertical</span><span>Historia</span></span></div>${post(2, "Los martes el segundo café va por nuestra cuenta ☕☕ Ven con quien más quieras.")}<p class="hint c" data-pk="9d">Así lo verá el cliente · <u>Ver en modo cliente</u></p></div>
</div></div></div>`, "stage")}${pk(1, "9a", "b")}${pk(2, "9b", "b")}${pk(3, "9c", "b")}${pk(4, "9d", "b")}</div>
<div class="calls"><div><span class="pin b">1</span><p><b>Publicar con conteo:</b> el botón muestra cuántas están listas y se activa solo cuando todas lo están.</p></div><div><span class="pin b">2</span><p><b>✔ / ✖ por slide;</b> un clic en la ✖ abre ese slide en el campo que falta.</p></div><div><span class="pin b">3</span><p><b>Subida rápida:</b> arrastra varios archivos y se crean los slides.</p></div><div><span class="pin b">4</span><p><b>Vista previa en vivo</b> junto a lo que se escribe, con red y formato.</p></div></div>
${foot(9)}</section>`);

// 10 · Atajos
pages.push(`<section class="page">${hd("PROPUESTAS C y D", "Subida rápida y atajos de captura", "Escribir una vez, usar muchas")}
<div class="three">
<div class="dlg"><h5>⬆ Subida rápida</h5><p>Arrastras 6 archivos y el sistema crea 6 slides.</p><div class="thumbs"><div class="tn">${art(1, "t sq")}<small>1 imagen</small></div><div class="tn">${art(2, "t sq")}<small>3 imágenes</small></div><div class="tn"><div class="vid"><span class="pl">▶</span></div><small>1 video</small></div></div><p class="hint">Tipo sugerido: <b>Banner</b>, <b>Carrusel</b> o <b>Video</b>. Es un campo <b>editable</b>; «Anuncio» lo elige la persona.</p></div>
<div class="dlg"><h5>＋ Nueva revisión desde otra</h5><p class="qt">Copiar de: Parrilla de noviembre · Casa Aurora</p><p style="margin:0">Se copian:</p><p class="ok0">☑ Cliente y proyecto · ☑ Responsables de copy y arte · ☑ Correos · ☑ Slides (texto y tipo)</p><p class="ok0">☐ Arte · ☐ Fechas de publicación (se piden de nuevo)</p><p class="hint">Queda como <b>borrador</b>; no se envía nada al cliente.</p><span class="bt w">Crear borrador</span></div>
<div class="dlg"><h5>⚙ Aplicar a todos</h5><div class="rowb"><small>Canales</small><span class="c on">☑ Facebook</span><span class="c on">☑ Instagram</span></div><div class="rowb"><small>Fecha de publicación</small><span class="c">Sáb 12 dic</span></div><span class="bt s w">Aplicar a los 6 slides</span><hr style="width:100%;border:0;border-top:1px solid #eceef2"><div class="rowb"><b>Slide 2 · 2×1 en café</b><span class="bt o s2">⧉ Duplicar slide</span></div><p class="hint">El duplicado copia texto, tipo, canales y fecha; el arte se sube aparte.</p></div></div>
<div class="note g"><b>Tipo del slide:</b> hoy se elige a mano. En la propuesta el sistema lo <b>sugiere</b> al subir el arte (una imagen = Banner, varias = Carrusel, un video = Video), <b>pero el campo sigue editable</b> para cambiarlo (por ejemplo, a «Anuncio»).</div>${foot(10)}</section>`);

// 11 · Ajustes
pages.push(`<section class="page">${hd("PROPUESTA F", "Espacio de trabajo de ajustes", "Lo que pidió el cliente a la izquierda; el editor a la derecha. Guardar = listo")}
<div class="shotw">${browser("proyectos.311consultores.com/revisiones/…", `<div class="portal">${sidebar()}<div class="main2"><div class="rowb"><h4>Parrilla de diciembre · Cambios por hacer</h4><span><b class="cnt2">3 de 5 hechos</b> <span class="bt dis">Enviar al cliente</span></span></div>
<p class="hint" data-pk="11b">Faltan: <u>Publicación 3 · Imagen</u> y <u>Publicación 4 · Texto</u>. Cuando estén, «Enviar al cliente» se activa.</p>
<div class="c2"><div><div class="req"><b data-pk="11a">Lo que pidió el cliente</b><small>Texto · Publicación 1</small>Cambiar la fecha por «esta semana».<small>Imagen 2 · Publicación 1</small>La segunda imagen se ve oscura.</div>
<div class="req ok1"><b>Cambio 1 · Texto ✔ Listo</b><small>Nota para el cliente (opcional)</small><span class="inp s3">Quitamos la fecha y pusimos «esta semana».</span></div></div>
<div><div class="rowb"><span class="tabs2"><span class="on">Texto</span><span>Imagen</span></span><span class="gd">Guardado ✓</span></div><div class="inp tall2">Estrena nuestro menú de otoño ☕🍂 <mark>esta semana</mark> en todas las sucursales.</div><div class="cmp"><div class="a">${art(1, "t")}<small>Antes</small></div><div class="b" data-pk="11d">${art(2, "t")}<small>Ahora · se mostrará al cliente</small></div></div><span class="bt g w" data-pk="11c">Guardar y marcar como hecho</span></div></div></div></div>`, "stage")}${pk(1, "11a", "b")}${pk(2, "11b", "b")}${pk(3, "11c", "b")}${pk(4, "11d", "b")}</div>
<div class="calls"><div><span class="pin b">1</span><p><b>Lo pedido junto a lo que se hace:</b> sin saltar entre pestañas.</p></div><div><span class="pin b">2</span><p><b>Contador y faltantes con nombre:</b> «3 de 5 hechos» y cuáles faltan.</p></div><div><span class="pin b">3</span><p><b>Guardar = Listo ✔.</b> El ajuste se marca solo; se puede desmarcar si hubo error.</p></div><div><span class="pin b">4</span><p><b>Antes / Ahora</b> y aviso «el cliente verá la imagen nueva al devolver».</p></div></div>${foot(11)}</section>`);

// 12 · Avisos
pages.push(`<section class="page">${hd("PROPUESTAS H y G", "Avisos para el Content Manager y menos confusión", "La campanita ya existe: se usa también para este flujo, sin correos nuevos")}
<div class="two"><div><h3>🔔 Avisos en la campanita</h3><div class="bell">
<div class="bi">👀 <div><b>Casa Aurora empezó a revisar «Menú 2027»</b><small>hace 5 min</small></div></div>
<div class="bi">✅ <div><b>Horizonte aprobó la publicación 3 de «Promos de enero»</b><small>hace 1 h</small></div></div>
<div class="bi">💬 <div><b>Casa Aurora envió 5 cambios en «Parrilla de diciembre»</b><small>ayer</small></div></div>
<div class="bi">⏰ <div><b>«Promos de enero» lleva 2 días sin respuesta</b><small>Recordar por WhatsApp →</small></div></div></div>
<div class="note b"><b>Recordatorio con WhatsApp:</b> el mensaje sale ya escrito («Hola, te recordamos que tu revisión vence el 09 dic…»). No se envía nada solo.</div></div>
<div><h3>🧩 Pequeños detalles que evitan confusión</h3>${li([
 "<b>«Ronda 2» → «Segunda revisión»</b> en todas las pantallas del equipo.",
 "<b>Indicador «Guardado ✓»</b> visible mientras se escribe.",
 "<b>Aviso claro del arte nuevo:</b> «El cliente todavía no lo ve» hasta que se muestre.",
 "<b>Filtro «Las que me tocan»</b> (por responsable de copy o de arte).",
 "<b>Fecha límite en palabras</b> («vence mañana»), igual que ve el cliente.",
 "<b>Mensajes de error con enlace</b> al campo que falta, no solo el número de slide.",
])}</div></div>${foot(12)}</section>`);

// 13 · Activación y entrega
pages.push(`<section class="page">${hd("CÓMO LO ENTREGARÍAMOS", "Una sola actualización, con interruptor", "Para probarlo sin cambiar el trabajo de todos de golpe")}
<div class="three">
<div class="col"><h3>🔀 Interruptor (piloto)</h3>${li([
 "Se activa por <b>persona</b> en Configuración (solo Administrador): «Nuevo panel de Revisiones».",
 "Quien no lo tenga activo ve <b>el panel de siempre</b>.",
 "Se puede apagar en cualquier momento <b>sin perder información</b>.",
 "Aplica a Administrador, Editor, PROJECT 311 y TEAM 311. <b>El cliente no cambia.</b>",
])}</div>
<div class="col"><h3>🧱 Qué no cambia</h3>${li([
 "Estados de la revisión, versiones de copy y arte, tareas de ajustes y correos al cliente.",
 "Roles y permisos: quién crea, quién atiende, quién ve.",
 "El PDF de aprobación y el mensaje de WhatsApp.",
 "La base de datos: <b>no se prevé migración</b> (el interruptor usa los ajustes que ya existen).",
])}</div>
<div class="col"><h3>⚠️ Riesgos y cómo se cuidan</h3>${li([
 "<b>Cambiar hábitos:</b> el interruptor permite empezar con el Content Manager y ampliar después.",
 "<b>Duplicar revisión copiando de más:</b> se copia sin arte ni fechas y siempre queda en borrador.",
 "<b>Marcar «hecho» al guardar:</b> se puede desmarcar y queda en el historial.",
 "<b>Pruebas:</b> se prueban todos los flujos con un cliente de prueba antes de activarlo a más personas.",
])}</div></div>
<div class="note b"><b>Entrega:</b> todo en una sola actualización (tablero, constructor, ajustes y avisos). Al terminar te doy los pasos detallados para subirlo a cPanel, qué probar y cómo volver atrás, como siempre.</div>${foot(13)}</section>`);

// 14 · Decisiones
const q = (t) => `<div class="q"><span class="bx"></span><div>${t}</div></div>`;
pages.push(`<section class="page">${hd("DECISIONES", "Lo que necesito que confirmes", "Respóndelas con SÍ o NO")}
<div class="two"><div>
${q("¿El <b>tablero «Mi día»</b> reemplaza a la tabla como pantalla principal (con un botón para ver la tabla completa)?")}
${q("¿Usamos <b>«Publicación»</b> en lugar de «slide» también para el equipo?")}
${q("¿Los estados del equipo se muestran como <b>Por terminar, Esperando al cliente, Cambios por hacer y Aprobadas</b>?")}
${q("¿El constructor lleva <b>vista previa en vivo</b> a la derecha en computadora, y en celular como pestaña?")}</div><div>
${q("¿«Duplicar revisión» copia <b>textos, tipos, canales, responsables y correos</b>, pero <b>no el arte ni las fechas</b>?")}
${q("¿El recordatorio de «sin respuesta» es a los <b>2 días</b> y solo abre un mensaje de WhatsApp ya escrito (no envía solo)?")}
${q("¿El interruptor se activa <b>por persona</b> desde Configuración (Administrador)?")}
${q("¿Empezamos activándolo <b>solo para el Content Manager</b> y después para el resto del equipo?")}</div></div>
<div class="note g"><b>Cuando lo apruebes</b>, creo la rama del Evolutivo 27, lo programo todo en una sola actualización y te entrego los pasos de subida a cPanel.</div>${foot(14)}</section>`);

// ---------------------------------------------------------------- estilos
const extra = `
.mini2 { background:#fff; border-radius:4mm; padding:4mm; box-shadow:0 2mm 6mm rgba(20,40,80,.18); display:grid; gap:2mm; width:62mm; } .mini2 b { font-size:12pt; }
.mt { width:100%; border-collapse:collapse; font-size:6.4pt; background:#fff; border-radius:2mm; } .mt th { text-align:left; color:#6b7280; font-size:5.8pt; text-transform:uppercase; padding:1.4mm 1.6mm; border-bottom:1px solid #eceef2; } .mt td { padding:1.6mm; border-bottom:1px solid #f1f3f6; vertical-align:top; } .mt small { color:#6b7280; font-size:5.6pt; }
.bt.s2 { font-size:6.4pt; padding:.8mm 2.4mm; } .chip.r { background:#fde4e2; color:#b3261e; } .tabs2.in span { font-size:7pt; }
.meta3 { display:grid; grid-template-columns:repeat(3,1fr); gap:1.4mm; margin:2mm 0; } .meta3 span { background:#fff; border:1px solid #e3e7ee; border-radius:1.6mm; padding:1.4mm 2mm; font-size:6.4pt; color:#6b7280; } .meta3 .w2 { grid-column:span 2; }
.sl { background:#fff; border-radius:2.5mm; padding:2mm 2.8mm; font-size:7.6pt; margin-bottom:1.4mm; border:1px solid #eef0f4; } .sl b { background:#007aff; color:#fff; border-radius:50%; width:4.2mm; height:4.2mm; display:inline-flex; align-items:center; justify-content:center; font-size:6.4pt; margin-right:1.4mm; } .sl i { font-style:normal; font-size:6pt; background:#eef0f4; border-radius:99px; padding:.3mm 2mm; margin-left:1.5mm; } .sl u { text-decoration:none; float:right; color:#6b7280; } .sl.open { border-color:#007aff55; }
.g3 { display:grid; grid-template-columns:repeat(3,1fr); gap:1.6mm; margin:1.6mm 0; } .g3 small, .sl small { display:block; font-size:5.8pt; color:#6b7280; } .inp { border:1px solid #d9dee7; border-radius:1.4mm; padding:1.1mm 1.8mm; font-size:6.4pt; background:#fff; min-height:4.6mm; } .inp.tall2 { min-height:11mm; font-size:7pt; } .inp.s3 { display:inline-block; font-size:6.4pt; }
.adj { background:#f7f9fc; border-radius:2mm; padding:1.8mm 2.4mm; margin-top:1.6mm; font-size:7pt; } .adj p { margin:.6mm 0 1.2mm; font-size:7.6pt; } .adj label { font-size:6.6pt; margin:0 1.5mm; } .hint.c { text-align:center; }
.main2 { padding:3.5mm 5mm; overflow:hidden; } .main2 h4 { margin:0; font-size:11.5pt; } .gd { color:#1e7b3a; font-size:7pt; font-weight:700; margin-left:1.5mm; }
.dbar { background:#fff; border-radius:2mm; padding:1.6mm 3mm; font-size:6.8pt; color:#4b5563; margin:2mm 0; } .dbar u { text-decoration:none; color:#007aff; float:right; font-weight:700; }
.c2 { display:grid; grid-template-columns:1fr 1.15fr; gap:4mm; } .sl2 { background:#fff; border-radius:2mm; padding:1.8mm 2.5mm; font-size:7.4pt; margin-bottom:1.3mm; border:1px solid #eef0f4; } .sl2 b { background:#007aff; color:#fff; border-radius:50%; width:4mm; height:4mm; display:inline-flex; align-items:center; justify-content:center; font-size:6pt; margin-right:1.2mm; } .sl2 i { font-style:normal; float:right; color:#1e7b3a; font-size:6.4pt; } .sl2 i.x { color:#b3261e; font-weight:700; } .sl2.sel { border-color:#007aff; background:#eef5ff; } .sl2.bad { border-color:#e3232b; background:#fff5f5; }
.drop { border:1.2px dashed #9ab9ee; border-radius:2mm; padding:2.4mm; font-size:6.8pt; text-align:center; color:#0058c7; margin:1.6mm 0; } .chk { background:#e8f8ee; border-radius:2mm; padding:2mm 2.6mm; font-size:7pt; } .chk p { margin:.6mm 0 0; } .chk u { color:#b3261e; }
.bt.big0 { font-size:7.6pt; padding:1.4mm 3.5mm; }
.kb { display:grid; grid-template-columns:repeat(4,1fr); gap:2.5mm; margin-top:2mm; } .kcol { background:#eceff5; border-radius:2.6mm; padding:2mm; } .kcol h6 { margin:0 0 1.6mm; font-size:7.4pt; } .kcol h6 i { font-style:normal; background:#fff; border-radius:99px; padding:0 1.6mm; margin-left:1mm; } .kc { background:#fff; border-radius:2.2mm; padding:2mm 2.2mm; margin-bottom:1.6mm; font-size:7pt; display:grid; gap:.8mm; } .kc b { font-size:7.8pt; } .kc small { color:#6b7280; font-size:6pt; } .kc p { margin:0; font-size:6.4pt; color:#374151; } .kc.u { outline:1.4px solid #e3232b55; } .kc.w { outline:1.4px solid #ff950088; }
.cnt2 { color:#1e7b3a; font-size:8pt; margin-right:2mm; } .req { background:#f5f7fb; border-radius:2.4mm; padding:2mm 3mm; margin-bottom:2mm; font-size:7.4pt; display:grid; gap:.8mm; } .req small { color:#6b7280; font-size:6pt; } .req.ok1 { background:#e8f8ee; } .main2 .cmp { margin:2mm 0; } .main2 mark { background:#d9f6e1; }
.bell { display:grid; gap:2.2mm; } .bi { display:flex; gap:3mm; align-items:flex-start; background:#fff; border:1px solid #e3e7ee; border-radius:3mm; padding:2.8mm 3.5mm; font-size:10pt; box-shadow:0 1mm 3mm rgba(20,40,80,.07); } .bi small { display:block; color:#6b7280; font-size:8pt; }
.split.w15 { grid-template-columns:1.55fr 1fr; } .w15 .tabs2 span { font-size:6pt; padding:.4mm 1.8mm; } .w15 .main { padding:3.5mm 3.5mm; } .w15 .mt { font-size:6pt; } .w15 .bt.s2 { font-size:5.8pt; padding:.7mm 2mm; } .tabs2 span { white-space:nowrap; } .mt th, .mt td { white-space:normal; } .st { min-height:118mm; } .st p { font-size:10.4pt; } .main2 .post .art { aspect-ratio:2.3; } .c.on { font-size:8pt; padding:.6mm 3mm; } .ok0 { margin:0; font-size:9.4pt; } .dlg h5 { margin:0; font-size:11pt; }
`;
const css = baseCss + extra;
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Propuesta — Panel de Revisiones para el Content Manager</title><style>${css}</style></head><body>${pages.join("\n")}</body></html>`;
const outHtml = path.join(ROOT, "salida", "propuesta-content-manager.html");
const outPdf = path.join(ROOT, "Propuesta-Revisiones-CONTENT-MANAGER.pdf");
fs.mkdirSync(path.dirname(outHtml), { recursive: true });
fs.writeFileSync(outHtml, html);
const b = await launch();
const page = await b.newPage();
await page.goto(pathToFileURL(outHtml).href, { waitUntil: "load" });
await page.evaluate(() => {
  document.querySelectorAll(".pin[data-k]").forEach((pn) => {
    const wrap = pn.closest(".shotw"); const t = wrap?.querySelector(`[data-pk="${pn.dataset.k}"]`);
    if (!wrap || !t) { console.log("sin objetivo", pn.dataset.k); return; }
    const w = wrap.getBoundingClientRect(), r = t.getBoundingClientRect();
    pn.style.left = `${((r.right - w.left + 7) / w.width) * 100}%`; pn.style.top = `${((r.top - w.top + 2) / w.height) * 100}%`;
  });
});
await page.pdf({ path: outPdf, preferCSSPageSize: true, printBackground: true });
if (process.argv[2] === "png") {
  const dir = "/tmp/claude-0/cm"; fs.mkdirSync(dir, { recursive: true });
  await page.setViewportSize({ width: 1123, height: 794 });
  const n = await page.$$eval(".page", (p) => p.length);
  for (let i = 0; i < n; i++) { const el = (await page.$$(".page"))[i]; await el.screenshot({ path: `${dir}/p-${String(i + 1).padStart(2, "0")}.png` }); }
}
await b.close();
console.log("PDF:", outPdf, (fs.statSync(outPdf).size / 1024 / 1024).toFixed(1) + " MB");
