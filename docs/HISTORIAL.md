# Historial de trabajo

Registro inicial basado unicamente en las conversaciones disponibles.
No implica cambios en el repositorio.

## 2026-11-15

- Se reviso estaticamente la estructura, tecnologias y funcionalidades.
  No se modificaron archivos ni se ejecutaron comandos.
- Se realizo una auditoria estatica de integracion frontend/backend, API,
  roles, relaciones y Docker. Se identificaron discrepancias de configuracion
  y areas incompletas; no se ejecutaron pruebas ni migraciones.
- Se propuso un sistema de documentacion de continuidad. La propuesta fue
  autorizada y se crearon los cinco documentos; no se modifico codigo ni
  configuracion. No se ejecutaron pruebas.

## 2026-11-19

- Se agrego el campo empresa al registro de patrocinadores y se envio al API
  existente.
- Se habilito carga y eliminación de foto de perfil desde la interfaz.
- Se implementaron consulta y marcado de notificaciones para usuarios
  autenticados.
- Se implementaron reportes administrativos con historial y descarga CSV.
- Los archivos PHP modificados pasaron la revisión sintáctica de `php -l`.
- No se ejecutaron migraciones ni pruebas de ejecución, y el build frontend
  quedó pendiente por una limitación de rutas UNC en el entorno de validación.

- Se corrigió el error de Vite relacionado con `AdminDisciplinas.tsx`.
  El componente existía solo con el nombre incorrecto `AdminDiciplinas.tsx`;
  se restauró el nombre correcto y se eliminó el duplicado.
- Se reinició el contenedor frontend y se verificó `http://localhost:5173/`.
  La respuesta fue HTTP 200 y Vite quedó ejecutándose en el puerto 5173.

## 2026-11-20

- Se verifico el build frontend con `docker compose exec frontend npm run build`;
  TypeScript y Vite finalizaron correctamente.
- El linter terminó sin errores y reportó advertencias de React/hooks.
- La API de publicaciones respondió HTTP 200 con `imagen`, `meta`,
  `recaudado` y `donantes`; el frontend ya usa esos campos para imagen y
  progreso de recaudación.
- Se añadió el contador de notificaciones no leídas al menú y se actualiza al
  marcar notificaciones como leídas.
- La sección de exploración se conectó al endpoint existente `/deportistas`.
  Se comprobó que las rutas de creación de ofertas invocadas previamente por
  el frontend no existen en `src/routes/api.php`; se deshabilitó la acción en
  la interfaz hasta que se implemente la API.
- No se ejecutaron migraciones ni cambios a la base de datos.

- Se implementó `POST /api/ofertas` autenticado para patrocinadores. Valida
  `solicitud_id`, `patrocinador_id`, `monto_numerico` positivo y
  `condiciones_texto`; requiere que el patrocinador coincida con la sesión y
  que la solicitud exista y continúe abierta. Crea la oferta con estado
  `pendiente` y una notificación para el deportista.
- El endpoint usa la solicitud para determinar `deportista_id`; el esquema
  existente no almacena `solicitud_id` en `ofertas_patrocinio`, por lo que no
  se hizo una migración.
- El listado de deportistas ahora incluye solicitudes abiertas y el botón
  “Enviar oferta” quedó conectado a la nueva API.
- Validación: `php -l` pasó en los controladores y rutas; `php artisan
  route:list --path=api/ofertas` mostró GET, POST y PATCH; el build frontend
  pasó; `/api/deportistas` respondió con solicitudes abiertas.
- No se ejecutó una petición POST de prueba para evitar escribir datos reales.

- A solicitud del usuario, se creó `App\Models\OfertaPatrocinio` y se agregó
  `solicitud_id` a `$fillable`.
- El controlador ahora crea la oferta mediante el modelo e incluye
  `solicitud_id` en los valores guardados; la creación y notificación siguen
  dentro de la misma transacción.
- La tabla no usa timestamps según la migración del repositorio, por lo que el
  modelo desactiva timestamps automáticos.
- Validación: `php -l` pasó en modelo y controlador, y Laravel sigue registrando
  `POST /api/ofertas`. No se hizo una inserción de prueba.
- El usuario confirmó que la base activa en pgAdmin tiene `solicitud_id`; la
  migración versionada del repositorio todavía no refleja esa columna.

- Se creó una migración para sincronizar `solicitud_id` nullable y su clave
  foránea a `solicitudes_apoyo`. La migración detecta una columna/clave
  existentes para evitar duplicados, y su `down()` elimina la FK y la columna.
- La migración no se ejecutó para no modificar la base activa.

- Al investigar el error 500, los logs de Laravel mostraron
  `SQLSTATE[42703]`: la conexión `pgsql` al host `db`, base `apoyo_deportivo`,
  no encontraba `ofertas_patrocinio.solicitud_id`. La traza identificó
  `OfertaController.php:33`; la transacción impedía insertar oferta y aviso.
- El usuario autorizó ejecutar solo la migración
  `2026_11_21_000002_add_solicitud_id_to_ofertas_patrocinio_table`; Laravel la
  reportó `DONE` y la inspección de esquema confirma la columna.
- La tabla `notificaciones` activa contiene `usuario_id`, `solicitud_id`,
  `oferta_id`, `mensaje`, `fecha` y `leido`, sin `tipo`. No existe modelo
  `Notificacion` y el controlador usa `DB::table`, por lo que `$fillable` no
  participa en esa inserción.
- Se validó que la migración quedó registrada. No se envió otra oferta de
  prueba; queda confirmar el flujo completo desde la interfaz.

- Se creó y ejecutó la migración
  `2026_11_21_000003_add_tipo_and_prioridad_to_notificaciones_table`.
  Agrega `tipo` nullable para conservar registros históricos y `prioridad`
  con default `baja`.
- El esquema PostgreSQL confirmó las columnas, el tipo varchar y el default.
- Las nuevas notificaciones de oferta/respuesta de oferta y donación asignan
  categorías; `GET /notificaciones` entrega `tipo` y `prioridad`, que el
  frontend presenta como etiquetas.
- No se modificaron registros históricos ni se crearon datos de prueba.

- Se instaló `react-qr-code` y se agregó un modal reutilizable de confirmación
  con el perfil del deportista, monto, QR ficticio y spinner por tres segundos.
- El pago simulado de una donación llama al endpoint existente de donaciones
  y actualiza el progreso local; el pago de una oferta usa un PATCH autenticado
  que valida patrocinador/estado y notifica al deportista al marcarla
  `completada`.
- Se agregaron Toasts de éxito para ambos flujos y se incluyó el estado
  `completada` en ofertas recibidas.
- El build frontend pasó, con una advertencia por un bundle JavaScript mayor a
  500 kB. No se ejecutó `php -l` ni se probaron los endpoints en runtime.
- No se generaron donaciones ni ofertas de prueba.

- Se consultaron en modo solo lectura las tablas de la base configurada para
  Laravel mediante Tinker en Docker: `ofertas_patrocinio` tiene 3 registros,
  `notificaciones` 7 y `solicitudes_apoyo` 3. No se insertaron ni modificaron
  datos; los conteos no verifican por si solos los flujos de escritura.

- Se creó y ejecutó en Docker una migración que agrega `monto_recaudado` a
  solicitudes y `solicitud_id` único y nullable a publicaciones. Los montos
  de ofertas completadas existentes se copiaron al acumulado de su solicitud.
- Al completar una oferta, la transacción acumula su monto una sola vez en la
  solicitud vinculada. El API de publicaciones suma ese acumulado con las
  donaciones de la publicación, y el formulario permite vincularla a una
  solicitud abierta propia.
- La vista del muro vuelve a consultar publicaciones tras un pago de oferta.
- No se generaron pagos ni registros de prueba; no se ejecutaron pruebas de
  escritura de API ni build frontend.

- Se instalaron `jspdf`, `jspdf-autotable` y `xlsx` para exportar informes.
- La version de `xlsx` publicada en npm generó alertas de seguridad; se cambió
  a la distribución oficial SheetJS 0.20.3. La auditoría posterior reportó
  cero vulnerabilidades.
- Se agregó una consulta autenticada de reportes administrativos que devuelve
  una fila por deportista, con disciplinas, donaciones y ofertas completadas,
  estado de cuenta y fecha de registro.
- La vista administrativa presenta el detalle y permite descargarlo como PDF
  con marca de Apoyo Deportivo o como Excel. El CSV de reportes generales se
  conserva.
- El build frontend y `php -l` para controlador/rutas pasaron. El bundle
  principal supera 500 kB y Vite conserva la advertencia de tamaño.
- No se consultaron ni modificaron registros de la base de datos.

## 2026-11-21

- Se mejoro la exportacion Excel: encabezados en negrita con fondo azul marino
  y texto blanco, y se conservaron los anchos de columna y el formato monetario.
  Se uso `xlsx-js-style` porque la distribucion Community de SheetJS no escribe
  estilos de celda.
- Se dio formato formal al PDF: logo a la izquierda, titulo solicitado,
  fecha de generacion a la derecha, encabezado azul marino con texto blanco y
  pie con numero de pagina en todas las paginas.
- Validacion: `npm run build` paso y `npm audit` reporto cero vulnerabilidades.
  Vite mantuvo la advertencia existente de que el bundle principal supera
  500 kB. No se probo visualmente la descarga desde el navegador.
- Se corrigio el comando del servicio `frontend` en Docker Compose para dar
  permiso de ejecucion a Vite antes de iniciarlo. Se ejecutaron `docker compose
  down` y `docker compose up -d --build`; el contenedor quedo `Up`, los logs
  reportan Vite listo en el puerto 5173 y `http://localhost:5173/` respondio
  HTTP 200 sin errores de permisos.
- Se agregaron fondos fotográficos a las tarjetas de disciplinas e historia,
  y un video de Pexels en la sección de bienvenida con capa oscura para el
  contraste y reproducción automática, silenciosa y en bucle.
- Se integraron en la sección histórica imágenes de Wikimedia Commons para
  Marco Etcheverry, Jaime Moreno y Héctor Garibay con créditos/licencias. Los
  enlaces propuestos para las cuatro figuras no correspondían a archivos
  disponibles; para Ángela Castro se dejó un marcador con su nombre, sin
  atribuirle una foto no verificada. Se retiró de la landing la sección de
  deportistas que necesitan apoyo.
- La URL de fútbol sugerida para historia devolvió HTTP 404 y se sustituyó por
  otra imagen de Unsplash que respondió HTTP 200. Las imágenes de atletismo y
  el video de Pexels respondieron HTTP 200.
- Validación: el build frontend pasó y `http://localhost:5173/` respondió
  HTTP 200. En navegador, las tres fotos reales de Wikimedia cargaron; a 390
  px de ancho no hubo desbordamiento horizontal, la sección retirada no
  apareció y el video alcanzó `readyState=4`. Vite mantiene la advertencia del
  bundle principal mayor a 500 kB.
- Se reemplazó el marcador de Ángela Castro por la imagen de Unsplash indicada
  en un elemento `<img>` con `object-fit: cover`; carga correctamente en
  navegador y se identifica como ilustrativa, no como una foto verificada de
  la deportista. El video de Pexels indicado devuelve HTTP 404 con GET; según
  la preferencia del usuario, se dejó una imagen fija deportiva de Unsplash.
- Validación: el build frontend pasó; la imagen de Unsplash respondió HTTP 200
  y se comprobó su carga y ajuste en navegador. La imagen fija alternativa
  también respondió HTTP 200; no se validó reproducción de video.
- Se unificó la altura de imagen de las tarjetas históricas y se fijó
  `object-fit: cover` con alineación superior. Las descripciones se limitan a
  cinco líneas y las tarjetas usan una disposición flexible para alinearse.
  Las imágenes de Marco Etcheverry y Ángela Castro se sustituyeron por los
  recursos deportivos de Unsplash indicados y se marcaron como ilustrativas.
- Validación: build frontend correcto; ambos recursos responden HTTP 200.
  En viewport móvil de 390 px las cuatro imágenes conservaron altura de 230 px,
  ajuste cover/top y no hubo desbordamiento horizontal. Vite mantiene el aviso
  existente de tamaño del bundle principal.
- Se restauró el retrato de dominio público de Marco Etcheverry y se sustituyó
  la imagen ilustrativa de Ángela Castro por una fotografía Wikimedia de una
  marchista en competencia (se aclara que no es Ángela). La URL de foto de
  Ángela suministrada devuelve HTTP 400. Se eliminó el recorte de biografías;
  las tarjetas muestran el texto completo y conservan imágenes de altura fija,
  con `object-fit: cover` y alineación superior.
- Validación: build frontend correcto. En localhost las cuatro imágenes
  cargaron con 230 px de altura y ajuste cover/top; las descripciones no tienen
  clamp y no desbordan. A 390 px no hubo overflow horizontal. Vite mantiene la
  advertencia existente por el tamaño del bundle principal.
- Se unificó el marcado de las cuatro tarjetas para mantener imagen arriba y
  contenido debajo. El bloque de imagen queda fijo en 230 px, con `object-fit:
  cover` y alineación superior; las biografías conservan el texto completo.
- La URL de Wikimedia solicitada para Marco responde HTTP 400. Se utilizó una
  imagen genérica de un futbolista en acción, verificada con HTTP 200 y marcada
  como ilustrativa; se mantuvieron las fotos de Jaime y Héctor.
- Validación: `npm run build` pasó. En localhost, las cuatro tarjetas tienen
  la misma estructura, las imágenes cargan con 230 px y las biografías no
  tienen recorte ni overflow; la página móvil no presenta desbordamiento
  horizontal. Vite conserva la advertencia del bundle principal mayor a 500 kB.

### 21 de noviembre de 2026

- Al registrar un deportista, se crean notificaciones para todos los usuarios
  administradores dentro de la transacción de registro.
- La vista compartida de notificaciones distingue el nuevo tipo de registro.
  En el rol administrador, tras diez segundos muestra una alerta simulada
  roja de prioridad alta y actualiza el badge; esa alerta no se guarda en la
  base de datos.
- Validación: el build frontend pasó (`tsc -b` y `vite build`). Vite conserva
  la advertencia existente por el tamaño del bundle principal. No se ejecutó
  una prueba de registro real ni verificaciones del backend.

## 2026-11-24

- Se revisaron las relaciones y modulos existentes antes de ampliar el
  sistema. Se agrego perfil editable de patrocinador con resumen de donaciones,
  ofertas completadas, deportistas apoyados e historial.
- Se agrego un registro administrativo de donantes calculado desde
  `donaciones`, con acceso al detalle de personas protegido para
  administradores. Los reportes muestran importes de registros existentes;
  la interfaz aclara que el pago actual es simulado.
- Se agrego captura de resultados deportivos por disciplina y se ampliaron los
  reportes de futbol/atletismo con filtros, datos de perfil, historial de
  competencias, estadisticas y estado de apoyo.
- Se agrego un planificador administrativo de campanas con nombre, objetivo,
  descripcion, fecha, estado y resultados manuales, junto con sugerencias de
  difusion. No se instrumentaron metricas de alcance.
- Se crearon migraciones para `registros_deportivos` y
  `campanas_marketing`; no se ejecutaron ni se modificaron datos de la base
  activa.
- Validacion: las 10 pruebas Laravel pasaron (46 aserciones), el build
  TypeScript/Vite paso y las rutas API nuevas se registraron. Oxlint ejecutado
  directamente con Node termino con 0 errores y 14 advertencias; el script
  `npm run lint` no pudo iniciar por permisos de ejecucion del binario montado.
  Vite conserva la advertencia del bundle principal mayor a 500 kB.
- No se probaron visualmente los nuevos paneles ni se aplicaron migraciones.

## 2026-11-26

- Se actualizó el formulario de acceso en `AuthModal.tsx`: el correo usa
  `type=email`, `name=email`, `id=email` y `autoComplete=username`; la
  contraseña usa `type=password`, `name=password`, `id=password` y
  `autoComplete=current-password`. El formulario usa la etiqueta HTML
  `<form onSubmit={enviar}>`.
- Se retiró el control para revelar la contraseña, para mantener el campo
  permanentemente como `type=password`, según lo solicitado.
- Validación: `docker compose exec -T frontend npm run build` pasó. No se
  realizó una comprobación visual en navegador.
- En `AuthModal.tsx`, tras autenticarse se intenta guardar un
  `PasswordCredential` si el navegador soporta Credential Management API; los
  errores de almacenamiento se registran sin invalidar el login y se espera
  150 ms antes de cerrar el modal.
- Se confirmó estáticamente que Vite solo proxifica `/api` y `/storage`, que
  el inicio con Compose no ejecuta seeds ni resets, y que PostgreSQL ya usa el
  volumen persistente `dbdata`. Se configuró el servicio Laravel `app` para
  usar ese PostgreSQL y esperar a que esté listo antes de iniciar.
- No se leyeron archivos `.env` ni se ejecutaron comandos, pruebas o reinicios;
  falta comprobar la conexión efectiva y la persistencia tras reiniciar.
- Se eliminó del registro de patrocinadores el campo Empresa o institución;
  la validación Laravel mantiene `empresa` opcional y la creación conserva un
  valor compatible con el esquema existente.
- Se agregó un endpoint autenticado para que patrocinadores consulten perfiles
  completos de deportistas, incluyendo correo, disciplinas, categoría, región,
  medallas, trayectoria, objetivos y biografía sin truncar.
- El detalle administrativo de usuarios ahora incluye datos deportivos de
  deportistas; la tabla ofrece una acción con icono de ojo para abrir el modal.
- Se añadió una prueba de integración para el perfil completo, la protección
  del correo y el detalle administrativo; no se ejecutó.
- No se ejecutaron comandos de Laravel; la implementación quedó revisada
  estáticamente.
- El modal de registro limita su contenedor a `90vh`, permite scroll vertical
  y añade espacio inferior al formulario. Validación visual en navegador a
  1280x720: el modal mide 90vh y el botón «Crear cuenta» aparece al desplazarse.
- El detalle administrativo ahora muestra la información deportiva por rol,
  incluido el estado de apoyo calculado desde donaciones y ofertas completadas.
  El acceso con icono de ojo también está disponible para patrocinadores.
- Se corrigió el acumulado de donaciones por deportista en el detalle del
  patrocinador y se amplió la prueba del endpoint para cubrir perfiles de
  ambos roles y varias donaciones. No se ejecutaron pruebas ni build.
- La vista de reportes ahora presenta KPIs globales para futbol y atletismo,
  pestañas por disciplina, filtros por nombre/categoria/region/estado de apoyo
  y una tabla con foto, perfil, aportes y fecha de registro.
- Las exportaciones PDF y Excel incluyen el resumen de KPIs y el detalle
  correspondiente a la pestaña y filtros actuales, incluida la disponibilidad
  de foto. «Con apoyo» usa el criterio confirmado de donaciones y ofertas
  completadas registradas. VS Code Problems no reportó errores en el
  componente; no se ejecutó build ni se validó visualmente el panel.
- Se reemplazó el CSV del resumen general por una tabla global de transacciones
  y descargas PDF/Excel con fecha, patrocinador, deportista, monto en Bs, tipo
  y estado. `GET /api/admin/reportes/transacciones` une donaciones con
  publicaciones y usuarios, y ofertas con los usuarios correspondientes; no
  se modificó el esquema ni se ejecutaron migraciones.
- Las donaciones registradas se presentan como completadas. Las ofertas
  pendientes y aceptadas se presentan como pendientes, las completadas como
  completadas y las rechazadas se excluyen. La fecha de donación usa
  `created_at`; la de oferta usa la primera notificación relacionada y queda
  vacía si no existe.
- Validación: las 11 pruebas de `ReportesDeportivosTest` pasaron (86
  aserciones) usando SQLite en memoria. `docker compose exec -T frontend npm
  run build` pasó con la advertencia existente de bundle mayor a 500 kB. No se
  hicieron cambios ni verificaciones sobre registros reales y no se validó la
  interfaz en navegador.

## 2026-11-27

- Se creó `BienvenidaMail` con vistas HTML y texto plano, y se conectó al
  registro para enviarse después de confirmar la creación del usuario.
- El encabezado usa el distintivo de trofeo y el nombre de marca de la
  interfaz; el repositorio no contenía un archivo de logo reutilizable para
  correos.
- Se añadieron en `src/.env.example` los valores de ejemplo de Mailtrap
  Email Sandbox como comentarios; el mailer `log` sigue siendo el valor local
  predeterminado. No se leyó ni modificó `src/.env` ni se almacenaron
  credenciales.
- Validación: la prueba `AuthControllerTest` pasó (1 prueba, 4 aserciones)
  usando `Mail::fake`, sin conexión SMTP ni envío de correos reales. No se
  aplicaron migraciones.
- Se habilitó recuperación con el broker de Laravel, proveedor Eloquent para
  `Usuario`, campo `correo` y enlaces a la ruta SPA configurada por
  `FRONTEND_URL`. La migración base ya crea `password_reset_tokens`; no se
  añadió ni ejecutó otra migración.
- Se agregaron confirmaciones de donación y oferta completada al patrocinador,
  aviso de nueva oferta al deportista y aviso de aceptación al patrocinador.
  Los avisos de pago y aceptación son distintos; rechazar una oferta no envía
  el correo de aceptación y repetir una oferta completada no duplica el envío.
- Los envíos se realizan después de las transacciones y se protegen con
  `try-catch`; ante una excepción se registra una advertencia y se conserva la
  respuesta exitosa de la operación.
- Se añadió el enlace “¿Olvidaste tu contraseña?” y la página para establecer
  una nueva contraseña.
- Validación: 18 pruebas Laravel pasaron (110 aserciones) en SQLite en
  memoria; incluyen `Mail::fake` y un fallo SMTP simulado. El build frontend
  pasó con la advertencia existente de bundle mayor a 500 kB. No se accedió a
  `src/.env` manualmente ni se probó el envío real de estos nuevos mensajes.
- El usuario confirmó que el correo de bienvenida anterior ya llega mediante
  Brevo; la entrega de estos flujos nuevos queda pendiente de prueba con ese
  proveedor.

## 2026-12-14

- Se configuró el servicio `web` de Docker Compose con `nginx:alpine`, el puerto
  público `8000:80`, el volumen de `src/` y la configuración Nginx existente
  que dirige Laravel a PHP-FPM.
- El proxy de Vite ya apuntaba a `http://web:80`, por lo que no fue necesario
  cambiar `frontend/vite.config.ts`.
- Se levantaron los servicios existentes de Docker Compose sin reconstruir el
  backend, porque el intento de build falló al cargar las definiciones internas
  de Docker Bake.
- Validación: `app`, `db`, `frontend` y `web` quedaron en estado `Running`;
  PostgreSQL informó `healthy`. `/api/estadisticas` respondió HTTP 200 tanto
  desde Nginx en el puerto 8000 como desde el proxy de Vite en el puerto 5173.

## 2026-12-15

- Se configuraron las URL públicas del frontend en los `.env` locales de
  backend y frontend, sin incluir esos archivos en el control de versiones.
- Los QR de donaciones y ofertas ahora enlazan a `/recibo`, una ruta pública
  que muestra deportista, monto, concepto y la marca Apoyo Deportivo. La página
  aclara que el recibo es de demostración y no confirma un cobro real.
- Validación: `npm run build` pasó con la advertencia existente de bundle
  mayor a 500 kB. Docker Compose reinició sus cuatro servicios y Laravel
  confirmó que la caché de configuración se limpió. La ruta del recibo se
  comprobó en el navegador local; no se validaron ngrok externo ni el escaneo
  del QR desde un dispositivo móvil.
- Diagnóstico completo del sistema: `migrate:status` mostró las 16
  migraciones aplicadas; los modelos coinciden con las columnas reales; build
  frontend correcto (advertencia de bundle de 1,97 MB). Se detectó que las
  pruebas se conectaban a PostgreSQL real por las variables `DB_*` de Docker;
  fallaron en su primer `CREATE TABLE` sin modificar datos.
- Con autorización del usuario:
  - `src/phpunit.xml` fuerza SQLite en memoria con `env` y `server`
    (`force="true"`). Resultado: 20 pruebas pasaron (112 aserciones) sin
    conexiones `pgsql`.
  - `frontend/vite.config.ts` agrega `allowedHosts` para el dominio ngrok
    `sputter-class-ceremony.ngrok-free.dev`. Validación local con encabezado
    `Host`: 200 para ese dominio y 403 para otro. No se probó el túnel real.
  - `Notificaciones.tsx`: la alerta simulada del administrador queda detrás de
    `VITE_DEMO_ALERTAS=true` (desactivada por defecto). Build correcto; sin
    validación visual en navegador.
  - Se cambió la contraseña de la cuenta administradora en la base (la nueva
    se comunicó al usuario y no se registra aquí). El seeder no se modificó.
  - Se insertaron 2 campañas de demostración (sin resultados) y una donación
    de Bs 100 de "Empresa Demo" a la publicación 5 con su notificación al
    deportista, en una transacción. No se enviaron correos.
- Flujo de pago, a pedido del usuario:
  - `ReciboPago.tsx`: se retiró el recuadro "Comprobante de demostración".
  - `PagoSimulado.tsx`: al pulsar pagar se abre una pestaña; tras los tres
    segundos y el registro en la API, carga `/recibo` con los datos del pago.
    El QR del modal sigue usando la URL pública.
  - Correos: `AgradecimientoAporteMail` incluye la fecha (America/La_Paz);
    nuevo `ApoyoRecibidoMail` avisa al deportista en donaciones y ofertas
    completadas. Cada envío tiene su propio `try-catch`.
  - Validación: 20 pruebas pasaron (116 aserciones) en SQLite en memoria con
    `Mail::fake` y un fallo SMTP simulado para ambos correos; build frontend
    correcto. No se probó en navegador ni el envío real por Brevo.
- A pedido del usuario, `PagoSimulado.tsx` dejó de abrir una pestaña nueva:
  tras los tres segundos y el registro correcto en la API navega con
  `useNavigate` a `/recibo` en la misma pestaña; si el pago falla no navega y
  el modal muestra el error. El QR conserva la URL pública. `/recibo` no tiene
  protección de sesión y la sesión vive en `AuthProvider` (raíz) con token en
  `localStorage`. Validación: build correcto; `/recibo` respondió 200 sin
  sesión en local y con el host de ngrok. No se probó el botón Atrás en
  navegador.
