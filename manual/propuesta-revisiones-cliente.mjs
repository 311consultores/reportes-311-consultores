// Propuesta de rediseño del panel de Revisiones para CLIENTES (solo propuesta: no cambia el sistema).
// Uso: node manual/propuesta-revisiones-cliente.mjs   ->  manual/Propuesta-rediseno-Revisiones-CLIENTES.pdf
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { launch, ROOT, SHOTS, ASSETS } from "./lib.mjs";

const img = (f) => pathToFileURL(f).href;
const shot = (n) => img(path.join(SHOTS, n + ".png"));
const logo311 = img(path.join(ASSETS, "logo-311.png"));
const logoCliente = img(path.join(ASSETS, "logo-aurora.png"));
const FECHA = "1 de diciembre de 2026";

// ---------------------------------------------------------------- piezas reutilizables
const pin = (n, x, y, c = "b") => `<span class="pin ${c}" style="left:${x}%;top:${y}%">${n}</span>`;
const art = (n, cls = "") => {
  const A = [
    ["#ff9a3c", "#ff5e62", "Nuevo menú de otoño", "Casa Aurora"],
    ["#11998e", "#38ef7d", "2×1 en café los martes", "Casa Aurora"],
    ["#4776e6", "#8e54e9", "Abrimos los domingos", "Casa Aurora"],
  ][n - 1];
  return `<div class="art ${cls}" style="background:linear-gradient(135deg,${A[0]},${A[1]})"><b>${A[2]}</b><i>${A[3]}</i></div>`;
};
const post = ({ n = 1, channel = "Facebook", dots = 0, cur = 0, caption, small = false }) => `
<div class="post ${small ? "small" : ""}">
  <div class="ph"><img src="${logoCliente}" alt=""><div><b>Casa Aurora</b><span>${channel} · Se publica el jueves 14 nov</span></div></div>
  <p class="cap">${caption}</p>
  ${art(n)}
  ${dots ? `<div class="dots">${Array.from({ length: dots }, (_, i) => `<i class="${i === cur ? "on" : ""}"></i>`).join("")}</div>` : ""}
</div>`;
const browser = (url, inner, cls = "") => `<div class="browser ${cls}"><div class="bar"><i></i><i></i><i></i><span>${url}</span></div><div class="bd">${inner}</div></div>`;
const seg = (states) => `<div class="seg">${states.map((s) => `<i class="${s}"></i>`).join("")}</div>`;
const phone = (inner) => `<div class="phone"><div class="notch"></div><div class="scr">${inner}</div></div>`;
const hd = (tag, title, sub) => `<header class="hd"><span class="tag">${tag}</span><h2>${title}</h2><p>${sub}</p></header>`;
const foot = (n) => `<div class="foot"><span>Propuesta · Panel de Revisiones para clientes · 311 Consultores</span><span>${n}</span></div>`;
const li = (items) => `<ul class="ul">${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;
const sidebar = `<div class="side"><img src="${logo311}" alt=""><p class="cl">Casa Aurora</p><a>📄 Reportes</a><a class="on">🖼️ Revisiones <b>1</b></a><a>🧾 Facturas</a></div>`;

// ---------------------------------------------------------------- páginas
const pages = [];

// 1. Portada
pages.push(`<section class="page cover">
  <div class="c1"></div><div class="c2"></div>
  <div class="cl"><img class="logo" src="${logo311}" alt="311 Consultores">
    <div class="tx"><span class="tag">Propuesta de diseño · UX/UI</span>
      <h1>Revisar tus publicaciones,<br>tan fácil como<br>decir «sí» o «cámbialo»</h1>
      <p>Rediseño del panel de <b>Revisiones</b> para clientes: qué encontramos hoy, qué proponemos y cómo lo haríamos por etapas.</p></div>
    <p class="meta">${FECHA} · Documento de propuesta: <b>todavía no se ha programado nada</b> en el sistema.</p></div>
  <div class="art-col">
    <div class="m1">${post({ n: 1, caption: "Estrena nuestro menú de otoño ☕🍂 Disponible hasta el 30 de noviembre.", small: true })}</div>
    <div class="m2">${phone(`<div class="pt">Publicación 2 de 6</div>${seg(["ok", "cur", "", "", "", ""])}<div style="padding:2mm 3mm">${art(2, "sq")}</div><div class="sticky"><span class="bt g w">✅ Aprobar</span><span class="bt o w">✏️ Pedir cambio</span></div>`)}</div>
  </div>
  ${""}
</section>`);

// 2. En una página
pages.push(`<section class="page">${hd("RESUMEN", "La propuesta en una página", "Lo esencial, para decidir rápido")}
<div class="three">
  <div class="col"><h3>🔎 Qué encontramos</h3>${li([
    "El cliente enfrenta <b>tres columnas a la vez</b> (miniaturas, contenido y comentarios) y <b>dos lugares distintos</b> para comentar.",
    "Se usan palabras de agencia: <b>slide, copy, arte, ronda, ajustes</b>.",
    "Las <b>reglas están ocultas</b>: solo se explican cuando aparece un error, después de hacer clic.",
    "No hay un <b>«¿cuánto falta?»</b> ni un <b>resumen</b> antes de enviar: «Enviar ajustes» manda todo de inmediato.",
    "En el celular, los comentarios quedan hasta <b>el final de la página</b>.",
  ])}</div>
  <div class="col"><h3>💡 Qué proponemos</h3>${li([
    "<b>Una publicación por pantalla</b>, mostrada como se verá en Facebook o Instagram.",
    "<b>Dos botones grandes</b> siempre a la vista: «Aprobar» y «Pedir un cambio».",
    "<b>Barra de avance</b> («Publicación 3 de 6») y siempre un siguiente paso claro.",
    "<b>Pantalla «Revisa y envía»</b> con todo resumido antes de mandarlo.",
    "<b>Lenguaje de cliente</b> y diseño <b>móvil primero</b>.",
  ])}</div>
  <div class="col"><h3>🎯 Qué ganamos</h3>${li([
    "Clientes que <b>entienden sin explicación</b> y terminan en una sola sesión.",
    "<b>Menos mensajes</b> de «¿y ahora qué hago?» al equipo.",
    "<b>Menos errores</b>: nadie envía o aprueba por accidente.",
    "Comentarios <b>más claros</b> (texto vs. imagen, qué imagen, qué segundo): menos idas y vueltas.",
    "La <b>misma información</b> de hoy: sin cambios para el equipo interno.",
  ])}</div>
</div>
<div class="hv"><div class="h1"><b>Hoy</b><span>3 columnas a la vez</span><span>2 lugares para comentar</span><span>Jerga: slide, copy, arte, ronda</span><span>Se envía sin resumen</span></div><div class="ar">→</div><div class="h2"><b>Propuesta</b><span>1 publicación por pantalla</span><span>1 botón: «Pedir un cambio»</span><span>Lenguaje de cliente</span><span>Resumen «Revisa y envía»</span></div></div>
<div class="path"><span>1 · Entras</span><i>›</i><span>2 · Revisas una por una</span><i>›</i><span>3 · Apruebas o pides un cambio</span><i>›</i><span>4 · Revisas y envías</span><i>›</i><span class="g">5 · Te avisamos y listo</span></div>
${foot(2)}</section>`);

// 3. Recorrido de hoy
const stage = (n, t, d, f) => `<div class="st"><div class="n">${n}</div><b>${t}</b><p>${d}</p>${f ? `<div class="fr">⚠ ${f}</div>` : `<div class="fr okk">✔ Funciona bien</div>`}</div>`;
pages.push(`<section class="page">${hd("DIAGNÓSTICO", "El recorrido de hoy y dónde se atora", "Sigue al cliente desde que llega el correo hasta que ve sus cambios")}
<div class="journey">
  ${stage(1, "Recibe el correo", "«Tienes una revisión pendiente». Un botón lleva directo al visor.", "")}
  ${stage(2, "Entra a la lista", "Si no viene del correo, aterriza en «Reportes» y debe encontrar «Revisiones».", "La revisión pendiente no es lo primero que ve.")}
  ${stage(3, "Empieza", "Aviso de bienvenida con texto largo y un botón «Comenzar revisión».", "No dice cuánto tarda ni cuántas publicaciones son.")}
  ${stage(4, "Revisa un slide", "Tres columnas: miniaturas, copy y arte, y panel de comentarios.", "Mucha información al mismo tiempo.")}
  ${stage(5, "Comenta o aprueba", "Dos botones de comentar, pestañas Copy/Arte/Historial y «Aprobar slide» arriba.", "Dos maneras de comentar; la decisión no es obvia.")}
  ${stage(6, "Envía sus ajustes", "«Enviar ajustes (N)» manda todo sin pantalla de resumen.", "Reglas ocultas y sin confirmar qué se manda.")}
  ${stage(7, "Espera y revisa", "Avisos por correo; en la segunda ronda, «Ver qué cambió».", "No ve de un vistazo qué pidió vs. qué se hizo.")}
</div>
<div class="note b"><b>Lectura rápida:</b> el cliente se atora sobre todo en los pasos <b>4, 5 y 6</b>, justo donde toma decisiones. Lo que sí funciona (guardado automático, aviso por correo, aprobación con confirmación, simulador) lo conservamos.</div>
${foot(3)}</section>`);

// 4. Hoy: la lista
pages.push(`<section class="page">${hd("DIAGNÓSTICO · 1 de 2", "Hoy: la lista de revisiones", "Lo que ve el cliente al abrir «Revisiones» (captura real del portal con datos de ejemplo)")}
<div class="split">
  <div><div class="shotw"><img src="${shot("e28-cliente-lista")}" alt="">${pin("A", 4, 20, "r")}${pin("B", 27, 49, "r")}${pin("C", 9, 69, "r")}${pin("D", 33, 76, "r")}</div>
    <div class="note g"><b>Lo que ya funciona bien y conservamos:</b> el correo lleva directo a la revisión; la miniatura de cada publicación; la barra de avance; el aviso de bienvenida; y el guardado automático.</div></div>
  <div class="finds">
    <div class="fd"><span class="pin r inl">A</span><div><b>Pestañas con el vocabulario del sistema.</b> «Por revisar · 1», «En ajustes · 0», «Aprobadas · 0»: muestran contadores en cero y no dicen qué hacer.</div></div>
    <div class="fd"><span class="pin r inl">B</span><div><b>Jerga y estado poco claro.</b> «3 slide(s) · 0 aprobado(s)» y «Revisión en curso»: el cliente no sabe si le toca a él o al equipo.</div></div>
    <div class="fd"><span class="pin r inl">C</span><div><b>La fecha límite es texto pequeño.</b> Es la información más importante para el cliente y es la que menos destaca. No dice «quedan 3 días».</div></div>
    <div class="fd"><span class="pin r inl">D</span><div><b>El botón cambia de verbo según el estado:</b> «Iniciar revisión», «Continuar revisión», «Revisar ajustes», «Ver avance», «Ver revisión». Cinco palabras para una sola idea: <i>abrir</i>.</div></div>
    <div class="note n"><b>Además:</b> no hay una barra de progreso grande, ni «cuánto tardas» (por ejemplo «≈ 6 min»), ni una explicación de cómo funciona para quien entra por primera vez.</div>
  </div>
</div>${foot(4)}</section>`);

// 5. Hoy: el visor
pages.push(`<section class="page">${hd("DIAGNÓSTICO · 2 de 2", "Hoy: el visor de la revisión", "Donde el cliente toma las decisiones (captura real del portal con datos de ejemplo)")}
<div class="split wide">
  <div class="shotw"><img src="${shot("e29-cliente-visor")}" alt="">${pin(1, 5, 25, "r")}${pin(2, 24, 63, "r")}${pin(3, 46, 63, "r")}${pin(4, 71, 6, "r")}${pin(5, 78, 17, "r")}${pin(6, 91, 8, "r")}</div>
  <div class="finds sm">
    <div class="fd"><span class="pin r inl">1</span><div><b>Alta · Tres columnas a la vez.</b> Miniaturas + contenido + comentarios. En el celular se apilan y los comentarios quedan al final.</div></div>
    <div class="fd"><span class="pin r inl">2</span><div><b>Alta · Dos puertas para comentar.</b> Botones «Comentar copy / arte» <i>y además</i> las pestañas del panel derecho, cada una con su propio botón.</div></div>
    <div class="fd"><span class="pin r inl">3</span><div><b>Media · Copy y arte separados.</b> El cliente no ve la publicación como saldrá; el simulador está detrás de un botón.</div></div>
    <div class="fd"><span class="pin r inl">4</span><div><b>Alta · «Aprobar slide» queda en el encabezado,</b> entre etiquetas; «pedir cambio» no es un botón hermano.</div></div>
    <div class="fd"><span class="pin r inl">5</span><div><b>Media · Jerga y pestañas:</b> «Copy / Arte / Historial», «Ronda 2», «Ajustado · por revisar».</div></div>
    <div class="fd"><span class="pin r inl">6</span><div><b>Alta · «Enviar ajustes (2)» cuenta comentarios, no publicaciones,</b> y envía sin resumen. Las reglas («revisa todas antes de enviar») salen solo como error: <i>«Antes de enviar, revisa estos slides…»</i>.</div></div>
  </div>
</div>${foot(5)}</section>`);

// 6. Lenguaje + principios
pages.push(`<section class="page">${hd("BASES DEL DISEÑO", "Hablar como el cliente y 7 principios", "Un glosario sencillo y las reglas que guían cada pantalla")}
<div class="two">
  <div><h3>📖 Glosario: de «agencia» a «cliente»</h3>
  <table class="tb"><thead><tr><th>Hoy</th><th>Propuesta</th></tr></thead><tbody>
    <tr><td>Slide</td><td><b>Publicación</b></td></tr>
    <tr><td>Copy</td><td><b>Texto</b></td></tr>
    <tr><td>Arte</td><td><b>Imagen</b> o <b>video</b></td></tr>
    <tr><td>Ajustes</td><td><b>Cambios</b></td></tr>
    <tr><td>Ronda 2</td><td><b>Segunda revisión</b></td></tr>
    <tr><td>Historial</td><td><b>Conversación</b></td></tr>
    <tr><td>Pendiente de revisión</td><td><b>Falta tu respuesta</b></td></tr>
    <tr><td>Cambios solicitados</td><td><b>Pediste cambios</b></td></tr>
    <tr><td>Ajustado · por revisar</td><td><b>Ya hicimos tus cambios</b></td></tr>
    <tr><td>Aprobar slide</td><td><b>Aprobar esta publicación</b></td></tr>
    <tr><td>Enviar ajustes (2)</td><td><b>Enviar mis 2 cambios al equipo</b></td></tr>
  </tbody></table></div>
  <div><h3>🧭 Principios</h3>
  <ol class="pr">
    <li><b>Una decisión a la vez.</b> Una publicación por pantalla.</li>
    <li><b>Dos opciones claras.</b> «Aprobar» o «Pedir un cambio», siempre a la vista.</li>
    <li><b>Ver el resultado real.</b> La publicación como saldrá en la red social.</li>
    <li><b>Saber dónde estoy y qué sigue.</b> Avance «3 de 6» y un siguiente paso siempre visible.</li>
    <li><b>Nada se manda sin mirarlo.</b> Pantalla de resumen antes de enviar.</li>
    <li><b>Móvil primero.</b> Botones grandes, a la altura del pulgar.</li>
    <li><b>Ayuda a la mano.</b> Guía de 3 pasos y un botón «¿Dudas?» siempre disponibles.</li>
  </ol></div>
</div>${foot(6)}</section>`);

// 7. Propuesta 1: inicio
pages.push(`<section class="page">${hd("PROPUESTA 1", "Inicio: «Mis revisiones»", "Lo primero que ve el cliente: qué le toca hacer, para cuándo y un solo botón")}
<div class="stagew">${browser("reportes.311consultores.com/revisiones", `<div class="portal">${sidebar}<div class="main">
  <h4>Hola, Casa Aurora 👋</h4>
  <div class="hero"><div class="th">${art(1, "t")}${art(2, "t")}${art(3, "t")}</div>
    <div class="hb"><span class="chip o">Falta tu respuesta</span><h5>Parrilla de noviembre</h5><p>Tienes <b>6 publicaciones</b> por revisar.</p>
      <div class="meta2"><span>📅 Responde antes del <b>jueves 12 nov</b> · quedan 3 días</span><span>⏱ ≈ 6 minutos</span></div>
      <div class="prog"><i style="width:0"></i></div><small>0 de 6 revisadas</small></div>
    <div class="hcta"><span class="bt big">Empezar revisión →</span><small>Tus respuestas se guardan solas</small></div></div>
  <div class="how"><b>¿Cómo funciona?</b><span><em>1</em> Mira cada publicación</span><span><em>2</em> Apruébala o pide un cambio</span><span><em>3</em> Al final, envía tus cambios</span><u>✕</u></div>
  <h6>Otras revisiones</h6>
  <div class="row"><b>Parrilla de octubre</b><span class="chip b">Estamos haciendo tus 2 cambios</span><small>Te avisamos por correo · 24 a 48 h</small><a class="bt s">Ver avance</a></div>
  <div class="row"><b>Parrilla de septiembre</b><span class="chip g">Aprobada · 30 sep</span><small>6 publicaciones</small><a class="bt s">Descargar PDF</a></div>
</div></div>`, "tall")}${pin(1, 22, 30, "b")}${pin(2, 48, 41.5, "b")}${pin(3, 94.5, 31, "b")}${pin(4, 20, 57.5, "b")}</div>
<div class="calls">
  <div>${pin(1, 0, 0, "b").replace("position:absolute", "")}<p><b>La revisión urgente va primero</b>, en una tarjeta grande. Sin pestañas ni contadores en cero.</p></div>
  <div>${pin(2, 0, 0, "b")}<p><b>Fecha límite y tiempo estimado</b> en palabras: «quedan 3 días», «≈ 6 minutos».</p></div>
  <div>${pin(3, 0, 0, "b")}<p><b>Un solo botón</b> con un solo verbo. Si ya empezó: «Continuar». Los demás estados usan palabras humanas.</p></div>
  <div>${pin(4, 0, 0, "b")}<p><b>Guía de 3 pasos</b> la primera vez, que se puede cerrar. El menú resalta «Revisiones» cuando hay algo pendiente.</p></div>
</div>${foot(7)}</section>`);

// 8. Propuesta 2: revisión paso a paso
pages.push(`<section class="page">${hd("PROPUESTA 2", "Revisar paso a paso (escritorio)", "Una publicación por pantalla, vista como saldrá en la red social, con dos botones grandes")}
<div class="stagew">
${browser("reportes.311consultores.com/revisiones/parrilla-noviembre", `<div class="view">
  <div class="top"><span class="bk">← Mis revisiones</span><b>Parrilla de noviembre</b><div class="pg">${seg(["ok", "ok", "cur", "", "", ""])}<small>Publicación 3 de 6 · 2 aprobadas</small></div><span class="bt s">Terminar y enviar</span></div>
  <div class="cols">
    <div class="lf"><div class="tabs2"><span class="on">Facebook</span><span>Instagram</span></div>
      ${post({ n: 3, dots: 3, cur: 0, caption: "¡Ahora abrimos también los domingos! 🥐☕ Ven por tu desayuno con la familia. Te esperamos de 8:00 a 14:00.", channel: "Facebook" })}</div>
    <div class="rg"><div class="dec"><h5>¿Cómo la ves?</h5>
      <span class="bt g big w">✅ Aprobar esta publicación</span>
      <span class="bt o big w">✏️ Pedir un cambio</span>
      <p class="hint">Si la apruebas, ya no podrás pedir cambios en ella. Si algo no te convence, pídelo y lo corregimos.</p></div>
      <div class="mini"><b>Tus cambios en esta publicación</b><p>Todavía no pides ninguno.</p></div>
      <div class="nav2"><span>‹ Anterior</span><span class="n">Siguiente ›</span></div></div>
  </div></div>`, "stage")}
${pin(1, 61, 12.5, "b")}${pin(2, 27, 55, "b")}${pin(3, 56, 38, "b")}${pin(4, 85, 73, "b")}
</div>
<div class="calls c3">
  <div>${pin(1, 0, 0, "b")}<p><b>Avance siempre visible.</b> Verde = aprobada, naranja = pediste cambios, gris = falta. «Terminar y enviar» lleva al resumen.</p></div>
  <div>${pin(2, 0, 0, "b")}<p><b>La publicación como saldrá.</b> Texto e imagen juntos, con selector Facebook / Instagram, fecha de publicación y carrusel con puntos.</p></div>
  <div>${pin(3, 0, 0, "b")}<p><b>La decisión, dos botones hermanos.</b> Mismo tamaño, mismo lugar, sin etiquetas de por medio.</p></div>
  <div>${pin(4, 0, 0, "b")}<p><b>Navegación simple.</b> Anterior / Siguiente (y flechas del teclado). Al aprobar, pasa sola a la siguiente.</p></div>
</div>${foot(8)}</section>`);

// 9. Propuesta 3: pedir un cambio
pages.push(`<section class="page">${hd("PROPUESTA 3", "Pedir un cambio, sin adivinar", "Un solo lugar para pedirlo, y el sistema ayuda a precisar «qué» y «dónde»")}
<div class="three m3">
  <div class="mk"><h5>✍️ Cambio en el texto</h5>
    <div class="dlg"><b>¿Qué quieres cambiar?</b><div class="chs"><span class="c on">Texto</span><span class="c">Imagen o video</span></div>
      <div class="qt">“Ven por tu desayuno con la familia…”</div>
      <div class="ta">Cambiar «Te esperamos de 8:00 a 14:00» por «De 8:00 a 15:00».</div>
      <small class="ok">✔ Guardado automáticamente</small>
      <div class="rowb"><span class="bt s">+ Otro cambio</span><span class="bt">Listo</span></div></div></div>
  <div class="mk"><h5>🖼️ Cambio en una imagen del carrusel</h5>
    <div class="dlg"><b>¿Qué quieres cambiar?</b><div class="chs"><span class="c">Texto</span><span class="c on">Imagen o video</span></div>
      <div class="thumbs"><div class="tn">${art(1, "t")}<small>1</small></div><div class="tn sel">${art(2, "t")}<small>2 · elegida</small></div><div class="tn">${art(3, "t")}<small>3</small></div></div>
      <div class="ta">La imagen 2 se ve muy oscura, ¿pueden subirle el brillo?</div>
      <small class="ok">✔ Guardado automáticamente</small>
      <div class="rowb"><span class="bt s">+ Otro cambio</span><span class="bt">Listo</span></div></div></div>
  <div class="mk"><h5>🎬 Cambio en un video</h5>
    <div class="dlg"><b>¿Qué quieres cambiar?</b><div class="chs"><span class="c">Texto</span><span class="c on">Imagen o video</span></div>
      <div class="vid"><div class="pl">▶</div><div class="tl"><i style="width:34%"></i><em style="left:34%">📍</em></div><small>0:12 / 0:35</small></div>
      <span class="bt s w">📍 Marcar este momento (0:12)</span>
      <div class="ta">Aquí el logo aparece cortado.</div>
      <small class="ok">✔ Guardado automáticamente</small>
      <div class="rowb"><span class="bt s">+ Otro cambio</span><span class="bt">Listo</span></div></div></div>
</div>
<div class="note b"><b>Qué cambia:</b> hoy hay botones «Comentar copy / arte» y además pestañas con otros botones. En la propuesta hay <b>un solo botón</b> («Pedir un cambio») y el cliente elige <b>Texto</b> o <b>Imagen/video</b>. En un carrusel <b>toca la imagen</b> en lugar de usar un menú; en un video <b>marca el momento</b> con un botón (hoy existe «Usar el actual», pero escondido en el panel).</div>
${foot(9)}</section>`);

// 10. Propuesta 4: móvil
pages.push(`<section class="page">${hd("PROPUESTA 4", "Pensado para el celular", "Botones grandes abajo, a la altura del pulgar; una sola columna")}
<div class="phones">
  <div class="pw">${phone(`<div class="ph1"><img src="${logo311}" alt=""></div><div class="pad"><h6>Hola, Casa Aurora 👋</h6>
    <div class="hero m"><div class="th">${art(1, "t")}${art(2, "t")}${art(3, "t")}</div><span class="chip o">Falta tu respuesta</span><b>Parrilla de noviembre</b><small>6 publicaciones · ≈ 6 min</small><small>📅 Antes del <b>jueves 12 nov</b></small><div class="prog"><i style="width:0"></i></div><span class="bt big w">Empezar revisión →</span></div>
    <div class="row m"><b>Parrilla de octubre</b><span class="chip b">Haciendo tus 2 cambios</span></div></div>`)}<p>1 · Inicio</p></div>
  <div class="pw">${phone(`<div class="pt">Publicación 3 de 6</div>${seg(["ok", "ok", "cur", "", "", ""])}<div class="pad s">${post({ n: 3, dots: 3, cur: 0, caption: "¡Ahora abrimos también los domingos! 🥐☕", small: true })}</div><div class="sticky"><span class="bt g w">✅ Aprobar</span><span class="bt o w">✏️ Pedir cambio</span></div>`)}<p>2 · Revisar</p></div>
  <div class="pw">${phone(`<div class="pt">Publicación 3 de 6</div>${seg(["ok", "ok", "cur", "", "", ""])}<div class="dim"></div><div class="sheet"><i class="grip"></i><b>Pedir un cambio</b><div class="chs"><span class="c on">Texto</span><span class="c">Imagen o video</span></div><div class="ta">De 8:00 a 15:00, por favor.</div><small class="ok">✔ Guardado</small><span class="bt w">Listo</span></div>`)}<p>3 · Pedir un cambio</p></div>
  <div class="pw">${phone(`<div class="pt">Revisa y envía</div><div class="pad"><div class="cnt"><span class="g">✅ 4</span><span class="o">✏️ 2</span></div><div class="rs"><i>1</i><span>Aprobada</span><u class="g">✔</u></div><div class="rs"><i>2</i><span>Aprobada</span><u class="g">✔</u></div><div class="rs"><i>3</i><span>2 cambios</span><u class="o">✏️</u></div><div class="rs"><i>4</i><span>Aprobada</span><u class="g">✔</u></div><div class="rs"><i>5</i><span>Aprobada</span><u class="g">✔</u></div><div class="rs"><i>6</i><span>1 cambio</span><u class="o">✏️</u></div></div><div class="sticky"><span class="bt w">Enviar mis 3 cambios</span></div>`)}<p>4 · Resumen y envío</p></div>
</div>
<div class="note b"><b>Por qué importa:</b> la mayoría de los clientes revisa publicaciones desde el teléfono, y hoy en pantalla pequeña el panel de comentarios queda hasta abajo. En la propuesta los dos botones de decisión están <b>fijos abajo</b> y el cambio se pide en una <b>hoja deslizable</b> sobre la misma publicación.</div>
${foot(10)}</section>`);

// 11. Propuesta 5: resumen y envío
pages.push(`<section class="page">${hd("PROPUESTA 5", "Revisa y envía", "Una pantalla de resumen antes de mandar nada, y un cierre que dice «qué sigue»")}
<div class="two m2">
  <div><h5 class="cap2">A · Resumen antes de enviar</h5>
  ${browser("reportes.311consultores.com/revisiones/…/resumen", `<div class="sum"><h4>Revisa y envía</h4><p class="sub">Parrilla de noviembre</p>
    <div class="cnt"><span class="g">✅ 4 aprobadas</span><span class="o">✏️ 1 con cambios</span><span class="gr">⏳ 1 sin revisar</span></div>
    <div class="rs w2"><i>1</i><span>Nuevo menú de otoño</span><u class="g">Aprobada</u></div>
    <div class="rs w2"><i>2</i><span>2×1 en café los martes</span><u class="g">Aprobada</u></div>
    <div class="rs w2"><i>3</i><span>Abrimos los domingos</span><u class="o">1 cambio pedido</u></div>
    <div class="rs w2 warn"><i>6</i><span>Cierre de temporada</span><u class="gr">Falta revisar →</u></div>
    <div class="alert">Te falta <b>1 publicación</b> por revisar. Tócala para verla.</div>
    <span class="bt dis w">Enviar mis cambios al equipo</span></div>`, "short")}</div>
  <div><h5 class="cap2">B · Después de enviar</h5>
  ${browser("reportes.311consultores.com/revisiones/…/enviado", `<div class="sum ok2"><div class="big2">✔</div><h4>¡Listo! Recibimos tus cambios</h4><p class="sub">Parrilla de noviembre · 1 cambio en 1 publicación</p>
    <div class="tl2"><div class="s on"><i>1</i><b>Recibimos tus cambios</b><small>Hoy</small></div><div class="s"><i>2</i><b>Los hacemos</b><small>24 a 48 horas</small></div><div class="s"><i>3</i><b>Te avisamos por correo</b><small>Para que los veas</small></div><div class="s"><i>4</i><b>Los revisas y apruebas</b><small>Tú decides</small></div></div>
    <span class="bt s w">Volver a mis revisiones</span></div>`, "short")}</div>
</div>
<div class="note n"><b>Reglas que dejan de estar ocultas:</b> el botón de enviar se activa solo cuando <b>todas</b> las publicaciones tienen respuesta, y la pantalla dice <b>cuáles faltan</b> (hoy: un error después de hacer clic). Si el cliente aprobó todo y no pidió cambios, el botón dice <b>«Aprobar toda la revisión»</b>.</div>
${foot(11)}</section>`);

// 12. Propuesta 6: segunda revisión y aprobada
pages.push(`<section class="page">${hd("PROPUESTA 6", "Segunda revisión y aprobación", "Ver qué se pidió, qué se hizo y cerrar con un buen mensaje")}
<div class="two m2">
  <div><h5 class="cap2">A · «Hicimos tus cambios» — antes y ahora</h5>
  ${browser("reportes.311consultores.com/revisiones/…", `<div class="sum r2"><div class="ban">✔ Ya hicimos los cambios que pediste. Míralos y aprueba.</div>
    <div class="ba"><span>Antes</span><span class="on">Ahora</span></div>
    <div class="cmp"><div class="a">${art(3, "t")}<small>Texto: «de 8:00 a 14:00»</small></div><div class="a b">${art(3, "t")}<small>Texto: «de 8:00 a <mark>15:00</mark>»</small></div></div>
    <div class="req"><small>Pediste</small><b>«Cambiar horario a 8:00–15:00»</b><span class="chip g">✔ Lo hicimos</span></div>
    <div class="dd"><span class="bt g w">✅ Aprobar esta publicación</span><span class="bt o w">✏️ Aún falta algo</span></div></div>`, "short")}</div>
  <div><h5 class="cap2">B · Revisión aprobada</h5>
  ${browser("reportes.311consultores.com/revisiones/…/aprobada", `<div class="sum ok2"><div class="big2 g2">🎉</div><h4>¡Revisión aprobada!</h4><p class="sub">Parrilla de noviembre · 6 publicaciones</p>
    <div class="when"><b>Qué sigue</b><p>Publicaremos cada una el día indicado: la primera, el <b>jueves 14 nov</b>.</p></div>
    <span class="bt w">⬇ Descargar PDF resumen</span><span class="bt s w">Volver a mis revisiones</span></div>`, "short")}</div>
</div>
<div class="note b"><b>Lo que ya existe y reaprovechamos:</b> la comparación de texto («Ver qué cambió»), el arte anterior, la marca «Resuelto por el equipo» y el PDF resumen. La propuesta los <b>muestra en el lugar donde el cliente los necesita</b>, en lugar de dejarlos en enlaces pequeños y en la pestaña «Historial».</div>
${foot(12)}</section>`);

// 13. Detalles
pages.push(`<section class="page">${hd("DETALLES QUE SUMAN", "Mensajes claros, accesibilidad y ayuda", "Pequeños cambios que quitan dudas")}
<div class="two">
  <div><h3>✍️ Mensajes: hoy → propuesta</h3>
  <table class="tb sm"><thead><tr><th>Hoy</th><th>Propuesta</th></tr></thead><tbody>
    <tr><td>«Este slide tiene comentarios sin enviar. Elimínalos para poder aprobarlo, o envía tus ajustes.»</td><td><b>«Pediste un cambio en esta publicación. Para aprobarla, quita ese cambio; o continúa y envíalo al final.»</b></td></tr>
    <tr><td>«Antes de enviar, revisa estos slides (apruébalos o coméntalos): Slide 3, Slide 5»</td><td><b>«Te faltan 2 publicaciones por revisar: la 3 y la 5. Tócalas para verlas.»</b></td></tr>
    <tr><td>«No tienes comentarios para enviar. Si todo está bien, aprueba los slides.»</td><td><b>«No pediste cambios. Si todo está bien, aprueba toda la revisión.»</b></td></tr>
    <tr><td>Asunto: «Tienes una revisión pendiente: Parrilla noviembre»</td><td><b>«Tienes 6 publicaciones por revisar · responde antes del 12 nov»</b></td></tr>
  </tbody></table></div>
  <div><h3>♿ Accesibilidad y ayuda</h3>${li([
    "Texto base de <b>16 px</b> o más (hoy hay etiquetas de 9–11 px) y botones de <b>44 px</b> o más.",
    "<b>No depender solo del color</b>: cada estado lleva icono y palabra (✔ Aprobada, ✏️ Con cambios).",
    "Contraste suficiente en claro y oscuro; foco visible con teclado y flechas ← → para navegar.",
    "<b>Guía de 3 pasos</b> en la primera visita y siempre disponible en un botón <b>«?»</b>.",
    "Botón <b>«¿Dudas? Escríbenos»</b> que abre WhatsApp con un mensaje ya escrito (con el nombre de la revisión).",
    "<b>Deshacer</b> durante 10 segundos después de aprobar, para los toques accidentales.",
    "Guardado visible («✔ Guardado») y aviso claro si se pierde la conexión.",
  ])}</div>
</div>${foot(13)}</section>`);

// 14. Fases
const ph = (n, t, c, items, e) => `<div class="phase"><div class="pn">${n}</div><h4>${t}</h4><p class="eff">${c}</p><ul class="ul">${items.map((x) => `<li>${x}</li>`).join("")}</ul><div class="rt">${e}</div></div>`;
pages.push(`<section class="page">${hd("PLAN", "Cómo lo haríamos: tres etapas", "Cada etapa se puede subir y probar por separado; la primera ya mejora mucho sin cambiar la estructura")}
<div class="phases">
  ${ph("1", "Claridad rápida", "Esfuerzo: bajo", ["Cambiar el <b>vocabulario</b> en todas las pantallas del cliente.", "<b>Barra de avance</b> y estados en palabras claras.", "Tarjeta de inicio con <b>fecha límite</b> destacada y un solo botón.", "<b>Mensajes</b> de error y correos reescritos.", "<b>Guía de 3 pasos</b> y botón «¿Dudas?»."], "Mismo visor, mejor comunicado")}
  ${ph("2", "El nuevo visor", "Esfuerzo: medio-alto", ["<b>Una publicación por pantalla</b> con vista Facebook/Instagram.", "Botones <b>Aprobar / Pedir un cambio</b> y hoja para pedir el cambio.", "<b>Diseño móvil</b> con botones fijos abajo.", "Pantalla <b>Revisa y envía</b> y pantalla de cierre.", "<b>Deshacer</b> tras aprobar."], "Es el corazón de la propuesta")}
  ${ph("3", "Segunda vuelta y pulido", "Esfuerzo: medio", ["<b>Antes / Ahora</b> y «Pediste → Lo hicimos».", "Pantalla de <b>aprobada</b> con «qué sigue».", "Opcional: <b>avisos dentro del portal</b> para clientes (hoy solo correo).", "Medir y <b>ajustar</b> con lo que aprendamos."], "Cierra el ciclo")}
</div>
<div class="two m2" style="margin-top:5mm">
  <div class="note g"><b>Lo que NO cambia:</b> el flujo del equipo (crear, publicar, atender ajustes), los datos, los permisos ni los correos actuales. Casi todo es de pantalla; no se espera tocar la base de datos.</div>
  <div class="note b"><b>Cómo sabremos si funcionó:</b> tiempo en completar una revisión · % que la termina en una sola sesión · número de mensajes de dudas al equipo · % aprobado en la primera revisión · comentarios con «qué» y «dónde» claros.</div>
</div>${foot(14)}</section>`);

// 15. Decisiones
const q = (t) => `<div class="q"><span class="bx"></span><span>${t}</span></div>`;
pages.push(`<section class="page">${hd("DECISIONES", "Lo que necesito que decidas", "Respóndeme con el número y SÍ o NO. Con esto armo el plan de trabajo antes de programar nada")}
<div class="two">
  <div>
    ${q("<b>1.</b> ¿Cambiamos el vocabulario como en el glosario (publicación, texto, imagen o video, cambios)?")}
    ${q("<b>2.</b> ¿Mostramos <b>una publicación por pantalla</b> también en escritorio, no solo en celular?")}
    ${q("<b>3.</b> ¿La publicación se muestra <b>como saldrá en Facebook/Instagram</b> por defecto, con el texto como pie de foto?")}
    ${q("<b>4.</b> ¿Un solo botón <b>«Pedir un cambio»</b> que reemplace «Comentar copy / arte» y las pestañas?")}
    ${q("<b>5.</b> ¿Agregamos la pantalla <b>«Revisa y envía»</b> obligatoria antes de mandar los cambios?")}
    ${q("<b>6.</b> ¿Agregamos <b>«Deshacer» por 10 segundos</b> después de aprobar una publicación?")}
  </div>
  <div>
    ${q("<b>7.</b> ¿Mostramos el <b>tiempo estimado</b> («≈ 6 minutos», calculado por número de publicaciones)?")}
    ${q("<b>8.</b> ¿Agregamos la <b>guía de 3 pasos</b> en la primera visita y el botón «?»?")}
    ${q("<b>9.</b> ¿Agregamos el botón <b>«¿Dudas? Escríbenos»</b> a WhatsApp? (necesito el número o grupo)")}
    ${q("<b>10.</b> ¿Mostramos <b>«Antes / Ahora»</b> en la segunda revisión?")}
    ${q("<b>11.</b> ¿Hacemos <b>avisos dentro del portal</b> para clientes, además del correo? (es la parte más grande de la etapa 3)")}
    ${q("<b>12.</b> ¿Empezamos por la <b>etapa 1</b> y probamos con <b>un cliente piloto</b> antes de abrirlo a todos?")}
  </div>
</div>
<div class="note n" style="margin-top:6mm"><b>Importante:</b> esta propuesta no modifica el sistema. Cuando respondas, te entrego el plan de trabajo por etapas y, con tu visto bueno, empiezo por la etapa que elijas, en una rama aparte y sin tocar <b>main</b> sin tu confirmación.</div>
${foot(15)}</section>`);

// ---------------------------------------------------------------- estilos
const css = `
@page { size: A4 landscape; margin: 0; }
* { box-sizing: border-box; }
html { font-family: "Segoe UI","Helvetica Neue",Arial,sans-serif; color:#1d1d1f; font-size: 10.2pt; line-height:1.42; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
body { margin:0; }
.page { width:297mm; height:210mm; padding:11mm 13mm 11mm; position:relative; overflow:hidden; page-break-after:always; background:#fff; }
.page:last-child { page-break-after:auto; }
.foot { position:absolute; left:13mm; right:13mm; bottom:5mm; display:flex; justify-content:space-between; font-size:7.5pt; color:#8a8f98; }
.hd { margin-bottom:4mm; padding-bottom:2.5mm; border-bottom:2.5px solid #007aff; }
.hd .tag { display:inline-block; font-size:7.5pt; font-weight:800; letter-spacing:.8pt; color:#007aff; background:#e8f1ff; padding:.8mm 3mm; border-radius:99px; }
.hd h2 { margin:1.2mm 0 0; font-size:19pt; letter-spacing:-.4pt; line-height:1.1; }
.hd p { margin:.8mm 0 0; color:#5b6472; font-size:10pt; }
h3 { font-size:11.5pt; margin:0 0 2.5mm; color:#0b3d91; } h5 { margin:0 0 1.5mm; }
.ul { margin:0; padding-left:4.5mm; } .ul li { margin-bottom:2.4mm; }
.note { border-left:4px solid; border-radius:0 3mm 3mm 0; padding:2.6mm 4mm; font-size:9.3pt; margin-top:4mm; }
.note.b { background:#eef5ff; border-color:#007aff; } .note.n { background:#fff4e0; border-color:#ff9500; } .note.g { background:#e8f8ee; border-color:#34c759; }
.two { display:grid; grid-template-columns:1fr 1fr; gap:8mm; } .three { display:grid; grid-template-columns:1fr 1fr 1fr; gap:7mm; }
.three .col { background:#f5f7fb; border-radius:4mm; padding:4mm 5mm; }
.hv { display:grid; grid-template-columns:1fr 12mm 1fr; align-items:center; gap:3mm; margin-top:5mm; } .hv .h1,.hv .h2 { border-radius:4mm; padding:3mm 5mm; display:grid; grid-template-columns:auto 1fr 1fr; gap:1.2mm 5mm; font-size:9.6pt; } .hv .h1 { background:#fdecec; } .hv .h2 { background:#e8f8ee; } .hv b { grid-row:1/3; align-self:center; font-size:12pt; } .hv .ar { text-align:center; font-size:20pt; color:#7aa7e6; }
.path { display:flex; align-items:center; gap:2.5mm; margin-top:5mm; background:linear-gradient(90deg,#eaf3ff,#e8f8ee); border-radius:4mm; padding:3.5mm 5mm; font-weight:700; font-size:10pt; }
.path i { color:#7aa7e6; font-style:normal; font-size:14pt; } .path .g { color:#1e7b3a; }
.tb { width:100%; border-collapse:collapse; font-size:10.6pt; } .tb th { text-align:left; background:#f1f4fa; padding:2mm 3mm; font-size:9pt; color:#4b5563; } .tb td { padding:2.3mm 3mm; border-bottom:1px solid #eceef2; } .tb.sm td { font-size:9.6pt; vertical-align:top; padding:2.6mm 3mm; }
.pr { margin:0; padding-left:5.5mm; } .pr li { margin-bottom:4.2mm; font-size:11.4pt; }
/* portada */
.cover { background:linear-gradient(150deg,#e9f2ff 0%,#fff 60%); padding:0; }
.cover .c1 { position:absolute; right:-40mm; top:-30mm; width:170mm; height:170mm; border-radius:50%; background:#007aff; opacity:.08; }
.cover .c2 { position:absolute; right:60mm; bottom:-60mm; width:120mm; height:120mm; border-radius:50%; background:#34c759; opacity:.09; }
.cover .cl { position:absolute; left:18mm; top:14mm; bottom:14mm; width:150mm; display:flex; flex-direction:column; justify-content:space-between; }
.cover .logo { height:15mm; align-self:flex-start; object-fit:contain; }
.cover .tag { display:inline-block; font-size:8.5pt; font-weight:800; color:#fff; background:#007aff; padding:1.5mm 4mm; border-radius:99px; margin-bottom:5mm; }
.cover h1 { font-size:27pt; line-height:1.12; margin:0 0 5mm; letter-spacing:-.8pt; } .cover .tx p { font-size:12pt; color:#4b5563; max-width:135mm; margin:0; }
.cover .meta { font-size:8.8pt; color:#6b7280; margin:0; }
.cover .art-col { position:absolute; right:14mm; top:20mm; width:112mm; height:165mm; }
.cover .m1 { position:absolute; left:0; top:6mm; width:72mm; transform:rotate(-4deg); } .cover .m2 { position:absolute; right:0; top:30mm; width:56mm; transform:rotate(3deg); }
/* recorrido */
.journey { display:grid; grid-template-columns:repeat(7,1fr); gap:2.5mm; margin-top:5mm; }
.st { background:#f5f7fb; border-radius:3.5mm; padding:3.5mm; position:relative; min-height:102mm; } .st .n { width:7mm; height:7mm; border-radius:50%; background:#007aff; color:#fff; font-weight:800; display:flex; align-items:center; justify-content:center; margin-bottom:2mm; }
.st b { display:block; font-size:11pt; margin-bottom:1.5mm; } .st p { margin:0 0 2mm; font-size:9.6pt; color:#374151; }
.fr { position:absolute; left:2mm; right:2mm; bottom:2mm; background:#fdecec; color:#b3261e; border-radius:2.5mm; padding:2mm 2.4mm; font-size:9pt; font-weight:600; } .fr.okk { background:#e8f8ee; color:#1e7b3a; }
/* capturas */
.split { display:grid; grid-template-columns:1.2fr 1fr; gap:7mm; align-items:start; } .split.wide { grid-template-columns:1.25fr 1fr; }
.shotw { position:relative; border:1px solid #e3e7ee; border-radius:3mm; overflow:hidden; box-shadow:0 1.5mm 5mm rgba(20,40,80,.1); } .shotw img { display:block; width:100%; }
.pin { position:absolute; transform:translate(-50%,-50%); width:6.2mm; height:6.2mm; border-radius:50%; background:#007aff; color:#fff; font-weight:800; font-size:8.5pt; display:inline-flex; align-items:center; justify-content:center; border:.5mm solid #fff; box-shadow:0 .5mm 1.5mm rgba(0,0,0,.35); z-index:5; }
.pin.r { background:#e3232b; } .pin.inl { position:static; transform:none; flex:none; margin-top:.4mm; }
.finds { display:grid; gap:2.6mm; align-content:start; } .fd { display:flex; gap:3mm; align-items:flex-start; background:#f8f9fb; border-radius:3mm; padding:2.8mm 3.8mm; font-size:9.8pt; } .finds.sm .fd { font-size:9.2pt; padding:2.2mm 3.2mm; }
/* mockups */
.browser { border:1px solid #d9dee7; border-radius:3.5mm; overflow:hidden; background:#fff; box-shadow:0 2mm 7mm rgba(20,40,80,.14); }
.browser .bar { background:#eef0f5; padding:1.6mm 3mm; display:flex; align-items:center; gap:1.2mm; } .browser .bar i { width:2.2mm; height:2.2mm; border-radius:50%; background:#c9ced8; } .browser .bar span { margin-left:3mm; font-size:7pt; color:#6b7280; background:#fff; border-radius:2mm; padding:.6mm 4mm; }
.browser.tall .bd { height:118mm; } .browser.short .bd { height:118mm; } .browser.stage .bd { height:122mm; }
.portal { display:grid; grid-template-columns:34mm 1fr; height:100%; background:#f5f5f7; }
.side { background:#fff; padding:3mm 2.5mm; border-right:1px solid #eceef2; font-size:8pt; } .side img { height:6mm; display:block; margin-bottom:1.5mm; } .side .cl { color:#6b7280; font-size:7.2pt; margin:0 0 3mm; } .side a { display:block; padding:1.6mm 2mm; border-radius:2mm; margin-bottom:.8mm; } .side a.on { background:#e8f1ff; color:#0058c7; font-weight:700; } .side a b { background:#ff3b30; color:#fff; border-radius:99px; padding:0 1.5mm; font-size:6.8pt; margin-left:1mm; }
.main { padding:3.5mm 5mm; overflow:hidden; } .main h4 { margin:0 0 2.5mm; font-size:12pt; } .main h6 { margin:3mm 0 1.5mm; font-size:8.8pt; color:#4b5563; }
.hero { display:grid; grid-template-columns:34mm 1fr 38mm; gap:4mm; align-items:center; background:#fff; border-radius:4mm; padding:3.5mm; box-shadow:0 1mm 4mm rgba(20,40,80,.09); border:2px solid #007aff22; }
.th { display:grid; grid-template-columns:1fr 1fr 1fr; gap:1mm; } .art.t { aspect-ratio:1; border-radius:1.8mm; padding:1mm; } .art.t b { font-size:4.6pt; } .art.t i { display:none; }
.hb h5 { font-size:12pt; margin:1mm 0; } .hb p { margin:0 0 1.2mm; font-size:9pt; } .meta2 { display:flex; flex-direction:column; gap:.6mm; font-size:8pt; color:#374151; margin-bottom:1.5mm; } .hb small { color:#6b7280; font-size:7.4pt; }
.hcta { text-align:center; } .hcta small { display:block; margin-top:1.2mm; font-size:7pt; color:#6b7280; }
.prog { height:1.8mm; background:#e5e8ee; border-radius:99px; overflow:hidden; margin-bottom:.8mm; } .prog i { display:block; height:100%; background:#34c759; }
.chip { display:inline-block; border-radius:99px; padding:.6mm 3mm; font-size:7.6pt; font-weight:700; } .chip.o { background:#fff0db; color:#b25e00; } .chip.b { background:#e3effe; color:#0058c7; } .chip.g { background:#e1f6e8; color:#1e7b3a; }
.bt { display:inline-block; background:#007aff; color:#fff; font-weight:700; font-size:8.2pt; padding:1.6mm 4mm; border-radius:99px; text-align:center; } .bt.g { background:#34c759; } .bt.o { background:#fff; color:#1d1d1f; border:1.2px solid #c9ced8; } .bt.s { background:#eef5ff; color:#0058c7; } .bt.dis { background:#d1d5db; color:#fff; } .bt.big { font-size:10pt; padding:2.6mm 6mm; } .bt.w { display:block; width:100%; } 
.how { display:flex; align-items:center; gap:4mm; background:#fff8e6; border-radius:3mm; padding:2mm 4mm; margin-top:3mm; font-size:8pt; } .how em { font-style:normal; display:inline-flex; width:4.5mm; height:4.5mm; border-radius:50%; background:#ff9500; color:#fff; font-weight:800; align-items:center; justify-content:center; margin-right:1.2mm; font-size:7pt; } .how u { margin-left:auto; text-decoration:none; color:#9ca3af; }
.row { display:flex; align-items:center; gap:3mm; background:#fff; border-radius:3mm; padding:2mm 3.5mm; margin-bottom:1.5mm; font-size:8.6pt; } .row b { min-width:38mm; } .row small { flex:1; color:#6b7280; } .row .bt { font-size:7.4pt; padding:1mm 3mm; }
.calls { display:grid; grid-template-columns:1fr 1fr 1fr 1fr; gap:4mm; margin-top:4mm; } .calls.c3 { grid-template-columns:1fr 1fr 1fr 1fr; } .calls > div { font-size:9.6pt; display:flex; gap:2.5mm; align-items:flex-start; } .calls p { margin:0; } .calls .pin { position:static; transform:none; flex:none; }
.stagew { position:relative; } .art { aspect-ratio:1.45; border-radius:2.5mm; color:#fff; padding:3mm; display:flex; flex-direction:column; justify-content:flex-end; } .art.sq { aspect-ratio:1; } .art b { font-size:11pt; line-height:1.1; text-shadow:0 .4mm 1.5mm rgba(0,0,0,.25); } .art i { font-style:normal; font-size:7pt; opacity:.9; }
.post { background:#fff; border:1px solid #e3e7ee; border-radius:3mm; padding:2.5mm; } .post .ph { display:flex; align-items:center; gap:2mm; margin-bottom:1.5mm; } .post .ph img { height:7mm; width:7mm; border-radius:50%; object-fit:contain; border:1px solid #eceef2; background:#fff; } .post .ph b { display:block; font-size:8.6pt; } .post .ph span { font-size:6.8pt; color:#6b7280; } .post .cap { margin:0 0 2mm; font-size:8.4pt; } .post .art { aspect-ratio:1.25; } .post.small .cap { font-size:7.4pt; } .post.small .art b { font-size:9pt; } .dots { display:flex; justify-content:center; gap:1.2mm; margin-top:1.5mm; } .dots i { width:1.8mm; height:1.8mm; border-radius:50%; background:#d1d5db; } .dots i.on { background:#007aff; }
.view .top { display:flex; align-items:center; gap:4mm; padding:2.5mm 4mm; border-bottom:1px solid #eceef2; font-size:8.6pt; } .view .top b { font-size:9.6pt; } .view .bk { color:#0058c7; font-weight:600; } .view .pg { margin-left:auto; text-align:right; } .view .pg small { font-size:7.2pt; color:#4b5563; } .view .top .bt { font-size:7.4pt; padding:1.2mm 3mm; }
.seg { display:flex; gap:1mm; margin:1mm 0; } .seg i { flex:1; height:2mm; border-radius:99px; background:#e5e8ee; } .seg i.ok { background:#34c759; } .seg i.cur { background:#007aff; } .seg i.chg { background:#ff9500; } .view .pg .seg { width:62mm; margin-left:auto; }
.lf .post .art { aspect-ratio:2.1; } .cols { display:grid; grid-template-columns:1.1fr 1fr; gap:6mm; padding:4mm 6mm; background:#f5f5f7; height:104mm; overflow:hidden; } .tabs2 { display:flex; gap:1.5mm; margin-bottom:2mm; } .tabs2 span { border:1px solid #d1d5db; border-radius:99px; padding:.7mm 3mm; font-size:7.6pt; background:#fff; } .tabs2 .on { background:#1d1d1f; color:#fff; border-color:#1d1d1f; }
.dec { background:#fff; border-radius:4mm; padding:4mm; box-shadow:0 1mm 4mm rgba(20,40,80,.1); display:grid; gap:2mm; } .dec h5 { font-size:11pt; margin:0; } .hint { font-size:7.4pt; color:#6b7280; margin:0; } .mini { margin-top:3mm; background:#fff; border-radius:3mm; padding:2.5mm 3.5mm; font-size:8pt; } .mini p { margin:.5mm 0 0; color:#6b7280; } .nav2 { display:flex; justify-content:space-between; margin-top:3mm; font-size:8.2pt; color:#4b5563; } .nav2 .n { color:#0058c7; font-weight:700; }
.m3 .mk h5 { font-size:11.2pt; margin-bottom:2.5mm; } .bt { font-size:9pt; } .dlg { background:#fff; border:1px solid #e3e7ee; border-radius:4mm; padding:5mm; display:grid; gap:3mm; box-shadow:0 2mm 6mm rgba(20,40,80,.1); font-size:10pt; } .chs { display:flex; gap:1.5mm; } .c { border:1.2px solid #d1d5db; border-radius:99px; padding:1mm 3.5mm; font-size:9.2pt; } .c.on { background:#007aff; border-color:#007aff; color:#fff; font-weight:700; } .qt { background:#f5f7fb; border-radius:2mm; padding:2mm 3mm; font-size:9.2pt; color:#4b5563; font-style:italic; } .ta { border:1.5px solid #007aff; border-radius:2.5mm; padding:2.5mm 3mm; min-height:19mm; font-size:9.6pt; } small.ok { color:#1e7b3a; font-size:8.6pt; } .rowb { display:flex; justify-content:space-between; }
.thumbs { display:grid; grid-template-columns:1fr 1fr 1fr; gap:2mm; } .tn { text-align:center; } .tn small { font-size:7pt; color:#6b7280; } .tn.sel .art { outline:2.5px solid #007aff; outline-offset:1px; } .tn.sel small { color:#0058c7; font-weight:700; }
.vid { background:#111827; border-radius:2.5mm; height:30mm; position:relative; color:#fff; display:flex; flex-direction:column; justify-content:flex-end; padding:2mm 3mm; } .vid .pl { position:absolute; left:50%; top:42%; transform:translate(-50%,-50%); font-size:16pt; opacity:.85; } .tl { background:#4b5563; height:1.6mm; border-radius:99px; position:relative; } .tl i { display:block; height:100%; background:#fff; border-radius:99px; } .tl em { position:absolute; top:-3.5mm; font-style:normal; font-size:9pt; transform:translateX(-50%); } .vid small { font-size:7pt; margin-top:1mm; }
.phones { display:grid; grid-template-columns:repeat(4,1fr); gap:6mm; justify-items:center; margin-top:2mm; } .pw p { text-align:center; font-weight:700; font-size:9pt; margin:2mm 0 0; }
.phone { width:52mm; height:106mm; border:1.6mm solid #1d1d1f; border-radius:7mm; background:#fff; position:relative; overflow:hidden; box-shadow:0 2mm 6mm rgba(20,40,80,.2); } .phone .notch { position:absolute; left:50%; top:0; transform:translateX(-50%); width:16mm; height:3.5mm; background:#1d1d1f; border-radius:0 0 3mm 3mm; z-index:3; } .phone .scr { height:100%; background:#f5f5f7; padding-top:5mm; position:relative; }
.phone .pt { text-align:center; font-weight:700; font-size:8pt; padding:1mm 0; background:#fff; } .phone .seg { padding:0 3mm; background:#fff; margin:0; padding-bottom:1.5mm; } .phone .pad { padding:2.5mm 3mm; } .phone .pad.s { padding-top:2mm; } .ph1 { background:#fff; padding:1mm 3mm; } .ph1 img { height:5mm; } .phone h6 { margin:0 0 2mm; font-size:9pt; }
.hero.m { grid-template-columns:1fr; gap:1.2mm; padding:2.5mm; text-align:left; } .hero.m b { font-size:9pt; } .hero.m small { font-size:7pt; color:#4b5563; } .row.m { flex-direction:column; align-items:flex-start; gap:1mm; margin-top:2mm; padding:2mm 2.5mm; font-size:8pt; } .row.m b { min-width:0; }
.sticky { position:absolute; left:0; right:0; bottom:0; background:#fff; border-top:1px solid #e5e7eb; padding:2.2mm 3mm 3mm; display:grid; gap:1.5mm; } .sticky .bt { font-size:8pt; padding:2mm; }
.dim { position:absolute; inset:5mm 0 0 0; background:rgba(0,0,0,.35); } .sheet { position:absolute; left:0; right:0; bottom:0; background:#fff; border-radius:4mm 4mm 0 0; padding:2mm 3.5mm 3.5mm; display:grid; gap:1.8mm; font-size:8pt; z-index:2; } .grip { display:block; width:10mm; height:1mm; background:#d1d5db; border-radius:99px; margin:0 auto; } .sheet .ta { min-height:16mm; font-size:7.8pt; }
.cnt { display:flex; gap:2mm; margin-bottom:3mm; font-size:9pt; font-weight:700; } .cnt span { padding:.8mm 3mm; border-radius:99px; background:#eef0f4; } .cnt .g { background:#e1f6e8; color:#1e7b3a; } .cnt .o { background:#fff0db; color:#b25e00; } .cnt .gr { background:#eef0f4; color:#4b5563; }
.rs { display:flex; align-items:center; gap:2.5mm; background:#fff; border-radius:2.5mm; padding:1.8mm 2.5mm; margin-bottom:1.2mm; font-size:7.8pt; } .rs i { font-style:normal; font-weight:800; width:4.5mm; height:4.5mm; border-radius:50%; background:#eef0f4; display:inline-flex; align-items:center; justify-content:center; font-size:7pt; } .rs span { flex:1; } .rs u { text-decoration:none; font-weight:700; font-size:7.6pt; } .rs u.g { color:#1e7b3a; } .rs u.o { color:#b25e00; } .rs u.gr { color:#4b5563; } .rs.w2 { font-size:9.6pt; padding:2.8mm 3.5mm; margin-bottom:2mm; } .rs.warn { outline:2px solid #ff9500; background:#fffaf0; }
.m2 .cap2 { font-size:10pt; margin:0 0 2mm; color:#0b3d91; } .sum { padding:6mm 9mm; text-align:left; } .sum h4 { margin:0; font-size:15pt; } .sum .sub { color:#6b7280; margin:.5mm 0 4mm; font-size:9.6pt; } .alert { background:#fff4e0; border-radius:2.5mm; padding:2.4mm 3.5mm; font-size:9.4pt; margin:3mm 0; }
.sum.ok2 { text-align:center; padding-top:7mm; } .big2 { width:15mm; height:15mm; border-radius:50%; background:#34c759; color:#fff; font-size:20pt; font-weight:800; display:flex; align-items:center; justify-content:center; margin:0 auto 3mm; } .big2.g2 { background:#e8f8ee; font-size:22pt; }
.tl2 { display:grid; gap:1.6mm; margin:3mm 0 4mm; text-align:left; } .tl2 .s { display:grid; grid-template-columns:6mm 1fr auto; gap:2.5mm; align-items:center; background:#f5f7fb; border-radius:2.5mm; padding:2.4mm 3.5mm; font-size:9.6pt; } .tl2 .s i { font-style:normal; width:5mm; height:5mm; border-radius:50%; background:#c9ced8; color:#fff; font-weight:800; display:flex; align-items:center; justify-content:center; font-size:7pt; } .tl2 .s.on i { background:#34c759; } .tl2 small { color:#6b7280; font-size:7.4pt; }
.when { background:#f5f7fb; border-radius:3mm; padding:2.5mm 4mm; margin:2mm 0 3.5mm; text-align:left; font-size:8.6pt; } .when p { margin:.5mm 0 0; } .sum.ok2 .bt { margin-bottom:1.8mm; }
.sum.r2 { padding:4mm 6mm; font-size:9.4pt; } .ban { background:#e1f6e8; color:#1e7b3a; border-radius:2.5mm; padding:2mm 3mm; font-weight:700; font-size:8.4pt; margin-bottom:2.5mm; } .ba { display:inline-flex; border:1px solid #d1d5db; border-radius:99px; overflow:hidden; margin-bottom:2mm; } .ba span { padding:.8mm 4mm; font-size:8pt; } .ba .on { background:#007aff; color:#fff; font-weight:700; }
.cmp { display:grid; grid-template-columns:1fr 1fr; gap:3mm; margin-bottom:3mm; } .cmp .art.t { aspect-ratio:2.3; } .cmp .art.t b { font-size:8pt; } .cmp .a small { display:block; margin-top:1mm; font-size:7.4pt; color:#4b5563; } .cmp .b small { color:#1e7b3a; font-weight:700; } mark { background:#d9f6e1; color:#1e7b3a; border-radius:1mm; padding:0 .8mm; }
.req { background:#f5f7fb; border-radius:2.5mm; padding:2mm 3mm; margin-bottom:2.5mm; font-size:8.2pt; display:grid; gap:.6mm; } .req small { color:#6b7280; font-size:7pt; } .dd { display:grid; grid-template-columns:1fr 1fr; gap:2mm; }
.phases { display:grid; grid-template-columns:repeat(3,1fr); gap:6mm; margin-top:3mm; } .phase { background:#f5f7fb; border-radius:4mm; padding:5mm 5.5mm; position:relative; min-height:104mm; font-size:10.4pt; } .phase .pn { position:absolute; right:4mm; top:3mm; font-size:30pt; font-weight:800; color:#007aff22; } .phase h4 { margin:0; font-size:12pt; } .phase .eff { margin:0 0 3mm; font-size:9.4pt; color:#b25e00; font-weight:700; } .phase .rt { position:absolute; left:5mm; right:5mm; bottom:4mm; font-size:9.4pt; font-weight:700; color:#0058c7; }
.q { display:flex; gap:3.5mm; align-items:flex-start; margin-bottom:5mm; font-size:11.2pt; } .q .bx { flex:none; width:5.5mm; height:5.5mm; border:1.5px solid #9ca3af; border-radius:1.2mm; margin-top:.5mm; }
`;

const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Propuesta — Panel de Revisiones para clientes</title><style>${css}</style></head><body>${pages.join("\n")}</body></html>`;
const outHtml = path.join(ROOT, "salida", "propuesta-revisiones-cliente.html");
const outPdf = path.join(ROOT, "Propuesta-rediseno-Revisiones-CLIENTES.pdf");
fs.mkdirSync(path.dirname(outHtml), { recursive: true });
fs.writeFileSync(outHtml, html);
const b = await launch();
const page = await b.newPage();
await page.goto(pathToFileURL(outHtml).href, { waitUntil: "load" });
await page.pdf({ path: outPdf, preferCSSPageSize: true, printBackground: true });
await b.close();
console.log("PDF:", outPdf, (fs.statSync(outPdf).size / 1024 / 1024).toFixed(1) + " MB");
