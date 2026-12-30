# Despliegue en cPanel (Banahosting) — reportes.311consultores.com

Guía para publicar el sistema en un hosting compartido con cPanel. Docker no aplica aquí; se usa la
función **Setup Node.js App** de cPanel y una base **MySQL/MariaDB** (probado con MariaDB 10.6).

> Esta guía se preparó sin acceso a tu cPanel. El paquete se probó en Windows (arranca, lee la base y
> genera el PDF), pero **no se ha probado en el servidor de Banahosting**. Sigue primero el paso 0.

## 0. Verifica qué incluye tu plan (5 minutos)

En el panel de cPanel busca:

| Necesitas | Dónde se ve | Si no está |
|---|---|---|
| **Setup Node.js App** (Node 20 o superior) | sección *Software* | Pide a soporte que lo habiliten o pasa a un VPS (ver `DEPLOY.md`, que usa Docker) |
| **MySQL Databases** + *phpMyAdmin* | sección *Bases de datos* | Es lo habitual en cPanel; si faltara, pide a soporte que lo habiliten |
| **SSL/TLS Status** (AutoSSL) | sección *Seguridad* | Imprescindible: la sesión usa cookie `secure`, sin HTTPS no se puede iniciar sesión |
| **Terminal** o SSH (opcional) | *Avanzado* | No es obligatorio, todo se puede hacer con el Administrador de archivos |

Además averigua con soporte: versión de Node disponible, límite de memoria (LVE) y tamaño máximo de
subida de peticiones (las evidencias en video pueden pesar hasta 100 MB).

## 1. Generar el paquete (en tu computadora)

```bash
npm run package:cpanel
```

Crea la carpeta `dist-cpanel/` con:
- `app/` — la aplicación compilada (incluye `node_modules` mínimos y los motores de Prisma para RHEL/CloudLinux).
- `database/schema.sql` — estructura de la base de datos.

Comprime `dist-cpanel/app` en un `.zip` (clic derecho, *Comprimir en archivo ZIP*). El `.env` local **no** viaja en el paquete.

## 2. Subdominio y HTTPS

1. cPanel, *Dominios* (o *Subdominios*): crea `reportes.311consultores.com`. Si ya existe, déjalo apuntando
   a una carpeta cualquiera; la app de Node tomará el control del dominio en el paso 5.
2. cPanel, *SSL/TLS Status*: ejecuta **Run AutoSSL** y confirma que el subdominio tenga candado.

## 3. Base de datos

1. cPanel, *MySQL Databases*:
   - Crea la base (cPanel antepone tu usuario: `usuario_reportes`).
   - Crea un usuario con contraseña larga (sin espacios; evita `@ : / ? #` o codifícalos en la URL).
   - Asigna el usuario a la base con **todos los privilegios**.
2. Abre *phpMyAdmin*, selecciona la base, pestaña **Importar**, elige `database/schema.sql` y ejecuta (o pega su contenido en la pestaña **SQL**).
3. Crea el primer administrador. En tu computadora:

   ```bash
   node scripts/hash-password.mjs "tu-correo@311consultores.com" "Tu Nombre" "UnaContraseñaLarga123!"
   ```

   Copia el `INSERT` que imprime, pégalo en la pestaña SQL de phpMyAdmin (con la base seleccionada) y ejecútalo. Después podrás crear
   los demás usuarios desde la propia aplicación.

Tu `DATABASE_URL` queda así (host `localhost`, puerto 3306). `connection_limit` evita pasar el tope de conexiones del hosting compartido:

```
mysql://usuario_dbuser:CONTRASEÑA@localhost:3306/usuario_reportes?connection_limit=5
```

## 4. Subir los archivos

1. *Administrador de archivos*: crea la carpeta `reportes311` **fuera de `public_html`** (en tu directorio home).
2. Sube el `.zip` a `reportes311/` y extráelo para que quede `reportes311/app/server.js`.
3. Crea también `reportes311-uploads/` (en el home) para las evidencias, si no vas a usar S3.

## 5. Crear la aplicación Node.js

cPanel, *Setup Node.js App*, **Create Application**:

| Campo | Valor |
|---|---|
| Node.js version | la más alta disponible (mínimo 20) |
| Application mode | Production |
| Application root | `reportes311/app` |
| Application URL | `reportes.311consultores.com` |
| Application startup file | `server.js` |

> No pulses *Run NPM Install*: el paquete ya trae todo. Si cPanel reemplaza la carpeta `node_modules`
> por un enlace simbólico, elimina ese enlace y vuelve a subir la carpeta `node_modules` del `.zip`.

En **Environment variables** agrega (botón *Add variable*):

| Variable | Valor |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | la URL del paso 3 |
| `AUTH_SECRET` | texto aleatorio de 32+ caracteres (genera uno con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
| `UPLOADS_DIR` | `/home/TU_USUARIO/reportes311-uploads` |
| `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `GMAIL_SENDER` | ver paso 6 |

No definas `MAIL_DRY_RUN` en producción. Si prefieres S3 / Spaces, define `S3_ENDPOINT`, `S3_REGION`,
`S3_BUCKET`, `S3_ACCESS_KEY_ID` y `S3_SECRET_ACCESS_KEY` y omite `UPLOADS_DIR`.

Pulsa **Save** y luego **Restart**. Abre https://reportes.311consultores.com e inicia sesión.

## 6. Gmail (envío de reportes)

1. En https://console.cloud.google.com crea un proyecto (con la cuenta de Google Workspace de 311).
2. *APIs y servicios, Biblioteca*: habilita **Gmail API**.
3. *Pantalla de consentimiento OAuth*: tipo **Interno** (Workspace), nombre de la app, correo de soporte.
4. *Credenciales, Crear credenciales, ID de cliente OAuth*: tipo **Aplicación de escritorio**. Copia el
   Client ID y el Client secret.
5. En tu computadora, en el .env define GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET y GMAIL_SENDER
   (la cuenta que enviará), y ejecuta `npm run gmail:token`. Abre la URL que imprime, autoriza con esa
   cuenta, y el script guarda GMAIL_REFRESH_TOKEN en tu .env sin mostrarlo.
6. Prueba el envío: `npm run gmail:test -- tu-correo@dominio.com`.
7. Copia las cuatro variables GMAIL_* del .env a *Environment variables* del paso 5 y reinicia la app.
8. Prueba en producción: aprueba un reporte de prueba y usa **Enviar por correo** hacia una dirección tuya.

> Si la pantalla de consentimiento no es **Interna**, Google caduca el refresh token a los 7 días. Con
> Workspace y tipo Interno no caduca (salvo que se revoque o se cambie la contraseña de la cuenta).
## 7. Lista de verificación después de publicar

- [ ] https://reportes.311consultores.com carga con candado y redirige a `/login`.
- [ ] Inicias sesión con el administrador del paso 3.
- [ ] Creas un cliente con proyecto y un reporte; el folio se genera (`311XXX001`).
- [ ] Escribes en una actividad y aparece «Guardado»; recargas y el texto sigue.
- [ ] Subes una imagen como evidencia y se ve.
- [ ] «Ver PDF» muestra el reporte con la imagen.
- [ ] Apruebas y envías por correo a tu propia dirección; llega con el PDF adjunto.

## 8. Si algo falla

- **Diagnóstico rápido:** abre `https://reportes.311consultores.com/api/health`. Muestra si faltan variables y si
  la base de datos responde. Para ver el detalle del error agrega la variable `HEALTH_TOKEN` en la app y abre
  `/api/health?token=TU_VALOR` (bórrala cuando termines).
- **`Cannot find module '@prisma/client-<código>'`:** el paquete se compiló con Turbopack. `npm run package:cpanel`
  ya usa webpack (`--webpack`) y verifica que no queden enlaces simbólicos; vuelve a generar y subir el paquete.
- **Página de error de Passenger / 503:** revisa el log de la app. Está en `reportes311/app/stderr.log`
  o en el enlace *Open log* de *Setup Node.js App*.
- **`Query engine library ... not found` / error de Prisma:** el servidor usa otra versión de OpenSSL. Ejecuta
  `openssl version` en Terminal y avísame (añadimos ese motor en `prisma/schema.prisma`).
- **`AUTH_SECRET no está definido`:** falta la variable de entorno; guarda y reinicia.
- **No puedes iniciar sesión pero la contraseña es correcta:** casi siempre es falta de HTTPS (cookie `secure`).
- **Falla al subir videos grandes:** el servidor corta peticiones grandes. Pide a soporte subir el límite,
  o usa S3/Spaces y mantén los videos pequeños.
- **Error de memoria al generar PDF:** el límite (LVE) del plan es bajo; pide a soporte aumentarlo.

## 9. Actualizar la aplicación

1. `git pull`, luego `npm run package:cpanel`. Genera `dist-cpanel/app` (para subir) y `dist-cpanel/database/migraciones/`
   (una migración por archivo).
2. **Antes de subir el código**, si hubo cambios de base de datos, ejecuta en phpMyAdmin (pestaña **SQL**, con la base
   seleccionada) **solo** los archivos de `migraciones/` que aún no hayas aplicado, en orden de nombre. No repitas
   `schema.sql` completo. Haz un respaldo de la base antes (cPanel, *Backup*).
3. En el Administrador de archivos, borra el contenido de `reportes311/app` (**conserva** `reportes311-uploads/`), sube el
   `.tar.gz` del nuevo paquete y extráelo.
4. *Setup Node.js App*, **Restart**. Revisa `/api/health`.

### Evolutivo 1 (7 oct 2026)
- **Migración:** `20261007182221_evolutivo1.sql`. Agrega los consecutivos de folio, el título de actividad, la tabla de
  evidencias (hasta 3 por actividad; **conserva** la evidencia que ya tenía cada actividad), la recuperación de contraseña,
  la configuración y el modo oscuro por usuario.
- **Folios:** el formato nuevo es `PREFIJO + consecutivo + DDMMAA` (por ejemplo `LAJ001071026`). Los reportes anteriores
  conservan su folio; el consecutivo de cada cliente inicia en 001 con el primer reporte nuevo.
- **Después de actualizar:** entra como Administrador a **Configuración** y carga el logo de 311 Consultores; en
  **Clientes y proyectos** puedes agregar el logo de cada cliente con «Agregar logo».
- **Variable opcional `APP_URL`** (por ejemplo `https://reportes.311consultores.com`): fija la dirección que usan los enlaces
  de los correos. Si no la defines, se deduce de la petición.

### Evolutivo 3 (12 oct 2026) — registro público de clientes
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, pega y ejecuta
  `database/migraciones/20261012164939_evolutivo3.sql`. Agrega los datos fiscales y de contacto a `Client` y crea
  `ClientRegistration`.
- **Rutas nuevas:** `/registro` (formulario público, sin sesión) y `/registros` (revisión; Admin y Editor).
- **Enlace para clientes:** `https://reportes.311consultores.com/registro`. El Admin puede activarlo o desactivarlo en
  *Registro de clientes*.
- **Variable opcional `REGISTRO_NOTIFY_EMAIL`:** quién recibe el aviso de cada registro nuevo (por defecto
  `admon@311consultores.com`).
- La Constancia de Situación Fiscal solo la ven Admin y Editor. Al aprobar un registro se crea el cliente en el catálogo.

### Evolutivo 4 · Etapa 1 (16 oct 2026) — facturas y recibos
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta
  `database/migraciones/20261016155034_evolutivo4a.sql`. Crea las tablas `Invoice` e `InvoiceLog`.
- **Variable nueva `CRON_TOKEN`** (Setup Node.js App › Environment variables): una clave larga inventada por ti
  (solo letras y números, 30 o más caracteres). Protege la ruta del aviso diario de facturas vencidas.
  Opcional: `FACTURAS_ALERT_EMAIL` (por defecto `admon@311consultores.com`).
- **Tarea programada (cPanel › Cron Jobs):** una vez al día, con este comando (cambia `TU_CRON_TOKEN`):
  `curl -s "https://reportes.311consultores.com/api/cron/facturas?token=TU_CRON_TOKEN" > /dev/null 2>&1`
  Revisa vencidas y manda UN correo a Administración con la lista (una vez por día, solo si hay vencidas).
  Para probarlo sin esperar, abre esa misma dirección en el navegador agregando `&force=1`.
- **Rutas nuevas:** `/facturas`, `/facturas/[id]`, `/facturas/datos-bancarios`, `/api/facturas/export` (Excel/CSV)
  y `/api/cron/facturas`.
- **Después de actualizar:** el Administrador captura los datos bancarios en *Facturas › Datos bancarios*
  (no van en el código ni en GitHub).

### Evolutivo 4 · Etapa 2 (16 oct 2026) — cajas, reparto y gastos (solo Administrador)
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta
  `database/migraciones/20261016174317_evolutivo4b.sql`. Agrega la columna `distribution` a `Invoice` y crea las tablas
  `LedgerEntry`, `Expense` y `Movement`. No hay variables de entorno nuevas.
- **Menú nuevo «Finanzas»** (solo Admin): *Resumen* (cajas, utilidad individual, ingresos y egresos por mes), *Gastos*,
  *Movimientos* y *Porcentajes*. La exportación está en `/api/finanzas/export`.
- **Después de actualizar, en este orden:**
  1. *Finanzas › Porcentajes*: revisa los porcentajes (vienen de fábrica: nómina 45, ahorro 3, navidad 2, gastos 10,
     DEV 30, IVA 50/25/25 y 50 % de la utilidad para cada socio).
  2. *Finanzas › Movimientos › Saldo inicial*: captura lo que ya hay en cada caja (efectivo y banco).
  3. Si ya había facturas **Pagadas** de la Etapa 1, en *Porcentajes* aparece el botón «Repartir cobros anteriores»:
     úsalo UNA vez para que esos cobros también entren a las cajas.
- **Desde ahora**, cada factura o recibo que se marca como Pagada reparte su dinero en las cajas de forma automática.

### Evolutivo 5 · Etapa A (16 oct 2026) — menú, filtros y cards
- **Sin migración de base de datos y sin variables nuevas:** basta reemplazar la carpeta `app` y reiniciar.
- **Menú nuevo** agrupado: *Operación* (Reportes, Clientes y proyectos, Registro de clientes), *Administración*
  (Facturas, Finanzas) y, abajo, *Configuración* (General, Log —antes «Eliminaciones»— y Usuarios). En celular y tableta
  el menú se oculta tras un botón.
- **Reportes:** por defecto se ve el mes en curso (más los reportes abiertos de meses anteriores). El selector de periodo
  está a la derecha de los filtros de estatus.
- **Clientes y proyectos** pasa a cards, con ventanas emergentes para cada acción.
- **Login y pantallas públicas:** solo el logo y el subtítulo «Portal de Operaciones».

### Evolutivo 5 · Etapa B (16 oct 2026) — rol TEAM 311
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta
  `database/migraciones/20261016201537_evolutivo5b.sql`. Agrega el rol TEAM_311, la foto y el cumpleaños de los usuarios,
  los proyectos asignados (`UserProject`), los consultores ligados a cada reporte y las solicitudes de edición (`EditRequest`).
- **Variable opcional `TEAM_NOTIFY_EMAILS`:** a quién se avisa cuando un TEAM 311 termina un reporte (separados por coma).
  Por defecto: `admon@311consultores.com,necesito@311consultores.com`.
- **Después de actualizar:** en *Configuración › Usuarios* (Admin o Editor) crea a cada TEAM 311 con su foto, cumpleaños y los
  proyectos que puede trabajar. Los proyectos nuevos NO se asignan solos.
- Las fotos se guardan en la carpeta de evidencias (`perfiles/`), así que entran en los respaldos de esa carpeta.

### Evolutivo 6 · Etapa 1 (19 oct 2026) — correos en pills, nombre y apellido, responsable de proyecto
- **Respaldo antes de actualizar (obligatorio):** cPanel › *Backup* (o phpMyAdmin › *Exportar* › *Rápido*) y descarga el `.sql`.
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta
  `database/migraciones/20261019195715_evolutivo6a.sql`. Solo AGREGA columnas (apellidos de los contactos del cliente y del
  registro, y responsable del proyecto) y **conserva todos los datos**: los nombres ya guardados se separan solos
  (primera palabra = nombre, el resto = apellido). Se ejecuta una sola vez.
- Sin variables de entorno nuevas.
- Los correos del cliente y del proyecto se capturan como «pills»; el proyecto nuevo sugiere los correos principales del cliente.
- Después de actualizar, revisa en *Clientes y proyectos › Datos fiscales y de contacto* que los apellidos separados
  automáticamente estén bien (por ejemplo, un nombre como «Dra. Patricia Vega» queda «Dra.» + «Patricia Vega»): corrígelos con *Editar datos*.

### Evolutivo 6 · Etapa 2 (19 oct 2026) — usuarios, foto y actividades
- **Respaldo antes de actualizar (obligatorio):** exporta la base desde phpMyAdmin (o cPanel › *Backup*) y descarga el `.sql`.
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta
  `database/migraciones/20261019201502_evolutivo6b.sql`. Solo agrega la columna `executedAt` a `ReportTask` (fecha y hora de
  ejecución de la actividad, opcional) y **conserva todos los datos**. Se ejecuta una sola vez. La Etapa 1 (`..._evolutivo6a.sql`)
  debe estar aplicada antes.
- Sin variables de entorno nuevas.
- **Eliminar usuario (solo Admin):** pide un motivo obligatorio y queda en *Log › Historial de eliminaciones*. Si el usuario ya tiene
  historial (reportes, facturas, movimientos) no se elimina: se ofrece desactivarlo.
- **Foto de perfil:** al elegirla se abre un recortador (arrastrar, zoom y vista en círculo).
- **Actividades:** el título se edita con el lápiz junto a «Actividad N»; la casilla «Indicar fecha y hora de ejecución» muestra
  la fecha y hora debajo del título (en pantalla y en el PDF).

### Evolutivo 6 · Etapa 3 (19 oct 2026) — fusión de clientes y cambio de cliente en un reporte
- **Sin migración de base de datos y sin variables nuevas:** basta reemplazar la carpeta `app` y reiniciar.
- **Respaldo antes de actualizar (obligatorio):** la fusión mueve proyectos, reportes y facturas de un cliente a otro y **no se puede deshacer**; conviene tener un respaldo reciente de la base.
- **Fusionar clientes** (Admin y Editor): en *Clientes y proyectos*, botón de la tarjeta «Fusionar con otro cliente». Se elige, dato por dato, cuál versión queda; los correos se pueden unir. Los folios ya emitidos NO cambian. Queda registrado en *Log › Fusiones de clientes*. Se bloquea si hay solicitudes de eliminación pendientes de esos clientes.
- **Duplicados en el registro público:** ahora el aviso aparece solo cuando coincide el RFC o algún correo (ya no el nombre).
- **Cambiar el cliente de un reporte** (Admin y Editor, cualquier estado): botón «Cambiar cliente» en el reporte. Regenera el folio con el prefijo del cliente nuevo y su siguiente consecutivo (conserva la fecha del folio) y guarda el folio anterior en el historial. Permite crear el proyecto en ese momento. Si el reporte ya se envió, pide escribir el folio actual para confirmar.

### Evolutivo 7 · Etapa 1 (19 oct 2026) — panel de tareas (Kanban)
- **Respaldo antes de actualizar (obligatorio):** exporta la base desde phpMyAdmin (o cPanel › *Backup*) y descarga el `.sql`.
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta
  `database/migraciones/20261019230000_evolutivo7a.sql`. Solo CREA tablas nuevas (`Task`, `TaskAssignee`, `TaskResource`,
  `TaskEvent`) y **no toca ningún dato existente**. Se ejecuta una sola vez.
- Sin variables nuevas. Los avisos de «tarea lista para revisar» usan `TEAM_NOTIFY_EMAILS` (por defecto admon@ y necesito@).
- **Menú:** nueva opción **Tareas** en *Operación* (Admin, Editor y TEAM 311). El TEAM 311 aterriza en Tareas al iniciar sesión.
- Admin y Editor crean, editan y eliminan tareas (la eliminación del Editor la aprueba el Admin desde el Log); el TEAM 311 mueve sus tareas
  Pendiente ↔ En proceso → Para revisar con arrastrar o con el botón «Lista». Solo Admin y Editor aceptan (Terminada).
- Las terminadas se ocultan solas a los 15 días; «Limpiar terminadas» las oculta de inmediato y quedan en *Historial*.

### Evolutivo 7 · Etapa 2 (20 oct 2026) — chat de la tarea y centro de avisos
- **Respaldo antes de actualizar (obligatorio):** exporta la base desde phpMyAdmin (o cPanel › *Backup*) y descarga el `.sql`.
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta
  `database/migraciones/20261020000000_evolutivo7b.sql`. Solo CREA tablas nuevas (`TaskMessage`, `TaskAttachment`, `Notification`)
  y **no toca ningún dato existente**. La Etapa 1 (`..._evolutivo7a.sql`) debe estar aplicada antes.
- **Variable opcional `GIPHY_API_KEY`** (Setup Node.js App › Environment variables): activa la búsqueda de GIF en el chat. Sin ella el chat
  funciona igual y el botón GIF explica que no está activado. Se obtiene gratis en https://developers.giphy.com (crear app tipo *API*).
- **Chat:** conversación entre Admin/Editor y el TEAM 311 asignado, con formato, emojis, GIF y adjuntos (imágenes, videos MP4/WEBM/MOV,
  PDF, Word, Excel, PowerPoint, TXT y CSV; PDF y documentos hasta 15 MB, videos hasta 100 MB). Los mensajes no se editan ni se borran.
  Los adjuntos se guardan en la carpeta de archivos del portal (`tareas/`), así que entran en los respaldos de esa carpeta.
- **Avisos:** campanita con globo rojo junto al botón de modo oscuro. Avisa: tarea asignada, lista para revisar, devuelta, aceptada y mensajes
  nuevos. Cada mensaje del chat también manda un correo (agrupado: como máximo uno cada 5 minutos por persona y tarea).

### Evolutivo 7 · Etapa 3 (20 oct 2026) — sorpresa, racha, recordatorios y calendario
- **Respaldo antes de actualizar (obligatorio):** exporta la base desde phpMyAdmin (o cPanel › *Backup*) y descarga el `.sql`.
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta
  `database/migraciones/20261020120000_evolutivo7c.sql`. Solo agrega la columna `reminderSentAt` (opcional) a `Task` y **no toca ningún dato**.
  Las migraciones 7a y 7b deben estar aplicadas antes.
- **Tarea programada nueva (cPanel › Cron Jobs):** ejecútala **cada hora** (Minuto `0`, Hora `*`, Día `*`, Mes `*`, Día de la semana `*`), con este
  comando (cambia `TU_CRON_TOKEN` por el mismo valor de la variable `CRON_TOKEN` que ya usas para facturas):
  `curl -s "https://reportes.311consultores.com/api/cron/tareas?token=TU_CRON_TOKEN" > /dev/null 2>&1`
  Cada hora manda el recordatorio de «vence en menos de 12 horas» (una sola vez por tarea) y, **una vez al día después de las 8:00 (hora de México)**,
  el aviso de tareas vencidas: correo a cada persona con sus tareas y un resumen a Administración (`TEAM_NOTIFY_EMAILS`). Para probarlo,
  abre esa misma dirección en el navegador agregando `&force=1`.
- **Sorpresa de felicitación:** al aceptar una tarea, Admin/Editor dejan marcada la casilla «🎁 Habilitar la sorpresa». El TEAM 311 ve la tarjeta en
  TERMINADA con un aviso para dar clic y descubrir la sorpresa (confeti, frase alegre y el comentario de quien la aceptó).
- **Racha mensual** (solo el TEAM 311): «Llevas N tareas aceptadas este mes» con insignias ⭐ (5) y 🏆 (10).
- **Calendario:** botón *Tablero / Calendario* (se recuerda la vista elegida). Mes completo; Admin y Editor pueden arrastrar una tarea a otro día para cambiar su fecha de entrega.
- El mini-panel de cada tarea ahora tiene un catálogo de 500 frases de humor de oficina.

### Evolutivo 8 · Etapa 1 (20 oct 2026) — usuarios con pestañas, perfil con foto para Admin/Editor y búsqueda de tareas
- **Respaldo antes de actualizar (obligatorio):** exporta la base desde phpMyAdmin (o cPanel › *Backup*) y descarga el `.sql`.
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta `database/migraciones/20261020180000_evolutivo8a.sql`.
  Solo agrega la columna opcional `actorId` a `Notification` (para mostrar la foto de quien genera un aviso) y **no toca ningún dato**.
- Sin variables nuevas.
- **Corrección:** el rol Cliente ya no ve «Tareas» en el menú (solo Reportes y Facturas).
- **Usuarios:** pestañas Todos / Administradores / Editores / TEAM 311 / Clientes con conteo, buscador y filtro «Mostrar inactivos». El Editor ve a todos pero solo gestiona a los TEAM 311.
- **Mi perfil** (foto con recortador y cumpleaños) ahora también para Admin y Editor; el Administrador puede editar la foto y el cumpleaños de cualquier usuario del personal.
  Las fotos se ven en el menú, el chat de tareas, los avisos, «Creado por» de los reportes y «Creada por» de las tareas.
- **Tareas:** buscador predictivo (desde 2 letras) en nombre, descripción, cliente, proyecto, personas, recursos y comentarios del chat, incluyendo el historial; también filtra el tablero.

### Evolutivo 8 · Etapa 2 (20 oct 2026) — subtareas
- **Respaldo antes de actualizar (obligatorio):** exporta la base desde phpMyAdmin (o cPanel › *Backup*) y descarga el `.sql`.
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta `database/migraciones/20261020200000_evolutivo8b.sql`.
  Solo CREA la tabla nueva `Subtask` y **no toca ningún dato**. La de la Etapa 1 (`..._evolutivo8a.sql`) debe estar aplicada antes.
- Sin variables nuevas.
- **Subtareas:** renglones de lista de verificación dentro de una tarea. Se agregan en *Nueva tarea / Editar tarea* con «+ Agregar subtarea» (nombre, responsable opcional y fecha opcional).
  El TEAM 311 solo las marca o desmarca. La tarjeta del tablero muestra el avance (✔ 2/5 con barra); al marcar la última se sugiere pasar la tarea a «Lista»;
  si se marca «Lista» con subtareas pendientes, el portal avisa pero deja continuar. Cada marca queda en el historial de la tarea. El buscador también busca en las subtareas.

### Evolutivo 8 · Etapa 3 (20 oct 2026) — app instalable y notificaciones del navegador
- **Respaldo antes de actualizar (obligatorio):** exporta la base desde phpMyAdmin (o cPanel › *Backup*) y descarga el `.sql`.
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta `database/migraciones/20261020220000_evolutivo8c.sql`.
  Solo CREA la tabla nueva `PushSubscription` (dispositivos con notificaciones activadas) y **no toca ningún dato**. Las migraciones 8a y 8b deben estar aplicadas antes.
- **Variables nuevas en Setup Node.js App › Environment variables** (las claves están en el archivo `CLAVES-VAPID-produccion.txt` de tu computadora; no las compartas ni las subas a GitHub):
  `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` y `VAPID_SUBJECT` (`mailto:admon@311consultores.com`). Sin ellas el portal funciona igual, pero no se pueden activar las notificaciones del navegador.
- **App instalable (PWA):** ícono con el cubo del logo 311, pantalla completa. En celulares y tabletas (Admin, Editor y TEAM 311) aparece un mensaje fijo abajo para instalarla; la X lo oculta para siempre en ese dispositivo.
  Las instrucciones y el botón de instalar siguen disponibles en *Configuración › App y avisos*. El rol Cliente no ve el mensaje ni las notificaciones.
- **Notificaciones del navegador:** cada persona las activa por dispositivo (campanita o *App y avisos*) y puede apagar tipos de aviso. Cubren los avisos de tareas y, para Admin y Editor,
  las solicitudes de edición de reportes, los registros de clientes nuevos y las facturas vencidas. No se muestran si el portal está abierto a la vista. En iPhone/iPad solo funcionan con la app instalada (iOS 16.4 o superior).
- Al reemplazar la app, conserva `public/` (incluye `sw.js`, que debe estar en la raíz del sitio) — viene dentro del paquete.

### Evolutivo 8 · Etapa 4 (21 oct 2026) — Baúl (notas estilo Google Keep)
- **Respaldo antes de actualizar (obligatorio):** exporta la base desde phpMyAdmin (o cPanel › *Backup*) y descarga el `.sql`.
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta `database/migraciones/20261021000000_evolutivo8d.sql`.
  Solo CREA tablas nuevas (`Note`, `NoteItem`, `NoteLabel`, `NoteLabelLink`, `NoteShare`) y **no toca ningún dato**. Las migraciones 8a, 8b y 8c deben estar aplicadas antes.
- Sin variables nuevas. Los recordatorios de notas los procesa la misma tarea programada que ya corre cada hora (`/api/cron/tareas`); no hay cron nuevo.
- **Baúl** (menú Operación; Admin, Editor y TEAM 311): notas **privadas** (ni el Administrador puede ver las ajenas). Texto con formato o lista de verificación, color pastel, fijar, reordenar arrastrando,
  etiquetas propias, archivar y papelera (30 días), búsqueda, compartir con personas concretas (solo ver / puede editar; solo el dueño cambia con quién se comparte y elimina), recordatorio con aviso (campanita, navegador y correo),
  vínculo a cliente, proyecto o tarea, y «Convertir en tarea» (Admin y Editor; los elementos de una lista pasan a ser subtareas). Sin archivos adjuntos. Última guardada gana.
- Una nota vinculada a una tarea aparece en el detalle de esa tarea, solo para quien puede verla.

### Evolutivo 9 (21 oct 2026) — rol PROJECT 311 y roles en MAYÚSCULAS
- **Respaldo antes de actualizar (obligatorio):** exporta la base desde phpMyAdmin (o cPanel › *Backup*) y descarga el `.sql`.
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta `database/migraciones/20261021120000_evolutivo9a.sql`.
  Solo AGREGA el valor `PROJECT_311` a la lista de roles de `User.role`: **no cambia ni borra ningún usuario ni dato**. Las migraciones 8a–8d deben estar aplicadas antes.
- Sin variables nuevas ni tareas programadas nuevas.
- **PROJECT 311** (creado por Admin o Editor en *Usuarios*, pestaña PROJECT 311): ve y gestiona TODAS las tareas (crear, editar, asignar a cualquier persona interna, mover a cualquier fase, aceptar), usa Baúl,
  Mi perfil y App y avisos, y consulta Clientes y proyectos en solo lectura (sin datos fiscales). Para eliminar una tarea solo la *solicita* (la aprueba el Admin). No ve Reportes, Facturas, Finanzas, Usuarios ni Registros.
  Recibe solo avisos de tareas (no solicitudes de edición, registros de clientes ni facturas vencidas).
- Los nombres de los roles se muestran en mayúsculas: ADMINISTRADOR, EDITOR, PROJECT 311, TEAM 311, CLIENTE (solo cambia lo que se ve; los datos guardados no cambian).

### Evolutivo 9b (21 oct 2026) — enlace y WhatsApp de las tareas
- **Respaldo antes de actualizar (obligatorio).**
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta `database/migraciones/20261021180000_evolutivo9b.sql`. Solo AGREGA la columna vacía `User.phone`; **no toca datos**. La 9a debe estar aplicada antes.
- En el detalle de cada tarea, ADMINISTRADOR, EDITOR y PROJECT 311 ven **Copiar enlace de la tarea** y un botón **WhatsApp** por cada persona asignada (abre WhatsApp con el mensaje ya escrito).
  El teléfono (opcional, 10 dígitos) lo captura cada persona en *Mi perfil*, o el Admin/Editor en *Usuarios › Editar* (TEAM 311 y PROJECT 311). Sin teléfono, WhatsApp deja elegir el contacto.
- Cambio de subdominio: ver `MIGRACION-SUBDOMINIO.md` (solo configuración en cPanel; sin cambios de código).

### Evolutivo 10 · Etapa 1 (21 oct 2026) — áreas y dashboard de desempeño
- **Respaldo antes de actualizar (obligatorio).**
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta `database/migraciones/20261021200000_evolutivo10a.sql`. Las migraciones 9a y 9b deben estar aplicadas antes.
  Solo CREA las tablas `Area` y `UserArea`, agrega la columna vacía `Task.areaId`, inserta las 7 áreas (DISEÑO, CRM, CONSULTORÍA, DESARROLLO, DIRECCIÓN, REDES Y ADS, WEB) y guarda la fecha de hoy como inicio de las métricas (`metrics_start`). **No toca ningún dato existente**; las tareas actuales quedan «Sin área».
- Sin variables ni tareas programadas nuevas.
- **Áreas:** el ADMINISTRADOR las crea, renombra, recolorea y desactiva en *Configuración*. Cada tarea lleva UNA área (obligatoria al crearla o editarla), con filtro y etiqueta de color en el tablero. Cada persona de TEAM 311 / PROJECT 311 puede estar en varias áreas (*Usuarios › Editar*; también lo hace el Editor).
- **Cambio de rol:** al editar un usuario, el ADMINISTRADOR ya puede cambiar su rol (incluye TEAM 311 y PROJECT 311). No puede cambiar su propio rol ni quitárselo al único Administrador activo.
- **Desempeño** (menú Administración, solo ADMINISTRADOR): puntualidad proporcional (100 % si se entrega a tiempo; si no, 100 − retraso ÷ tiempo que se tenía × 100), devoluciones, ciclo, respuesta, subtareas, carga, embudo, comparativos por persona, área, cliente y proyecto, calidad de asignación y de gestión, reportes y chat. Filtros de periodo, persona, cliente y área. Solo mide desde `metrics_start`.

### Evolutivo 10 · Etapa 2 (22 oct 2026) — fichas individuales, tendencias, semáforo configurable y CSV
- **Sin migración nueva y sin variables nuevas.** Hacer respaldo de todos modos antes de reemplazar la app. Requiere la migración 10a (etapa 1) ya aplicada.
- En *Desempeño*: gráfica de **tendencia** (por semana o por mes), **ficha individual** de cada persona (clic en su nombre; compara contra la meta del equipo y contra el periodo anterior, con la lista de tareas entregadas y su calificación),
  **exportar a Excel (CSV)** de cada tabla con los filtros actuales y **configuración del semáforo** (verde/ámbar) y de la fecha «Medir desde».
- Los umbrales y la fecha se guardan en la tabla `AppSetting` (`metrics_green`, `metrics_amber`, `metrics_start`).

### Evolutivo 10 · Etapa 3 (22 oct 2026) — resumen semanal por correo y manual del ADMINISTRADOR
- **Sin migración nueva y sin variables nuevas.** Respaldo recomendado antes de reemplazar la app.
- **Resumen semanal de desempeño:** lo envía la misma tarea programada de cada hora (`/api/cron/tareas`) los **lunes a partir de las 8:00 (hora de México)**, con la semana anterior (lunes a domingo), **solo a necesito@311consultores.com**.
  Incluye puntualidad, devoluciones, abiertas y vencidas, reportes, puntos para atender y tablas por área y por persona. Se registra en `AppSetting` (`desempeno_semanal_lunes`) para no repetirse; si el envío falla se reintenta en la hora siguiente.
  Para probarlo sin esperar al lunes: `/api/cron/tareas?token=TU_CRON_TOKEN&semanal=1` (reenvía el resumen de la semana pasada; también ejecuta el resto de las revisiones del cron).

### Evolutivo 11 · Etapa 1 (22 oct 2026) — tareas programadas, buscador de cliente, reasignación rápida y copiar mensaje
- **Respaldo antes de actualizar (obligatorio).**
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta `database/migraciones/20261022120000_evolutivo11a.sql`. Solo AGREGA dos columnas vacías a `Task` (`publishAt`, `publishNotifiedAt`) y un índice; **no toca ningún dato**. Las migraciones anteriores (hasta la 10a) deben estar aplicadas.
- Sin variables ni tareas programadas nuevas: el aviso de las tareas programadas lo envía la tarea programada de cada hora (`/api/cron/tareas`), así que puede tardar hasta 1 hora después de que la tarea aparece (la tarea en sí aparece exactamente a su hora).
- **Tareas programadas:** en *Nueva tarea* hay «Programar aparición (opcional)». Hasta esa fecha y hora la persona asignada no ve la tarea (ni su chat ni archivos); ADMINISTRADOR, EDITOR y PROJECT 311 la ven con la etiqueta «Programada · aparece el …». Se pueden editar, reprogramar y eliminar libremente (sin solicitud).
  La puntualidad, el tiempo de respuesta y el de ciclo se cuentan desde que la tarea aparece.
- **Buscador de cliente** (texto predictivo) en *Nueva tarea*, *Editar tarea* y en el filtro de clientes del tablero.
- **Reasignación rápida:** en el detalle de la tarea, chips con X para quitar y «+ Agregar» para sumar personas (mínimo una). Se avisa a quien se agrega y a quien se quita.
- **WhatsApp:** el botón verde ahora copia el mensaje («Hola Ana y Luis te acabo de asignar la tarea: …») con el nombre de todas las personas asignadas, y muestra «Mensaje copiado» 3 segundos. Se conserva «Copiar enlace de la tarea» y el teléfono en el perfil.

### Evolutivo 11 · Etapas 2 y 3 (22 oct 2026) — calendario con vistas y cumpleaños, y Las Retas
- **Respaldo antes de actualizar (obligatorio).**
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta `database/migraciones/20261022180000_evolutivo11b.sql`. Solo CREA la tabla nueva `GameScore` (puntajes del juego); **no toca ningún dato**. La 11a debe estar aplicada antes.
- Sin variables ni tareas programadas nuevas.
- **Calendario** (Tareas › Calendario): vistas *Hoy, 3 días, 7 días, 15 días, Mes* y *Lista* (vencidas y próximas, agrupadas por día). Se recuerda la vista elegida. Los **cumpleaños** 🎂 de todo el equipo interno aparecen cada año (interruptor «Mostrar cumpleaños»); el TEAM 311 ve solo sus tareas pero todos los cumpleaños.
  Quien gestiona tareas puede arrastrar una tarea a otro día en cualquier vista de días (conserva la hora).
- **Las Retas** (menú Operación; ADMINISTRADOR, EDITOR, PROJECT 311 y TEAM 311; el CLIENTE no lo ve): juego de un tlacuache que corre, salta y se agacha (espacio/↑/↓ o botones táctiles). Ranking *Del mes* y *De siempre* con foto, nombre y mejor puntaje; 👑 al primer lugar del mes.
  Las partidas se validan en el servidor (firma de inicio + tiempo transcurrido), por lo que un puntaje imposible se rechaza. Aviso en la campanita (y notificación del navegador) cuando alguien supera tu récord o te quita el primer lugar.
  El ADMINISTRADOR puede quitar el puntaje de una persona o reiniciar el ranking del mes o el de siempre. Jugar no cuenta para el desempeño laboral.

### Evolutivo 12 · Etapa 1 (26 oct 2026) — Campañas Meta (conexión y lectura) con guía de IA
- **Respaldo antes de actualizar (obligatorio).**
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta `database/migraciones/20261026120000_evolutivo12a.sql`. Solo CREA las tablas nuevas `MetaAccount` y `MetaAccess`; **no toca ningún dato**. Las anteriores (hasta la 11b) deben estar aplicadas.
- **Variables nuevas** (Setup Node.js App › Environment variables; **nunca en el chat**): `META_ACCESS_TOKEN`, `ANTHROPIC_API_KEY` y, opcionales, `META_API_VERSION` y `ANTHROPIC_MODEL`. Pasos completos en `META.md`. Sin ellas el portal funciona igual; el panel avisa que falta conectar.
- **Campañas Meta** (menú Operación; ADMINISTRADOR, EDITOR y PROJECT 311): elegir cliente/cuenta y recorrer *Campaña → Conjunto de anuncios → Anuncio* (solo lectura en esta etapa) con estados y términos traducidos, y el botón «Explícame esto» (Claude). El ADMINISTRADOR importa las cuentas, las liga a clientes y decide quién ve cuáles en *Campañas Meta › Conexión y accesos*.
- El modo demostración (`META_DEMO`) solo funciona en desarrollo; en el servidor está desactivado aunque la variable exista.

### Evolutivo 13 (27 oct 2026) — Préstamos de las cajas y el EDITOR crea y edita usuarios CLIENTE
- **Respaldo antes de actualizar (obligatorio).**
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta `database/migraciones/20261027120000_evolutivo13a.sql`. Solo **agrega**: dos columnas vacías y cuatro valores nuevos de tipo en `LedgerEntry`, y las tablas nuevas `Loan`, `LoanOrigin` y `LoanPayment`. No cambia ni borra ningún dato ni saldo. Las migraciones anteriores (hasta la 12a) deben estar aplicadas.
- **Finanzas › Préstamos** (solo ADMINISTRADOR): préstamos de una o varias cajas (efectivo o banco), abonos a mano que regresan el dinero a la caja, estado Vigente/Pagado automático, barra de avance, anulación con motivo y resumen en *Finanzas › Resumen*. Al cobrar una factura, si hay deuda, el portal pregunta si se quiere abonar.
- **Préstamo inicial de la caja Navidad ($22,350.00 · banco · 17 oct 2026 · recibió la empresa):** en *Finanzas › Préstamos* pulsa **Cargar el préstamo de Navidad** y **Registrar préstamo**. Viene marcado «Este dinero ya salió de las cajas antes», así que **no cambia ningún saldo**: solo anota la deuda.
- **EDITOR:** ahora puede crear usuarios CLIENTE y editarlos (nombre, correo, empresa y contraseña) y activarlos o desactivarlos; no puede cambiarles el rol ni eliminarlos.
- Corrección: los gastos y retiros con centavos (por ejemplo $4,500.50) ahora se guardan bien en las cajas.

### Evolutivo 14 · Etapa 1 (28 oct 2026) — Documentos: recibos de pago y acuerdos de confidencialidad
- **Respaldo antes de actualizar (obligatorio).**
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta `database/migraciones/20261028120000_evolutivo14a.sql`. Solo **agrega**: 6 columnas vacías en `Client` (datos del representante legal y consecutivo de recibos) y las tablas nuevas `Document` y `DocumentSend`. No toca ningún dato. Las migraciones anteriores (hasta la 13a) deben estar aplicadas.
- **Documentos** (menú Administración; ADMINISTRADOR y EDITOR): Recibo de pago y Acuerdo de confidencialidad con vista previa en PDF, descarga en PDF y Word, historial y envío por correo (PDF adjunto, copia oculta automática). El Contrato llega en la etapa 2.
- **Primer paso obligatorio (solo ADMINISTRADOR):** *Documentos › Configuración*: captura los datos de la empresa (razón social, domicilio, RFC, representante, INE), los cargos de quien firma, las personas que «Confirman de recibido» (con su firma escaneada opcional) y la copia oculta. Se guardan en la base de datos privada; **no** van en el código ni en Git.
- El correo usa el mismo Gmail que ya envía los reportes. Las firmas escaneadas se guardan en el almacenamiento privado (carpeta `firmas/`).

### Evolutivo 14 · Etapa 2 (29 oct 2026) — Documentos: contrato de prestación de servicios
- **Sin migración nueva:** usa las tablas de la etapa 1 (`20261028120000_evolutivo14a.sql`). Solo reemplaza la app (respaldo antes, como siempre).
- **Documentos › Contrato de prestación de servicios:** servicios con casillas (A, B, C) más los que se escriban, calendario de pagos por renglón (total y monto en letra automáticos, con o sin IVA), ramo del cliente, duración, años de confidencialidad, penalidad %, prórroga de pago y cláusula adicional. Vista previa, PDF, Word, envío por correo y duplicar, igual que los demás.
- **Nuevo en Configuración (ADMINISTRADOR):** «Correo para notificar la rescisión por falta de pago». Captúralo una vez; aparece en cada contrato y se puede cambiar en cada uno.

### Evolutivo 15 · Etapa 1 (29 oct 2026) — Proyectos desde «Nuevo reporte» y reordenar actividades
- **Sin migración de base de datos.** Respaldo y reemplazar la app, como siempre.
- **Nuevo reporte:** junto al selector de proyecto hay «+ Crear proyecto» (nombre y correos; el responsable es opcional) y un lápiz para editar el proyecto elegido. Admin y Editor.
- **Clientes:** en el detalle del cliente cada proyecto tiene «Editar» (nombre, responsable y correos).
- **Reportes:** cada actividad tiene un asa ⋮⋮ para arrastrarla (mouse o dedo) y flechas ↑ ↓. Se renumera y guarda al instante; solo en reportes En proceso o Rechazados. Queda «Reordenó las actividades» en el historial.

### Evolutivo 15 · Etapa 2 (29 oct 2026) — PDF con adjuntos clickeables, hoja continua y cambio de perfil
- **Respaldo antes de actualizar (obligatorio).**
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta `database/migraciones/20261029120000_evolutivo15a.sql`. Solo **agrega** una columna vacía (`linkedUserId`) y su índice en `User`. No toca ningún dato.
- **PDF del reporte:** ahora es **una sola hoja larga** sin saltos de página. Si un reporte es larguísimo (más de ~194 pulgadas), se parte automáticamente en hojas grandes. Las imágenes siguen incrustadas como miniatura y al hacer clic abren el archivo completo; los PDF y videos salen como un icono con su nombre. Todos abren en una pestaña nueva, **sin pedir inicio de sesión** (enlace largo e imposible de adivinar, no caduca; si la evidencia se elimina, el enlace deja de funcionar). Los PDF ya enviados antes no cambian; los que se descarguen o envíen desde ahora salen con el formato nuevo.
- **Cambio de perfil (solo ADMINISTRADOR):** en *Mi perfil › Cambio de perfil* el ADMINISTRADOR vincula **una** cuenta suya (de cualquier rol) escribiendo su correo y contraseña. Después aparece en el menú lateral el botón «Cambiar a …» para pasar de una cuenta a la otra sin iniciar sesión de nuevo (también aparece desde la otra cuenta para regresar). Se puede desvincular desde el mismo lugar. No queda bitácora de los cambios.

### Evolutivo 15 · Pie de página de reportes y recibos (29 oct 2026)
- **Sin migración.** Respaldo y reemplazar la app.
- **Reporte en PDF:** al final lleva una franja con el logo de 311, correo y teléfonos de contacto, el lema «Personas, procesos y tecnología en armonía.», el folio y el periodo, con más espacio hasta el borde inferior.
- **Recibo:** la franja oscura inferior lleva «311 CONSULTORES» y el contacto.
- **Contacto editable (ADMINISTRADOR):** *Documentos › Configuración › Contacto en el pie de reportes y recibos*. Ya viene con necesito@311consultores.com y los teléfonos 999 136 4441 · 999 111 8063.

### Evolutivo 16 (30 oct 2026) — Finanzas: cards de cajas, DEV como indicador y nueva regla del reparto
- **Sin migración.** Respaldo y reemplazar la app.
- **Finanzas:** debajo de las 4 cards de resumen hay una card por caja de la empresa (Nómina, Ahorro, Navidad, Gastos y Utilidad); al tocarla se abre el historial de esa caja (`/finanzas/caja/<caja>`). Las tablas de cajas se conservan, ahora como «Detalle».
- **DEV ya no es caja** en pantalla: tiene su propia tabla «Desarrollo (DEV) · pagado en el periodo» (una fila por cobro de proyecto de desarrollo con su DEV) y **no suma** a «Dinero en cajas hoy». Sigue disponible en Movimientos.
- **Regla nueva del reparto (solo cobros que se registren desde ahora):** en proyectos de desarrollo primero se descuenta el 30 % de DEV y lo que queda es el nuevo 100 % para Nómina, Ahorro, Navidad y Gastos; lo que sobra es la utilidad. Los cobros ya registrados conservan su reparto guardado.
- **Configuración de porcentajes:** renglón «Utilidad general» (calculado solo, de solo lectura) junto a DEV, y bajo «Para cada socio» cuánto representa sobre el ingreso neto.
- Los cobros pagados **antes** de existir las cajas y que se repartan después (botón «Cobros anteriores sin repartir») también usan la regla nueva.

### Evolutivo 17 · Etapa 1 (31 oct 2026) — Revisiones de parrillas (equipo y cliente)
- **Respaldo antes de actualizar (obligatorio).**
- **Migración (antes de reemplazar la app):** en phpMyAdmin, pestaña *SQL*, ejecuta `database/migraciones/20261031120000_evolutivo17a.sql`. Solo **agrega** 4 tablas nuevas (`Review`, `ReviewSlide`, `ReviewAsset`, `ReviewComment`). No toca ningún dato.
- **Menú «Revisiones»** (Operación) para todos los roles. El CLIENTE ve un globo con las revisiones que esperan su respuesta; el equipo, las que tienen ajustes por hacer.
- **Equipo** (ADMIN, EDITOR y PROJECT 311 crean; TEAM 311 edita los borradores de sus proyectos): *Revisiones › Nueva revisión* (cliente, proyecto, título, quién atiende los ajustes de copy y de arte —personas del TEAM 311—, fecha límite y correos del aviso) → agregar slides con copy (máx. 2,200 caracteres), canal, fecha de publicación y arte (imagen, carrusel de hasta 10 imágenes o un video; 8 MB por imagen y 100 MB por video), ordenarlos arrastrando → **Publicar al cliente** (llega un correo).
- **Cliente:** *Revisiones › Iniciar revisión* abre el visor con miniaturas, copy y arte, comentarios por separado para copy y arte (en carrusel «sobre la imagen N», en video «en el segundo M:SS»), guardado automático, **Aprobar slide** (con aviso de que ya no podrá pedir ajustes) y **Enviar ajustes**. Al terminar, el equipo recibe aviso en la campanita y en el navegador. Si todos los slides quedan aprobados, la revisión se cierra con registro de quién aprobó y cuándo.
- Los archivos de la subida pesada pasan por una ruta que no está limitada a 10 MB (igual que las evidencias de reportes).
- **Falta (siguientes etapas):** tarea con subtareas, versiones y envío de ajustes al cliente (etapa 2); simulación Facebook/Instagram, PDF resumen y recordatorio (etapa 3).
### Evolutivo 17 · Etapa 2 (31 oct 2026) — Revisiones: tarea de ajustes, versiones y regreso al cliente
- **Respaldo antes de actualizar (obligatorio).**
- **Migración (después de la de la etapa 1):** en phpMyAdmin, pestaña *SQL*, ejecuta `database/migraciones/20261031150000_evolutivo17b.sql`. Solo **agrega** columnas vacías (en `Task`, `Subtask`, `ReviewSlide` y `ReviewComment`) y la tabla nueva `ReviewCopyVersion`. No toca ningún dato.
- **Tarea automática:** cuando el cliente pulsa «Enviar ajustes» se crea UNA tarea «Ajustes · (revisión) · Ronda N» en el área **REDES Y ADS** (si no existe, se crea), con entrega a 48 horas, asignada a quien atiende copy y/o arte, y una subtarea por comentario (con enlace «Abrir slide»). Llega campanita, aviso del navegador y correo a quien la recibe.
- **Atender un ajuste:** en el slide el equipo guarda una **versión nueva del copy** (la anterior queda para comparar), sube un **arte nuevo** y lo aplica (el cliente sigue viendo el actual hasta entonces) y marca el ajuste como hecho (con nota opcional). Marcarlo en la revisión o en la subtarea es lo mismo.
- **Al marcar la última subtarea** aparece una ventana que sugiere «Enviar al cliente» y tiene el botón «Enviar por WhatsApp» (solo copia el mensaje: «¡Hola Equipo (cliente)! Los ajustes de COPY/ARTE de (título) están listos, puede revisarlo en el siguiente link: …»). «Enviar al cliente» pasa la revisión a la ronda siguiente y le manda un correo con la lista de ajustes.
- **Cliente (ronda 2 en adelante):** ve «Ver qué cambió» en el copy (lo quitado y lo agregado resaltado), «Ver el arte anterior», y cada comentario suyo con la marca «Resuelto por el equipo» y su nota.
- El TEAM 311 que atiende los ajustes puede abrir la revisión aunque no tenga el proyecto asignado.
- **Falta (etapa 3):** simulación de Facebook/Instagram, PDF resumen al aprobar y recordatorio un día antes de la fecha límite.
### Evolutivo 17 · Etapa 3 (31 oct 2026) — Revisiones: simulación de redes, PDF resumen y recordatorio
- **Respaldo antes de actualizar (obligatorio).**
- **Migración:** en phpMyAdmin, pestaña *SQL*, ejecuta `database/migraciones/20261031180000_evolutivo17c.sql` (después de la 17a y la 17b). Solo **agrega** una columna vacía (`reminderSentAt`) en `Review`. No toca ningún dato.
- **Simular vista:** en cada slide hay «Simular vista en Facebook» (cliente) y «Simular vista en redes» (equipo, al armar y en el seguimiento). Se puede cambiar entre Facebook e Instagram y entre formato cuadrado 1:1, vertical 4:5 e historia 9:16; muestra el logo y nombre del cliente, el copy con «Ver más», el carrusel que se desliza y el video con reproducción.
- **PDF resumen:** cuando la revisión queda **aprobada**, el cliente y el equipo ven «Descargar PDF resumen» (también en la tarjeta de la lista): cada slide con su copy, miniaturas del arte (hasta 4 imágenes; el video solo se menciona), todos los comentarios por ronda con quién los hizo y cuándo, y su resolución, más quién aprobó y cuándo.
- **Recordatorio:** un día antes de la fecha límite (a partir de las 8:00, hora de México) el cliente recibe un correo con lo que falta por aprobar. Lo envía la **misma tarea programada de cada hora** (`/api/cron/tareas`): **no hay cron nuevo**. Se manda una sola vez por revisión.

### Evolutivo 18 (1 nov 2026) — Revisiones: armado de slides más cómodo
- **Respaldo antes de actualizar (obligatorio).**
- **Migración:** en phpMyAdmin (con la base de datos seleccionada), pestaña *SQL*, ejecuta `database/migraciones/20261101120000_evolutivo18a.sql`. **Agrega** dos columnas vacías (`title` y `kind`) en `ReviewSlide` y **amplía** la columna `channel` de 12 a 40 caracteres (para guardar «FACEBOOK,INSTAGRAM»). No toca ningún dato; las revisiones y slides existentes siguen igual.
- **Datos generales plegados** (acordeón con una línea de resumen) en la pantalla donde se agregan los slides; en «Nueva revisión» siguen completos.
- **Responsables con foto:** quien atiende los ajustes de copy y de arte se elige con el mismo buscador de las tareas y queda como pill con su foto (una persona por campo).
- **Copy con emojis:** campo de texto con selector de emojis y contador; texto simple, tal como saldrá en redes (el cliente lo ve igual).
- **Canales con casillas** (Facebook, Instagram o ambos), **título** opcional y **tipo obligatorio** (BANNER verde, VIDEO morado, CARRUSEL naranja, AD azul) por slide; el cliente los ve en el visor, las miniaturas y el PDF resumen, y el título sale en las subtareas de ajustes.
- **«Agregar slide» flotante** cuando la página se alarga.
- Publicar exige que cada slide tenga **tipo** (además de copy y arte).
### Evolutivo 19 — etapa 1 (5 nov 2026) — Facturas descargables, WhatsApp, menú y revisiones
- **Respaldo antes de actualizar (obligatorio).**
- **Migración:** en phpMyAdmin (con la base de datos seleccionada), pestaña *SQL*, ejecuta `database/migraciones/20261105120000_evolutivo19a.sql`. Solo **crea** la tabla nueva `InvoiceFile`; no toca ningún dato.
- **Archivos de facturas y recibos:** al registrar (y después, en el detalle) el EDITOR/ADMIN puede subir el **PDF** y el **XML** de una factura, o el **comprobante** (PDF/imagen) de un recibo; opcionales, 10 MB por archivo, reemplazar/quitar con historial. El cliente los descarga desde su lista de facturas. No se manda correo. Se suben por `/api/facturas/[id]/archivos` (excluida del límite de 10 MB del proxy en `src/proxy.ts`).
- **Tareas:** el botón verde «WhatsApp» junto a las personas se reemplazó por «Copiar tarea para WhatsApp» (mismo mensaje) en el detalle.
- **Menú lateral:** un solo grupo abierto a la vez.
- **Revisiones:** en borrador se puede cambiar el cliente y el proyecto (sugiere sus correos); la ficha de cada cliente tiene el botón «Nueva revisión» con el cliente ya elegido.
### Evolutivo 19 — etapa 2 (6 nov 2026) — Tareas encadenadas
- **Respaldo antes de actualizar (obligatorio).**
- **Migración:** en phpMyAdmin (con la base seleccionada), pestaña *SQL*, ejecuta `database/migraciones/20261106120000_evolutivo19b.sql` (después de la 19a). **Agrega** 4 columnas vacías (`prevTaskId`, `waitDays`, `waitHours`, `activatedAt`), un índice y una llave en `Task`. No toca ningún dato.
- **Encadenar:** en «Nueva tarea» el botón «Asignar y encadenar otra tarea» crea la primera y abre el formulario de la siguiente (cliente y proyecto precargados); en el detalle de cualquier tarea está «Encadenar otra tarea». La encadenada no lleva fecha fija: lleva un plazo en días y horas que cuenta desde que se **apruebe** (TERMINADA) la anterior. En cascada A→B→C.
- **En espera:** se puede consultar y chatear, pero no mover de fase ni marcar subtareas; el tablero muestra «En espera de …». No cuenta como abierta/vencida en Desempeño ni en los recordatorios.
- **Al aprobarse la anterior** (o al eliminarla) se activa en ese instante: fecha de entrega = ahora + plazo, y se avisa por campanita, notificación del navegador y correo. Si se encadena a una tarea ya aprobada, se activa de inmediato. La puntualidad de la encadenada cuenta desde su activación.
### Evolutivo 19 — etapa 3 (7 nov 2026) — Reembolsos del TEAM 311
- **Respaldo antes de actualizar (obligatorio).**
- **Migración:** en phpMyAdmin (con la base seleccionada), pestaña *SQL*, ejecuta `database/migraciones/20261107120000_evolutivo19c.sql` (después de la 19b). **Agrega** una columna vacía (`box`) en `Expense` y la tabla nueva `Reimbursement`. No toca ningún dato.
- **Reembolsos:** el TEAM 311 tiene «Reembolsos» en su menú: concepto, monto, fecha, «¿Cuándo necesitas que se te devuelva?» (Urge porfitas / Awanto para el sábado), comprobante (foto JPG/PNG o PDF, obligatorio, 10 MB) y cliente/proyecto opcionales. Solo ve los suyos. El ADMIN lo ve en Administración → Reembolsos (globo con los pendientes): Aprobar, Rechazar (con motivo) y Registrar pago. Al pagar elige la caja y cómo se divide (efectivo/banco/combinado); queda como un gasto de esa caja y no se paga de una caja sin saldo. Avisos: al solicitar, campanita + notificación + correo al ADMIN; al aprobar, rechazar o pagar, aviso a la persona.
- El comprobante se sube por `/api/reembolsos` (excluida del límite de 10 MB del proxy en `src/proxy.ts`).
### Evolutivo 19 — etapa 3b (8 nov 2026) — Nómina semanal
- **Respaldo antes de actualizar (obligatorio).**
- **Migración:** en phpMyAdmin (con la base seleccionada), pestaña *SQL*, ejecuta `database/migraciones/20261108120000_evolutivo19d.sql` (después de la 19c). **Agrega** una columna vacía (`weeklyPay`) en `User` y la tabla nueva `PayrollWeek`. No toca ningún dato.
- **Primer uso (importante):** entra a *Finanzas → Nómina → Sueldos semanales* y pulsa «Cargar los montos acordados» (llena Michelle 2,300, Hafid 2,300, Leslie 1,500, Johnny 3,500, Jesús 3,500 y Omar 2,000 en las personas cuyo primer nombre coincida; revisa que sumen 15,100) o captúralos a mano; también se editan en el perfil del usuario (solo el ADMIN). Después guarda.
- **Nómina:** pestaña *Finanzas → Nómina* (solo ADMIN). Una fila por semana del año (la primera: semana 45, sábado 7/nov/2026; no se crean semanas anteriores), siempre PROGRAMADA hasta que el ADMIN la marque PAGADA. Al pagar se abre un modal: la caja es siempre NÓMINA (se bloquea si no hay saldo), se reparte en efectivo/banco/combinado y se puede ajustar el total de ese pago (bono o descuento con motivo). El pago es una sola salida de la caja Nómina (aparece en Gastos) y el desglose por persona queda congelado. «Anular pago» (con motivo) devuelve el dinero y regresa la semana a PROGRAMADA.
- **Aviso:** el sábado a partir de las 8:00, si la semana sigue PROGRAMADA, el ADMIN recibe campanita y notificación. Lo hace la **misma tarea programada de cada hora** (`/api/cron/tareas`): no hay cron nuevo. Las semanas se crean solas cada sábado.
### Evolutivo 20 (10 nov 2026) — Nómina editable, ingresos directos, reembolsos y tablero de tareas
- **Respaldo antes de actualizar (obligatorio).**
- **Migración:** en phpMyAdmin (con la base seleccionada), pestaña *SQL*, ejecuta `database/migraciones/20261109120000_evolutivo20a.sql` (después de la 19d). Solo **amplía**: agrega la columna `edited` en `PayrollWeek`, la columna `incomeId` y dos valores nuevos (`INGRESO_DIRECTO`, `ANULA_INGRESO`) en `LedgerEntry`, el valor `BORRADOR` en el estado de `Task`, hace opcionales los 3 campos del comprobante en `Reimbursement` y crea la tabla nueva `DirectIncome`. No borra ni modifica ningún dato.
- **Nómina:** en *Finanzas → Nómina*, «Editar nómina» en las semanas PROGRAMADAS: sueldos por persona (agregar o quitar gente solo esa semana), ajuste y motivo. La semana queda «Editada» y ya no se reescribe con los sueldos vigentes (hay «Restablecer»). Al pagar, el ajuste ya capturado viene precargado.
- **Ingresos directos:** en el historial de las cajas Ahorro, Navidad, Gastos, Utilidad e Impuestos (en la tabla «Cajas del IVA» el nombre de la caja ahora es un enlace), el ADMIN registra concepto, motivo, monto, fecha, efectivo/banco y procedencia (cliente/proyecto opcionales, u «Otro» con texto). Suma directo a la caja, cuenta en «Ingresos del periodo» y en la exportación a Excel, y se puede anular con motivo (no se anula si la caja ya no tiene ese saldo).
- **Reembolsos:** el comprobante es opcional (etiqueta «Sin comprobante» para el ADMIN). «Aprobar y pagar» es un solo paso: se elige la caja y efectivo/banco/combinado y queda como egreso; el monto no se modifica. Los ya APROBADOS antes de este cambio conservan «Registrar pago».
- **Tareas:** botón «+» en los encabezados de PENDIENTE, EN PROCESO, PARA REVISAR y BORRADORES (abre «Nueva tarea» en esa columna); icono para contraer cada tarjeta (se recuerda en el navegador); columna **BORRADORES** solo para ADMIN, EDITOR y PROJECT 311 (el TEAM 311 nunca los ve, no avisan a nadie y no cuentan en Desempeño ni recordatorios). Un borrador exige nombre, cliente, proyecto y fecha; para enviarlo al equipo necesita además área y al menos una persona (entonces se avisa).
- **Manuales:** actualizados a Editor v3.1, ADMINISTRADOR v2.1 y PROJECT 311 v2.1 (`manual/`). Las secciones nuevas aún no llevan capturas.
### Evolutivo 21 (18 nov 2026) — Borradores plegados, tablero más ancho, recursos en píldora, frase fija por tarea y «Marcar como listo»
- **Respaldo antes de actualizar (obligatorio).**
- **Migración:** en phpMyAdmin (con la base seleccionada), pestaña *SQL*, ejecuta `database/migraciones/20261118120000_evolutivo21a.sql` (después de la 20a). Solo **agrega** columnas: `tipKind`, `tipText` y `tipUrl` en `Task`, y `markable`, `doneAt` y `doneById` en `TaskMessage`. No toca ningún dato.
- **Tablero:** la columna BORRADORES viene plegada (franja con el título en vertical y círculo azul con el número; el navegador recuerda si se desplegó; acepta tarjetas arrastradas encima). Columnas a 5 px una de otra y a casi todo el ancho en la vista Tablero.
- **Recursos** de la tarea: píldora azul claro con texto azul fuerte (solo en el detalle de la tarea).
- **Frase de la tarea:** ya no son frases al azar. La primera vez que se abre una tarea se le asigna (y queda guardada) una categoría con igual probabilidad: consejo anti-estrés, noticia de diseño/IA/tecnología o chiste godínez. Las noticias se leen de medios en español por RSS (Xataka, Genbeta, Hipertextual IA, Brandemia, Yorokobu).
- **Importante (recursos del hosting):** las noticias **no usan cron, temporizadores ni procesos en segundo plano**. Solo se leen cuando una tarea nueva recibe «noticia» y el guardado ya venció: una lectura a la vez, 4 s máximo por medio, 400 KB máximo por medio, y se guardan 6 horas en la base (`AppSetting`, clave `noticias_tech_cache`). Si falla la lectura no se reintenta durante 1 hora y la tarea recibe un consejo o un chiste. Si algún medio deja de funcionar o quieres otros, define la variable de entorno opcional `NEWS_FEEDS` (direcciones `https://` separadas por coma) y reinicia la app; no hace falta volver a subir el código.
- **«Marcar como listo»:** los comentarios **nuevos** de una tarea llevan una píldora para que cualquier persona de la tarea que no lo escribió avise que ya lo hizo (queda «✔ Listo por … · fecha»; solo quien lo marcó puede deshacerlo; se avisa al autor por campanita y notificación, sin correo). Los comentarios anteriores no se tocan.
- **Manuales:** Editor v3.2, ADMINISTRADOR v2.2 y PROJECT 311 v2.2.
### Evolutivo 22 (21 nov 2026) — Nómina con bonos y pendientes, ingresos directos en más cajas, vista Programadas y tareas en lote
- **Respaldo antes de actualizar (obligatorio).**
- **Migración:** en phpMyAdmin (con la base seleccionada), pestaña *SQL*, ejecuta `database/migraciones/20261121120000_evolutivo22a.sql` (después de la 21a). Solo **agrega** una columna vacía (`pendingLog`) en `PayrollWeek`. No toca ningún dato. Para saber si ya está aplicada: `SHOW COLUMNS FROM PayrollWeek LIKE 'pendingLog';`
- **Nómina** (*Finanzas → Nómina*): en «Editar nómina» solo aparecen las personas que ya están en esa semana (se quitó agregar personas, el ajuste y su motivo, también del modal de pago; ya no hay descuentos). Bajo cada nombre, **«Añadir bono»** (monto y concepto, varios por persona, solo esa semana) y el interruptor **«No cobra esta semana»**: el sueldo y los bonos de esa persona quedan como **pago pendiente**. La semana se marca PAGADA con la advertencia naranja «Nómina incompleta: N pagos pendientes ($X)»; **«Pagar pendientes»** y **«Pagar ahora»** (por persona) usan el modal de la caja Nómina y descuentan al pagar. «Anular pago» también devuelve el dinero de los pendientes ya pagados.
- **Ingresos directos:** ahora también en las cajas **Nómina, Marketing y Ganancia interna** (además de Ahorro, Navidad, Gastos, Utilidad e Impuestos).
- **Vista «Programadas»** (tercera vista del selector de Tareas, con contador; solo ADMIN, EDITOR y PROJECT 311): calendario de 30 días con las tareas en el día en que **aparecerán**; «+N más» por día, arrastrar para cambiar la fecha de aparición (debe ser futura y antes de la entrega), filtros y buscador; en celular, lista por día. Las programadas ya no salen en el Tablero ni en el Calendario de entregas.
- **Avisos resumen:** cuando a una persona le tocan varias tareas a la vez (carga en lote o varias programadas que aparecen el mismo día) recibe **un solo aviso** (campanita, navegador y correo). Lo hace la **misma tarea programada de cada hora** (`/api/cron/tareas`): no hay cron nuevo.
- **Tareas en lote** (botón «Cargar tareas en lote», junto a «Nueva tarea»): Excel (.xlsx, .xls) o .csv con las columnas CLIENTE, PROYECTO, ÁREA, ASIGNADO A, NOMBRE DE LA TAREA, FECHA Y HORA DE ENTREGA, DESCRIPCIÓN y RECURSO 1 a 5; máximo 100 tareas y 2 MB. **Se lee en el navegador** (no se sube el archivo al servidor; la librería `xlsx` 0.18.5 solo se carga al abrir esa ventana). Vista previa editable con selectores, plantilla descargable con hoja «Catálogo», texto listo para pegarle a Claude, programar la aparición por tarea o en grupo, nacer en PENDIENTE o BORRADORES, aviso (sin bloquear) de duplicados. Nunca crea clientes, proyectos, áreas ni personas.
### Evolutivo 23 (1 dic 2026) — Etapa 1 del nuevo panel de Revisiones para clientes (piloto por cliente)
- **Respaldo antes de actualizar (obligatorio).**
- **Migración:** en phpMyAdmin (con la base seleccionada), pestaña *SQL*, ejecuta `database/migraciones/20261201120000_evolutivo23a.sql` (después de la 22a). Solo **agrega** la columna `newReviewUx` (apagada por defecto) en `Client`. No toca ningún dato. Para saber si ya está aplicada: `SHOW COLUMNS FROM Client LIKE 'newReviewUx';`
- **Piloto:** en *Clientes y proyectos*, el icono ✨ de la tarjeta de cada cliente (Admin y Editor) activa o desactiva «Nuevo diseño de Revisiones». Solo los clientes con la casilla marcada ven lo nuevo; los demás, todo igual que antes.
- **Para el cliente del piloto:** «Mis revisiones» (tarjeta con fecha límite en palabras, «≈ N minutos» y un solo botón; estados «Falta tu respuesta», «Estamos haciendo tus cambios», «Ya hicimos tus cambios», «Aprobada»), vocabulario nuevo (publicación, texto, imagen o video, cambios), barra de avance en el visor, guía de 3 pasos (se recuerda por navegador), botón «?», mensajes de error reescritos, **correos nuevos** (asuntos y textos) y, al iniciar sesión con una revisión pendiente, aterriza directo en «Mis revisiones».
- **WhatsApp de ayuda:** en *Configuración → WhatsApp para dudas de los clientes* (solo Admin) se captura un número de 10 dígitos o el enlace de un grupo; el botón «¿Dudas? Escríbenos» aparece solo si está capturado (se guarda en `AppSetting`, clave `revisiones_whatsapp`).
- **Reglas de trabajo** del proyecto añadidas a `CLAUDE.md` (pasos de subida a cPanel con cada evolutivo, una rama por evolutivo, `main` solo con confirmación).
- **Manuales:** Editor v3.3, ADMINISTRADOR v2.3 y PROJECT 311 v2.3.
### Evolutivo 24 (1 dic 2026) — Etapa 2 del nuevo panel de Revisiones para clientes (piloto)
- **Sin migración nueva.** Solo se sube el código (`app.zip` con la carpeta `app` adentro; se extrae en `reportes311/` para que quede `reportes311/app/server.js`).
- **Para el cliente del piloto:** una publicación por pantalla con vista tipo Facebook/Instagram (formato Cuadrado, Vertical, Historia y fecha de publicación), panel Aprobar / Pedir un cambio (derecha en escritorio, barra fija abajo en celular), **Deshacer** durante 10 s (deshacer la última aprobación regresa la revisión a «Publicada» y avisa al equipo), cambios de texto o de imagen/video (carrusel por imagen, video con «Marcar este momento»), «Revisa y envía», «Aprobar las N que faltan», pantallas «¡Recibimos tus cambios!» y «¡Revisión aprobada!», y **recorrido guiado** de 7 pasos (se recuerda por navegador; se repite desde el botón «?»).
- Los clientes que no son piloto siguen con el visor anterior.
- **Manuales:** Editor v3.4, ADMINISTRADOR v2.4 y PROJECT 311 v2.4.

### Evolutivo 25 (2 dic 2026) — Etapa 3 del panel de Revisiones (piloto)
- **Sin migración nueva.** Solo se sube el código.
- Comparación **Antes / Ahora** en cambios pedidos (texto, imágenes con deslizador en celular y video), tarjeta «Pediste → Lo hicimos», pantalla final con totales y celebración, campanita con avisos para clientes del piloto y recordatorio automático (se genera al abrir el portal, sin tareas programadas).
- Solo afecta a clientes con el piloto activado.

### Evolutivo 26 (3 dic 2026) — Estatus de facturas como lista (Enviada, Pagada, Cancelada) y columnas ordenables
- **Migración nueva:** `20261202120000_evolutivo26a.sql` (en `database/migraciones/`). Se corre en phpMyAdmin → pestaña SQL.
  - Para saber si ya se aplicó: `SHOW COLUMNS FROM Invoice LIKE 'status';` — si en «Type» aparece `enum('ENVIADA','PAGADA','CANCELADA')` ya está aplicada; no la repitas.
- Subir `app.zip` (carpeta `app` adentro; se extrae en `reportes311/`), reiniciar la aplicación y abrir `/api/health`.
- **Qué probar:** en Facturas, la lista desplegable del estatus; como Editor solo aparece «Cancelada» en documentos Enviados/Vencidos; como Admin, Pagada (con cuenta y fecha), cancelar un pagado (el ingreso se quita de las cajas), revertir y reactivar; clic en los títulos de las columnas para ordenar.
- **Volver atrás:** restaurar la carpeta `app` del respaldo. La migración es compatible hacia atrás mientras no haya documentos Cancelados; si ya los hay, antes de volver cámbialos a Enviada.
- **Manuales:** Editor v3.5, ADMINISTRADOR v2.5 y PROJECT 311 v2.5.

### Evolutivo 27 (10 dic 2026) — Panel de Revisiones para el Content Manager (piloto por persona)
- **Sin migración nueva.** Solo se sube el código (`app.zip` con la carpeta `app` adentro; se extrae en `reportes311/` para que quede `reportes311/app/server.js`).
- **Activación:** Configuración → «Nuevo panel de Revisiones para el Content Manager (piloto)»: el Administrador marca a las personas (Administrador, Editor, PROJECT 311, TEAM 311). Se guarda en un ajuste existente; quien no esté marcado sigue con el panel de siempre.
- **Qué incluye:** tablero «Mi día» (4 columnas), armado con vista previa en vivo, lista «Listo para publicar», subida rápida, tipo sugerido (editable), duplicar publicación y revisión, «Aplicar a todas», ajustes que se marcan como hechos al guardar copy o arte, aviso en la campanita cuando el cliente empieza a revisar y botón de recordatorio por WhatsApp a los 2 días.
- **Qué probar:** activar tu usuario, ver «Mi día», crear una revisión con subida rápida, duplicar una publicación y revisar la lista «Listo para publicar».
- **Volver atrás:** restaurar la carpeta `app` del respaldo y reiniciar; no hay nada en la base de datos que deshacer (basta desmarcar a las personas para regresar al panel de siempre).
- **Manuales:** Editor v3.6, ADMINISTRADOR v2.6 y PROJECT 311 v2.6.

### Evolutivos 28 y 29 (15 dic 2026) — Revisiones por código, eliminar revisiones, abonos, cumpleaños, novedades y responsables
- **Migración nueva:** `20261210120000_evolutivo28a.sql` (en `database/migraciones/`). Se corre en phpMyAdmin → pestaña SQL.
  - Para saber si ya se aplicó: `SHOW COLUMNS FROM Review LIKE 'accessCode';` — si sale una fila, ya está aplicada; no la repitas. (También `SHOW TABLES LIKE 'InvoicePayment';`.)
- Subir `app.zip` (carpeta `app` adentro; se extrae en `reportes311/` para que quede `reportes311/app/server.js`), reiniciar y abrir `/api/health`. El Evolutivo 29 no necesita migración.
- **Qué incluye:** panel nuevo de Revisiones para todos; acceso del cliente con código de 4 números en `/r` y enlace directo (las revisiones existentes reciben su código la primera vez que el equipo abre Revisiones); eliminar revisiones (Admin directo, demás con solicitud); abonos a facturas (Admin); banner y mensajes de cumpleaños; sección Novedades (Admin y Editor); Editor y PROJECT 311 como responsables de copy/arte; clientes con usuario ven sus revisiones en su panel.
- **Qué probar:** código en `/r` desde ventana privada, regenerar código, solicitar y aprobar eliminación, abono parcial y abono que completa, banner de cumpleaños, Novedades, y un cliente con usuario abriendo una revisión.
- **Volver atrás:** restaurar la carpeta `app` del respaldo y reiniciar. La migración solo agrega tablas y columnas; no hace falta deshacerla.
- **Manuales:** Editor v3.7, ADMINISTRADOR v2.7 y PROJECT 311 v2.7.

### Evolutivo 30 (15 dic 2026) — Vista previa de anuncios (AD) estilo Meta y tipo ÁLBUM
- **Migración nueva:** `20261215120000_evolutivo30a.sql` (en `database/migraciones/`). Se corre en phpMyAdmin → pestaña SQL. Solo agrega columnas.
  - Para saber si ya se aplicó: `SHOW COLUMNS FROM ReviewSlide LIKE 'adTitle';` — si sale una fila, ya está aplicada; no la repitas.
- Subir `app.zip` (carpeta `app` adentro; se extrae en `reportes311/` para que quede `reportes311/app/server.js`), reiniciar en *Setup Node.js App* (LiteSpeed aplica el reinicio con `restart.txt` y puede tardar un minuto; el aviso es normal) y abrir `/api/health`.
- **Qué incluye:** vista previa de anuncios (feed de Facebook, feed de Instagram, historias y reels, columna derecha) con título, descripción, botón y dominio (por tarjeta en carruseles); el tipo CARRUSEL se muestra como ÁLBUM (mosaico en Facebook, carrusel en Instagram); se quitó la «Subida rápida».
- **Qué probar:** un AD con y sin datos del anuncio, un AD con varias imágenes, un ÁLBUM de 3, 5 y 7 imágenes, y la vista del cliente en `/r`.
- **Volver atrás:** restaurar la carpeta `app` del respaldo y reiniciar. Las columnas nuevas pueden quedarse; el código anterior las ignora.
- **Manuales:** Editor v3.8, ADMINISTRADOR v2.8 y PROJECT 311 v2.8.

### Evolutivo 31 (16 dic 2026) — Medidas del arte de los anuncios (1:1, 9:16 y 1200×628)
- **Migración nueva:** `20261216120000_evolutivo31a.sql` (en `database/migraciones/`). Se corre en phpMyAdmin → pestaña SQL. Solo agrega dos columnas; el arte que ya existe queda como 1:1.
  - Para saber si ya se aplicó: `SHOW COLUMNS FROM ReviewAsset LIKE 'format';` — si sale una fila, ya está aplicada; no la repitas.
- Subir `app.zip` (carpeta `app` adentro; se extrae en `reportes311/` para que quede `reportes311/app/server.js`), reiniciar en *Setup Node.js App* (LiteSpeed puede tardar un minuto) y abrir `/api/health`.
- **Qué incluye:** un AD acepta arte en 1:1, 9:16 y 1200×628 (imagen o video; las dos últimas son opcionales); las imágenes se validan por proporción (±2 %); la vista previa usa la medida de cada ubicación y avisa cuando falta; el cliente indica sobre cuál medida pide un cambio; el monitor sube arte nuevo por medida; el PDF muestra las tres medidas.
- **Qué probar:** un AD con las tres medidas, una imagen con medida equivocada (debe rechazarse), una medida faltante, un cambio pedido por el cliente en `/r` indicando la medida, arte nuevo de una sola medida en el monitor y el PDF.
- **Volver atrás:** restaurar la carpeta `app` del respaldo y reiniciar. Las columnas nuevas pueden quedarse; el código anterior las ignora.
- **Manuales:** Editor v3.9, ADMINISTRADOR v2.9 y PROJECT 311 v2.9.

### Evolutivo 32 (17 dic 2026) — Imágenes más livianas y pantalla de Almacenamiento
- **Sin migración.**
- Subir `app.zip` (carpeta `app` adentro; se extrae en `reportes311/` para que quede `reportes311/app/server.js`), reiniciar en *Setup Node.js App* (LiteSpeed puede tardar un minuto) y abrir `/api/health`.
- **Qué incluye:** las imágenes de Revisiones se optimizan en el navegador antes de subirlas (máx. 2160 px; los PNG con transparencia se conservan); aviso al subir videos de más de 30 MB; pantalla *Configuración › Almacenamiento* (solo ADMINISTRADOR) con el uso por módulo y borrado de versiones anteriores del arte de revisiones aprobadas (con motivo, queda en el Log).
- **Qué probar:** subir una foto pesada en una revisión, un video de más de 30 MB y, en *Almacenamiento*, la limpieza de una revisión aprobada.
- **Volver atrás:** restaurar la carpeta `app` del respaldo y reiniciar.

### Evolutivo 33 (19 dic 2026) — Facturas compactas, Notas y se elimina Campañas Meta
- **Migración nueva:** `20261219120000_evolutivo33a.sql`. **Borra** las tablas `MetaAccount` y `MetaAccess` (los datos de cuentas de Meta importadas se pierden; solo se recuperan con el respaldo de la base).
  - Para saber si ya se aplicó: `SHOW TABLES LIKE 'MetaAccount';` — si **no** sale ninguna fila, ya está aplicada; no la repitas.
- Subir `app.zip`, reiniciar y abrir `/api/health`. En *Setup Node.js App* se pueden borrar las variables `META_ACCESS_TOKEN` y `ANTHROPIC_API_KEY`, que ya no se usan.
- **Qué incluye:** estatus de factura compacto, fecha y hora en dos líneas (Facturas, Documentos y Registro de clientes), columna única «Saldo» con «Abonado» debajo, «?» en cada indicador de Facturas; «Baúl» pasa a **Notas** (`/notas`; `/baul` redirige); **Novedades** pasa a *Configuración*; se **eliminó el módulo Campañas Meta** (y la guía de IA). *Nota histórica:* el Evolutivo 12 (arriba) describe Campañas Meta tal como existió; el módulo ya no forma parte de la aplicación.
- **Qué probar:** Facturas (etiqueta de estatus, fechas, Saldo, «?»), Documentos y Registros, menú (Notas, Novedades en Configuración, sin Campañas Meta) y que `/baul` lleve a `/notas`.
- **Volver atrás:** restaurar la carpeta `app` del respaldo y reiniciar (las tablas de Meta solo regresan restaurando la base).

### Evolutivo 34 (21 dic 2026) — Nueva pantalla de Inicio
- **Sin migración.**
- Subir `app.zip`, reiniciar y abrir `/api/health`.
- **Qué incluye:** «Inicio» como primera opción del menú, con indicadores, listas y accesos rápidos según el perfil; la lista de reportes ahora está en `/reportes`.
- **Qué probar:** Inicio con cada perfil, que los números abran la pantalla correcta y que «Reportes» y «Volver» desde un reporte lleven a `/reportes`.
- **Volver atrás:** restaurar la carpeta `app` del respaldo y reiniciar.
- **Manuales (32, 33 y 34):** Editor v4.0, ADMINISTRADOR v3.0 y PROJECT 311 v3.0.

### Evolutivo 35 (28 dic 2026) — Buscador global, menú ágil y barra inferior en celular
- **Sin migración.**
- Subir `app.zip` (carpeta `app` adentro; se extrae en `reportes311/` para que quede `reportes311/app/server.js`), reiniciar en *Setup Node.js App* (LiteSpeed puede tardar un minuto) y abrir `/api/health`.
- **Qué incluye:** buscador global (⌘K / Ctrl+K) de reportes, clientes, proyectos, tareas, revisiones, facturas y notas según el perfil (el cliente, solo lo suyo) con atajos; opciones poco usadas bajo «Más»; grupos del menú que se recuerdan y pueden estar abiertos a la vez; menú contraíble a íconos; migas de pan en pantallas internas (sustituyen los botones «Volver»); barra inferior en celular con globitos de pendientes.
- **Qué probar:** el buscador con un folio, un cliente y una factura (y con un usuario cliente); dos grupos abiertos a la vez tras recargar; menú contraído; migas de pan en reporte, revisión, factura, documento y registro; la barra inferior y «Más» en celular.
- **Volver atrás:** restaurar la carpeta `app` del respaldo y reiniciar.
- **Manuales:** Editor v4.1, ADMINISTRADOR v3.1 y PROJECT 311 v3.1.

### Evolutivo 36 (29 dic 2026) — Tablas unificadas y vistas guardadas
- **Migración nueva:** `20261229120000_evolutivo36a.sql` (en `database/migraciones/`). Se corre en phpMyAdmin → pestaña SQL. Solo CREA la tabla `SavedView`; no toca ningún dato.
  - Para saber si ya se aplicó: `SHOW TABLES LIKE 'SavedView';` — si sale una fila, ya está aplicada; no la repitas.
- Subir `app.zip` (carpeta `app` adentro; se extrae en `reportes311/` para que quede `reportes311/app/server.js`), reiniciar en *Setup Node.js App* (LiteSpeed puede tardar un minuto) y abrir `/api/health`.
- **Qué incluye:** estilo común en todas las tablas (encabezado fijo, texto largo con «…», tarjetas en celular); barra con *Columnas*, *Compacto* y *Vistas*; filtros activos como etiquetas con conteo de resultados; vistas guardadas personales (hasta 20 por pantalla).
- **Qué probar:** en Facturas, aplicar un filtro, guardar una vista, abrirla y borrarla; ocultar una columna y recargar; modo compacto; encabezado fijo en una lista larga; y las tarjetas en celular en Facturas y Reportes.
- **Volver atrás:** restaurar la carpeta `app` del respaldo y reiniciar. La tabla nueva puede quedarse; el código anterior la ignora.
- **Manuales:** Editor v4.2, ADMINISTRADOR v3.2 y PROJECT 311 v3.2.

### Evolutivo 37 (30 dic 2026) — Consistencia visual: colores, avisos, vacíos y deshacer
- **Sin migración nueva.** Solo se sube el código (`app.zip` con la carpeta `app` adentro; se extrae en `reportes311/` para que quede `reportes311/app/server.js`), reiniciar en *Setup Node.js App* y abrir `/api/health`.
- **Qué incluye:** una sola regla de color para los estatus, avisos flotantes (guardado se quita solo; los errores se quedan), botones con jerarquía y desactivados mientras trabajan, esqueleto de carga, listas vacías con guía, «Guardado hace…» en las actividades de los reportes y «Deshacer» al archivar o eliminar notas.
- **Qué probar:** los colores de estatus en reportes, facturas y revisiones; un aviso de guardado y uno de error; una lista vacía; escribir en una actividad y ver «Guardado…»; archivar una nota y pulsar «Deshacer».
- **Volver atrás:** restaurar la carpeta `app` del respaldo y reiniciar; no hay nada en la base de datos que deshacer.
- **Manuales:** Editor v4.3, ADMINISTRADOR v3.3 y PROJECT 311 v3.3.

### Evolutivo 38 (31 dic 2026) — Accesibilidad y ayuda en cada pantalla
- **Sin migración nueva.** Subir `app.zip` (carpeta `app` adentro; se extrae en `reportes311/` para que quede `reportes311/app/server.js`), reiniciar en *Setup Node.js App* y abrir `/api/health`. El paquete ahora incluye los manuales en PDF (carpeta `app/manuales`), por eso pesa cerca de 98 MB.
- **Qué incluye:** botón «?» con ayuda en cada pantalla, recorrido de bienvenida por rol (primera vez en Inicio), descarga del manual desde el «?» (`/api/manual`, solo con sesión; TEAM 311 y CLIENTE no tienen manual), «?» en Finanzas › Porcentajes y en Desempeño, texto grande en *Mi perfil › Apariencia* (se guarda en la tabla `AppSetting`, clave `text_size:<id de usuario>`), mejor contraste, foco en ventanas emergentes, zonas de toque más grandes en celular y mensajes de error más claros.
- **Qué probar:** el recorrido con un usuario que no lo haya visto, el «?» en varias pantallas, la descarga del manual, «Texto grande», Esc en una ventana emergente y el modo oscuro.
- **Volver atrás:** restaurar la carpeta `app` del respaldo y reiniciar; no hay nada en la base de datos que deshacer (el ajuste de texto grande queda guardado y se ignora).
- **Manuales:** Editor v4.4, ADMINISTRADOR v3.4 y PROJECT 311 v3.4.

## 10. Respaldos

- Base de datos: cPanel, *Backup*, o un *Cron Job* con `mysqldump`. Descarga una copia fuera del hosting con frecuencia.
- Evidencias: incluye `reportes311-uploads/` en los respaldos de cPanel, o usa S3/Spaces con versionado.

## 11. Consumo de recursos (hosting compartido)

En CloudLinux los **hilos cuentan como procesos** del plan. El paquete ya limita lo que más consumía (a partir del Evolutivo 2):

- Al arrancar, `server.js` fija `UV_THREADPOOL_SIZE=2`, `TOKIO_WORKER_THREADS=2` (el motor de Prisma crea un hilo por núcleo del
  servidor si no se limita) y un tope de memoria de 512 MB (`NODE_MAX_HEAP_MB` lo cambia). Si defines esas variables en
  *Setup Node.js App*, se respetan las tuyas.
- Una sola instancia de Prisma por proceso, PDF de uno en uno con caché, archivos enviados por partes y menos escrituras al autoguardar.

- Las evidencias se suben como cuerpo directo y se guardan en disco por partes (hasta 100 MB sin cargarlas en memoria). La ruta de
  subida queda fuera del `proxy`, que en Next.js limita a 10 MB el cuerpo de las peticiones que pasan por él.
- Al arrancar, el proceso escribe en el log una línea `[proceso] inicio pid=… ppid=… nucleos=…`. Si ves muchas líneas seguidas, el
  proceso se está reiniciando; el número de núcleos indica cuántos hilos habría creado el motor de Prisma sin límite.

**Cómo revisar el consumo.** Abre `https://reportes.311consultores.com/api/health?token=TU_HEALTH_TOKEN` (agrega temporalmente
la variable `HEALTH_TOKEN`). El bloque `recursos` muestra `hilos`, `rssMB` (memoria), `descriptoresAbiertos`, `instanciasPrisma`
(debe ser 1) y los contadores de PDF. Si `hilos` supera ~30 o `rssMB` crece sin parar entre revisiones, avísame.

**Qué pedir a soporte si el servidor vuelve a caerse:** el detalle de los límites de tu plan (procesos/NPROC, procesos de entrada,
memoria y CPU) y la lista de procesos `node` de tu usuario en el momento del problema. En cPanel, *Resource Usage* muestra las
gráficas y los eventos en que se alcanzó cada límite.

## Notas de seguridad

- El límite de intentos de login es por proceso; Passenger puede levantar varios, así que el límite real es más laxo.
- Nunca subas el `.env` ni lo guardes dentro de `public_html`.
- Cambia la contraseña del administrador si la compartiste durante la instalación.
