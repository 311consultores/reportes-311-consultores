// Mini manual visual para CLIENTES: cómo operar el panel de Revisiones.  Uso: node manual/mini-cliente.mjs
// Genera salida/mini-manual-clientes.html y Mini-manual-Revisiones-CLIENTES.pdf (usa las capturas con marcas numeradas de capturas/).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { launch, ROOT, SHOTS, ASSETS } from "./lib.mjs";

const img = (f) => pathToFileURL(f).href;
const shot = (n) => {
  const f = path.join(SHOTS, n + ".png");
  if (!fs.existsSync(f)) throw new Error("Falta la captura " + n);
  return img(f);
};
const logoFile = path.join(ASSETS, "logo-311.png");
const logo = fs.existsSync(logoFile) ? `<img class="logo" src="${img(logoFile)}" alt="311 Consultores">` : `<div class="logo-txt">311 CONSULTORES</div>`;
const VERSION = "Versión 1.0 · 20 de noviembre de 2026";

const mark = (n) => `<span class="mk">${n}</span>`;
const chip = (n, t) => `<div class="chip">${mark(n)}<span>${t}</span></div>`;
const foot = (n) => `<div class="foot"><span>Mini manual · Panel de Revisiones · 311 Consultores</span><span>${n}</span></div>`;
const head = (step, title, sub) => `<header class="ph"><span class="stepn">${step}</span><div><h2>${title}</h2><p>${sub}</p></div></header>`;

const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Mini manual — Panel de Revisiones</title>
<style>
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html { font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif; color: #1d1d1f; font-size: 10.5pt; line-height: 1.45; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; }
.page { width: 210mm; height: 297mm; padding: 16mm 15mm 14mm; position: relative; overflow: hidden; page-break-after: always; background: #fff; }
.page:last-child { page-break-after: auto; }
.foot { position: absolute; left: 15mm; right: 15mm; bottom: 8mm; display: flex; justify-content: space-between; font-size: 8pt; color: #8a8f98; }
.logo { max-height: 15mm; max-width: 60mm; object-fit: contain; }
.logo-txt { font-weight: 800; font-size: 16pt; color: #007aff; }

/* portada */
.cover { background: linear-gradient(160deg, #eaf3ff 0%, #ffffff 58%); padding: 22mm 20mm; display: flex; flex-direction: column; justify-content: space-between; }
.cover .c1 { position: absolute; right: -35mm; top: 95mm; width: 130mm; height: 130mm; border-radius: 50%; background: #007aff; opacity: .08; }
.cover .c2 { position: absolute; left: -45mm; bottom: -45mm; width: 120mm; height: 120mm; border-radius: 50%; background: #34c759; opacity: .09; }
.cover .logo { max-height: 20mm; max-width: 75mm; align-self: flex-start; position: relative; }
.cover .tag { display: inline-block; background: #007aff; color: #fff; padding: 2mm 5mm; border-radius: 99px; font-weight: 700; font-size: 10pt; margin-bottom: 7mm; }
.cover h1 { font-size: 40pt; line-height: 1.05; margin: 0 0 6mm; letter-spacing: -1pt; position: relative; }
.cover .sub { font-size: 15pt; color: #4b5563; max-width: 125mm; margin: 0; position: relative; }
.cover .row { display: flex; gap: 3mm; align-items: center; position: relative; flex-wrap: wrap; }
.cover .bub { width: 22mm; height: 22mm; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 22pt; background: #fff; box-shadow: 0 2mm 6mm rgba(0,80,200,.18); }
.cover .arr { color: #9db6d8; font-size: 16pt; font-weight: 700; }
.cover .meta { color: #6b7280; font-size: 9.5pt; position: relative; }

/* encabezado de página */
.ph { display: flex; gap: 5mm; align-items: center; margin-bottom: 6mm; padding-bottom: 4mm; border-bottom: 3px solid #007aff; }
.ph .stepn { flex: none; width: 15mm; height: 15mm; border-radius: 50%; background: #007aff; color: #fff; font-weight: 800; font-size: 20pt; display: flex; align-items: center; justify-content: center; box-shadow: 0 1.5mm 4mm rgba(0,122,255,.35); }
.ph h2 { margin: 0; font-size: 21pt; letter-spacing: -.4pt; line-height: 1.1; }
.ph p { margin: 1mm 0 0; color: #5b6472; font-size: 11pt; }

/* marcas numeradas como las de las capturas */
.mk { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 6mm; height: 6mm; border-radius: 50%; background: #e3232b; color: #fff; font-weight: 800; font-size: 9pt; }
.chips { display: grid; gap: 2.5mm; }
.chip { display: flex; gap: 3mm; align-items: flex-start; background: #f5f7fb; border-radius: 3mm; padding: 2.6mm 3.5mm; font-size: 9.8pt; }
.chip .mk { margin-top: .3mm; }
.shotbox { border: 1px solid #e3e7ee; border-radius: 4mm; overflow: hidden; background: #f5f5f7; box-shadow: 0 2mm 6mm rgba(20,40,80,.08); }
.shotbox img { display: block; width: 100%; }
.cap { text-align: center; font-size: 8.5pt; color: #6b7280; font-style: italic; margin: 1.5mm 0 0; }

/* camino */
.road { position: relative; margin-top: 2mm; }
.road:before { content: ""; position: absolute; left: 9.5mm; top: 8mm; bottom: 8mm; width: 1.2mm; background: linear-gradient(#007aff, #34c759); border-radius: 2mm; }
.stp { position: relative; display: flex; gap: 6mm; align-items: center; margin-bottom: 8mm; }
.stp .ic { flex: none; width: 20mm; height: 20mm; border-radius: 50%; background: #fff; border: 1.2mm solid #007aff; display: flex; align-items: center; justify-content: center; font-size: 19pt; position: relative; z-index: 1; box-shadow: 0 1.5mm 5mm rgba(0,80,200,.18); }
.stp.g .ic { border-color: #34c759; }
.stp .tx { flex: 1; background: #f5f7fb; border-radius: 4mm; padding: 3.5mm 5mm; }
.stp .tx > b { display: block; font-size: 12.5pt; margin-bottom: .5mm; }
.stp .tx span { color: #4b5563; font-size: 10pt; }
.stp .n { position: absolute; left: 14mm; top: -1.5mm; z-index: 2; width: 6.5mm; height: 6.5mm; border-radius: 50%; background: #007aff; color: #fff; font-size: 9pt; font-weight: 800; display: flex; align-items: center; justify-content: center; border: .6mm solid #fff; }
.stp.g .n { background: #34c759; }
.clock { display: inline-flex; align-items: center; gap: 2mm; background: #fff7e6; color: #8a5a00; border-radius: 99px; padding: 1.5mm 4mm; font-weight: 700; font-size: 9.5pt; margin-top: 1mm; }

/* maquetas */
.mail { border: 1px solid #dfe3ea; border-radius: 3.5mm; overflow: hidden; background: #fff; box-shadow: 0 2mm 6mm rgba(20,40,80,.08); font-size: 9.3pt; }
.mail .top { background: #f3f5f9; padding: 2.5mm 4mm; border-bottom: 1px solid #e3e7ee; color: #4b5563; font-size: 8.5pt; }
.mail .top b { color: #1d1d1f; font-size: 9.5pt; display: block; }
.mail .bd { padding: 4mm 5mm; }
.mail .bd p { margin: 0 0 2.5mm; }
.btn { display: inline-block; background: #007aff; color: #fff; font-weight: 700; padding: 2.2mm 5mm; border-radius: 99px; font-size: 9.5pt; }
.btn.g { background: #34c759; }
.btn.o { background: #fff; color: #1d1d1f; border: 1px solid #d5d9e0; }
.modal { border: 1px solid #e3e7ee; border-radius: 4mm; background: #fff; padding: 4.5mm 5mm; box-shadow: 0 3mm 9mm rgba(20,40,80,.14); }
.modal h4 { margin: 0 0 .5mm; font-size: 11.5pt; }
.modal .s { color: #6b7280; font-size: 8.8pt; margin-bottom: 2.5mm; }
.modal p { margin: 0 0 3mm; font-size: 9.5pt; line-height: 1.45; }
.modal .act { display: flex; gap: 2.5mm; justify-content: flex-end; }
.cards { display: grid; gap: 3mm; }
.card { display: flex; gap: 3.5mm; align-items: flex-start; border-radius: 3.5mm; padding: 3.5mm 4.5mm; }
.card .e { flex: none; font-size: 17pt; line-height: 1.1; }
.card > div > b { display: block; font-size: 10.8pt; margin-bottom: .3mm; }
.card span { font-size: 9.6pt; color: #374151; }
.card.b { background: #eaf3ff; } .card.v { background: #e8f8ee; } .card.n { background: #fff4e0; } .card.r { background: #fdecec; }
.pills { display: flex; gap: 2mm; flex-wrap: wrap; }
.pl { display: inline-flex; align-items: center; gap: 1.5mm; border-radius: 99px; padding: 1mm 3.2mm; font-size: 8.8pt; font-weight: 700; }
.pl.o { background: #ff9500; color: #fff; } .pl.v { background: #34c759; color: #fff; } .pl.ok { background: #e1f6e8; color: #1e7b3a; } .pl.az { background: #e3effe; color: #0058c7; }
.diff { font-size: 9.8pt; line-height: 1.6; }
.diff del { background: #fde3e3; color: #b3261e; text-decoration: line-through; padding: 0 1mm; border-radius: 1mm; }
.diff ins { background: #d9f6e1; color: #1e7b3a; text-decoration: none; padding: 0 1mm; border-radius: 1mm; font-weight: 600; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; align-items: start; }
.sec { font-size: 12pt; font-weight: 800; margin: 4mm 0 2mm; color: #0b3d91; }
.faq { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm; }
.faq div { border: 1px solid #e3e7ee; border-radius: 3.5mm; padding: 2.4mm 4mm; font-size: 9.4pt; }
.faq div > b { display: block; margin-bottom: .5mm; font-size: 10pt; }
.big { text-align: center; padding: 6mm 4mm; border-radius: 5mm; background: linear-gradient(135deg, #e8f8ee, #eaf3ff); }
.big .t { font-size: 19pt; font-weight: 800; letter-spacing: -.5pt; margin: 1mm 0; }
.big .u { color: #374151; font-size: 10.5pt; }
.st { display: grid; grid-template-columns: 44mm 1fr 34mm; gap: 3mm; align-items: center; padding: 1.3mm 0; border-bottom: 1px solid #eceef2; font-size: 9.2pt; }
.st:last-child { border-bottom: 0; }
.stl { display: inline-block; border-radius: 99px; padding: 1.2mm 3.4mm; font-weight: 700; font-size: 9pt; text-align: center; }
.stl.gr { background: #ececee; color: #52525b; } .stl.az { background: #e3effe; color: #0062cc; } .stl.na { background: #fff0db; color: #c93400; } .stl.ve { background: #e1f6e8; color: #248a3d; }
.stb { justify-self: end; background: #007aff; color: #fff; border-radius: 99px; padding: 1.2mm 3mm; font-size: 8.5pt; font-weight: 700; } .stb.o { background: #fff; color: #1d1d1f; border: 1px solid #d5d9e0; }
</style></head><body>

<!-- 1. PORTADA -->
<section class="page cover">
  <div class="c1"></div><div class="c2"></div>
  ${logo}
  <div>
    <span class="tag">Mini manual para clientes</span>
    <h1>Tu panel de<br>Revisiones</h1>
    <p class="sub">Revisa, comenta y aprueba las publicaciones de tus redes sociales en pocos minutos.</p>
  </div>
  <div>
    <div class="row">
      <div class="bub">📧</div><span class="arr">›</span><div class="bub">👀</div><span class="arr">›</span><div class="bub">💬</div><span class="arr">›</span><div class="bub">✅</div><span class="arr">›</span><div class="bub">🎉</div>
    </div>
    <p class="meta" style="margin-top:8mm">${VERSION} · Los datos de las imágenes son de ejemplo.</p>
  </div>
</section>

<!-- 2. EL CAMINO -->
<section class="page">
  ${head("★", "El camino de tu revisión", "Así avanza cada parrilla, de principio a fin")}
  <div class="road">
    <div class="stp"><span class="n">1</span><div class="ic">📧</div><div class="tx"><b>Recibes un correo</b><span>«Tienes una revisión pendiente». Con un clic en <b>Iniciar revisión</b> entras a tu panel.</span></div></div>
    <div class="stp"><span class="n">2</span><div class="ic">👀</div><div class="tx"><b>Revisas cada slide</b><span>Cada slide es una publicación: ves el <b>copy</b> (texto) y el <b>arte</b> (imagen, carrusel o video) tal como saldrá en redes.</span></div></div>
    <div class="stp"><span class="n">3</span><div class="ic">💬</div><div class="tx"><b>Comentas lo que quieras cambiar</b><span>Escribe tus comentarios en el copy o en el arte. Se guardan solos.</span></div></div>
    <div class="stp g"><span class="n">4</span><div class="ic">✅</div><div class="tx"><b>Apruebas lo que ya está bien</b><span>Con un botón verde aprobamos ese slide y queda listo para publicarse.</span></div></div>
    <div class="stp"><span class="n">5</span><div class="ic">📤</div><div class="tx"><b>Envías tus ajustes</b><span>Con un botón mandas todos tus comentarios a nuestro equipo. <span class="clock">⏱ Corregimos en 24 a 48 horas</span></span></div></div>
    <div class="stp g"><span class="n">6</span><div class="ic">🎉</div><div class="tx"><b>Revisas los cambios y apruebas</b><span>Te avisamos por correo, ves qué cambió y aprobamos. Cuando todo está aprobado, la revisión se cierra y puedes bajar un <b>PDF resumen</b>.</span></div></div>
  </div>
  ${foot(2)}
</section>

<!-- 3. PASO 1 -->
<section class="page">
  ${head("1", "Entra a tu revisión", "Desde el correo o desde la pestaña «Revisiones» de tu panel")}
  <div class="two">
    <div>
      <div class="mail">
        <div class="top">De: 311 Consultores<br><b>Tienes una revisión pendiente: Parrilla noviembre 2026</b></div>
        <div class="bd">
          <p>Hola,</p>
          <p>Preparamos la revisión <b>«Parrilla noviembre 2026»</b> con <b>3 publicaciones</b> para que revises los copys y artes. Responder antes del <b>12 nov 2026</b>.</p>
          <p>Entra al panel para iniciar la revisión, aprobar lo que esté bien y dejar tus comentarios:</p>
          <p><span class="btn">Iniciar revisión</span></p>
        </div>
      </div>
      <p class="cap">El correo que recibes cuando publicamos una revisión.</p>
    </div>
    <div>
      <div class="modal">
        <h4>¡Gracias por dedicarle tiempo a esta revisión!</h4>
        <div class="s">Parrilla noviembre 2026</div>
        <p>Te sugerimos terminarla en <b>una sola sesión</b>, sin dejarla a medias, para no retrasar la publicación de tu contenido. Tus comentarios se guardan solos.</p>
        <div class="act"><span class="btn o">Ahora no</span><span class="btn">Comenzar revisión</span></div>
      </div>
      <p class="cap">Al iniciar verás este aviso. Presiona «Comenzar revisión».</p>
    </div>
  </div>
  <div class="sec">Tu pestaña «Revisiones»</div>
  <div class="shotbox"><img src="${shot("e28-cliente-lista")}" alt=""></div>
  <div class="chips" style="margin-top:3.5mm">
    ${chip(2, "<b>Tres pestañas:</b> <b>Por revisar</b> (esperan tu respuesta), <b>En ajustes</b> (las estamos corrigiendo) y <b>Aprobadas</b>.")}
    ${chip(3, "<b>Tu revisión:</b> miniaturas de las publicaciones, cuántas llevas aprobadas y la <b>fecha límite</b> para responder.")}
    ${chip(4, "<b>Botón azul:</b> «Iniciar revisión» (o «Continuar revisión» si ya la empezaste).")}
  </div>
  ${foot(3)}
</section>

<!-- 4. PASO 2 -->
<section class="page">
  ${head("2", "Revisa cada slide", "Recorre las publicaciones una por una")}
  <div class="shotbox" style="width:92%;margin:0 auto"><img src="${shot("e29-cliente-visor")}" alt=""></div>
  <div class="chips" style="grid-template-columns:1fr 1fr;margin-top:3.5mm">
    ${chip(1, "<b>Tus slides.</b> Toca una miniatura para abrirla. El globo <span class='pl o'>💬 1</span> indica comentarios tuyos; la palomita <span class='pl v'>✔</span>, que ya está aprobado.")}
    ${chip(2, "<b>Copy:</b> el texto, tal como saldrá en la red social.")}
    ${chip(3, "<b>Arte:</b> la imagen, el carrusel (usa las flechas) o el video.")}
    ${chip(4, "<b>Aprobar slide:</b> lo damos por bueno y queda listo.")}
    ${chip(5, "<b>Tus comentarios:</b> pestañas <b>Copy</b>, <b>Arte</b> e <b>Historial</b>.")}
    ${chip(6, "<b>Enviar ajustes:</b> manda todo lo que comentaste al equipo.")}
  </div>
  <div class="sec">Para comentar</div>
  <div class="cards" style="grid-template-columns:1fr 1fr 1fr">
    <div class="card b"><div class="e">✍️</div><div><b>Comentar copy / arte</b><span>Presiona el botón y escribe qué cambiarías. Se guarda solo al escribir.</span></div></div>
    <div class="card b"><div class="e">🖼️</div><div><b>En un carrusel</b><span>Elige «Sobre la imagen N» para indicar cuál imagen.</span></div></div>
    <div class="card b"><div class="e">🎬</div><div><b>En un video</b><span>Escribe el segundo exacto donde quieres el cambio.</span></div></div>
  </div>
  <p class="cap" style="margin-top:2.5mm">Con <b>Simular vista en Facebook / Instagram</b> puedes ver cómo se verá la publicación en la red.</p>
  ${foot(4)}
</section>

<!-- 5. PASOS 3 y 4 -->
<section class="page">
  ${head("3", "Aprueba lo que ya está bien", "Un slide aprobado queda cerrado")}
  <div class="two">
    <div>
      <div class="shotbox"><img src="${shot("e30-cliente-aprobar")}" alt=""></div>
      <p class="cap">Al presionar «Aprobar slide» te pedimos confirmar. ${mark(1)} Sí, aprobar.</p>
    </div>
    <div class="cards">
      <div class="card v"><div class="e">✔</div><div><b>Aprobado = listo</b><span>Ya no podrás enviar más ajustes sobre ese slide. Si luego necesitas un cambio, pídelo en el <b>grupo de WhatsApp</b> de trabajo.</span></div></div>
      <div class="card n"><div class="e">⚠️</div><div><b>Comentarios sin enviar</b><span>No puedes aprobar un slide que tiene comentarios pendientes. Elimínalos o envíalos primero.</span></div></div>
    </div>
  </div>

  <div style="margin-top:3mm">
  ${head("4", "Envía tus ajustes", "Cuando termines de revisar todos los slides")}
  </div>
  <div class="two">
    <div class="cards">
      <div class="card b"><div class="e">📤</div><div><b>Presiona «Enviar ajustes (N)»</b><span>Arriba a la derecha. El número es cuántos comentarios mandas.</span></div></div>
      <div class="card n"><div class="e">☑️</div><div><b>Antes de enviar</b><span>Cada slide debe estar <b>aprobado</b> o con <b>comentarios</b>. Si te falta revisar alguno, el panel te lo avisa.</span></div></div>
      <div class="card v"><div class="e">📬</div><div><b>Te avisamos por correo</b><span>Mientras corregimos, tu revisión pasa a <b>«En ajustes»</b>. Te escribimos cuando esté lista.</span></div></div>
    </div>
    <div>
      <div class="modal">
        <h4>¡Recibimos tus ajustes!</h4>
        <div class="s">Parrilla noviembre 2026</div>
        <p>El tiempo promedio de corrección y ajuste es de <b>24 a 48 horas</b>, y buscaremos optimizar el tiempo de entrega. Te avisaremos por correo cuando estén listos para que los revises.</p>
        <div class="act"><span class="btn">Entendido</span></div>
      </div>
      <p class="cap">Este es el aviso que verás al enviar.</p>
    </div>
  </div>
  <div class="sec" style="margin-top:3mm">¿En qué estado está mi revisión?</div>
  <div style="border:1px solid #e3e7ee;border-radius:4mm;padding:0 5mm">
    <div class="st"><span class="stl gr">Pendiente de revisión</span><span>Te toca: aún no la empiezas.</span><span class="stb">Iniciar revisión</span></div>
    <div class="st"><span class="stl az">Revisión en curso</span><span>La empezaste y puedes seguir donde la dejaste.</span><span class="stb">Continuar revisión</span></div>
    <div class="st"><span class="stl na">En ajustes</span><span>Enviaste tus comentarios: estamos corrigiendo.</span><span class="stb o">Ver avance</span></div>
    <div class="st"><span class="stl az">Ajustado · por revisar</span><span>Ya corregimos: te toca revisar los cambios.</span><span class="stb">Revisar ajustes</span></div>
    <div class="st"><span class="stl ve">Aprobada</span><span>Todo aprobado. Puedes bajar el PDF resumen.</span><span class="stb o">Ver revisión</span></div>
  </div>
  ${foot(5)}
</section>

<!-- 6. PASO 5 y cierre -->
<section class="page">
  ${head("5", "Revisa los cambios y aprueba", "Te mostramos exactamente qué corregimos")}
  <div class="two">
    <div>
      <div class="mail">
        <div class="top">De: 311 Consultores<br><b>Tus ajustes están listos para revisar: Parrilla noviembre 2026</b></div>
        <div class="bd">
          <p>Hola Equipo,</p>
          <p>Ya realizamos los <b>2 ajustes</b> que nos pidieron en «Parrilla noviembre 2026» (ronda 1). Pueden revisarlos aquí:</p>
          <p><span class="btn">Revisar ajustes</span></p>
        </div>
      </div>
      <p class="cap">El correo cuando tus ajustes están listos.</p>
    </div>
    <div class="cards">
      <div class="card b"><div class="e">🔍</div><div><b>«Ver qué cambió»</b><span>En el copy, lo quitado y lo agregado aparecen resaltados.</span></div></div>
      <div class="card b"><div class="e">🖼️</div><div><b>«Ver el arte anterior»</b><span>Compara el arte nuevo con el que tenías.</span></div></div>
      <div class="card v"><div class="e">✔</div><div><b>«Resuelto por el equipo»</b><span>Cada comentario tuyo muestra esta marca cuando ya lo atendimos.</span></div></div>
    </div>
  </div>
  <div class="sec">Así se ve un cambio en el copy (ilustración)</div>
  <div class="modal diff">
    3 señales de que tu obra necesita <del>supervisión profesional</del> <ins>la supervisión de un especialista</ins>. <ins>¡Agenda tu visita hoy!</ins>
    <div style="margin-top:2.5mm" class="pills"><span class="pl ok">✔ Resuelto por el equipo: copy actualizado</span><span class="pl az">Ver qué cambió</span></div>
  </div>
  <p class="cap">Si algo no te convence, vuelve a comentar y repetimos el ciclo; si todo está bien, presiona <b>Aprobar slide</b>.</p>

  <div class="big" style="margin-top:4mm;padding:4mm">
    <div style="font-size:20pt">🎉</div>
    <div class="t">¡Revisión aprobada!</div>
    <div class="u">Cuando apruebas <b>todos</b> los slides, la revisión se cierra y queda en <b>Aprobadas</b>.<br>Ahí puedes presionar <b>Descargar PDF resumen</b>: cada slide con su copy, su arte y todos los comentarios.</div>
  </div>

  <div class="sec">Dudas frecuentes</div>
  <div class="faq">
    <div><b>¿Puedo dejarla a medias?</b>Sí, tus comentarios se guardan solos. Te sugerimos terminarla en una sola sesión para no retrasar tus publicaciones.</div>
    <div><b>¿Cuánto tardan los ajustes?</b>El promedio es de 24 a 48 horas. Te avisamos por correo.</div>
    <div><b>Aprobé un slide por error</b>Escríbenos en el grupo de WhatsApp de trabajo y lo reabrimos.</div>
    <div><b>¿Y si se me pasa la fecha?</b>Un día antes de la fecha límite te llega un correo recordatorio con lo que falta.</div>
  </div>
  ${foot(6)}
</section>
</body></html>`;

const outHtml = path.join(ROOT, "salida", "mini-manual-clientes.html");
const outPdf = path.join(ROOT, "Mini-manual-Revisiones-CLIENTES.pdf");
fs.mkdirSync(path.dirname(outHtml), { recursive: true });
fs.writeFileSync(outHtml, html);
const b = await launch();
const page = await b.newPage();
await page.goto(pathToFileURL(outHtml).href, { waitUntil: "load" });
await page.pdf({ path: outPdf, format: "A4", printBackground: true, preferCSSPageSize: true });
await b.close();
console.log("PDF:", outPdf, (fs.statSync(outPdf).size / 1024 / 1024).toFixed(1) + " MB");
