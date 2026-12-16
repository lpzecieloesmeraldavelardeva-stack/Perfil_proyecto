# Estado del proyecto

Ultima revision documental: 15 de diciembre de 2026.
Base: diagnóstico con `migrate:status`, build frontend, 20 pruebas Laravel
(SQLite en memoria, ya aislado de PostgreSQL) y conteos de solo lectura. El
usuario confirmó la recepción del correo de bienvenida con Brevo; los flujos
nuevos solo se validaron con `Mail::fake`.

## Diagnóstico del 15 de diciembre de 2026

- Las 16 migraciones están aplicadas en PostgreSQL, incluidas las de
  registros deportivos y campañas. Los modelos `Usuario`, `Patrocinador`,
  `OfertaPatrocinio` y `Donacion` coinciden con las columnas reales.
- Todos los módulos del panel (deportista, patrocinador y administrador)
  están conectados a rutas existentes. Las rutas de administración validan el
  rol.
- Corregido: las pruebas usaban la base PostgreSQL real porque Docker define
  `DB_*` en el contenedor. `phpunit.xml` ahora fuerza SQLite en memoria
  (`env` y `server` con `force="true"`). No se modificaron datos: cada prueba
  falló en su primer `CREATE TABLE`.
- Corregido: Vite acepta el host `sputter-class-ceremony.ngrok-free.dev`
  (`allowedHosts`). Se comprobó con encabezado `Host` en local (200; otros
  hosts 403). No se probó el túnel ngrok real ni el escaneo desde un celular.
- La alerta simulada de notificaciones del administrador solo aparece con
  `VITE_DEMO_ALERTAS=true` en `frontend/.env`; por defecto está desactivada.
- Contraseña del administrador cambiada en la base. El seeder conserva la
  contraseña de ejemplo y la restablecería si se vuelve a ejecutar.
- Datos de demostración: 2 campañas internas (activa y planificada, sin
  resultados) y una donación marcada como "Donación de demostración" de la
  cuenta "Empresa Demo".
- Sin ruta 404 en el frontend; ESLint no tiene archivo de configuración.

## Proposito y arquitectura

Plataforma web para conectar deportistas bolivianos y patrocinadores.

- Frontend: React 19, TypeScript, Vite 8, React Router y React Bootstrap
  (`frontend/`).
- Backend: PHP 8.3, Laravel 13 y Laravel Sanctum (`src/`).
- Infraestructura declarada: Docker Compose, Nginx y PostgreSQL 16; Vite
  configura un proxy para `/api` y `/storage`.
- Docker Compose deja disponibles Nginx en `8000`, Vite en `5173`, PostgreSQL
  en `5433` y PHP-FPM interno en `9000`.
- Esquema de dominio: usuarios con roles, deportistas, patrocinadores,
  disciplinas, perfiles deportivos, logros, solicitudes, ofertas y
  notificaciones.

## Funcionalidades observadas en el codigo

- Pagina publica con disciplinas, estadisticas e imagenes de deportistas
  destacados.
- Registro e inicio de sesion para deportista y patrocinador.
- Registro con envío de correo de bienvenida HTML y texto; conserva el
  distintivo de trofeo y nombre de Apoyo Deportivo. El envío se ejecuta tras
  confirmar la creación de la cuenta.
- Recuperación de contraseña mediante el broker estándar de Laravel adaptado
  al modelo `Usuario` y al campo `correo`, con vista SPA para solicitar y
  cambiar la contraseña.
- Correos transaccionales al registrar ofertas, aceptarlas y completar
  donaciones u ofertas. Los fallos de transporte se registran y no detienen
  la operación principal.
- Registro de patrocinador con selección de forma de ayuda; la empresa no se
  solicita durante el alta y sigue disponible en el perfil editable.
- Perfil de deportista, foto, logros y solicitudes de apoyo.
- Consulta y respuesta a ofertas por parte del deportista.
- Panel con secciones para los roles deportista, patrocinador y administrador.
- Consulta y marcado de notificaciones.
- Indicador de notificaciones no leidas en el menu del panel.
- El registro de deportistas crea notificaciones para los administradores;
  la alerta de demostracion prioritaria (diez segundos despues de abrir
  notificaciones) solo se muestra si `VITE_DEMO_ALERTAS=true`.
- Resumen general administrativo con historial global de donaciones y ofertas,
  exportable a PDF y Excel con fecha, patrocinador, deportista, monto en Bs,
  tipo y estado. Usa registros existentes; las ofertas toman su fecha de la
  primera notificacion relacionada, y las rechazadas se excluyen.
- Reporte administrativo detallado por deportista con disciplina, recaudacion
  total, estado y fecha; PDF con formato formal y paginacion, y Excel con
  encabezados estilizados, anchos de columna y formato monetario.
- Vista de reportes con KPIs generales de futbol y atletismo, pestañas por
  disciplina, filtros por nombre/categoria/region/apoyo y exportaciones PDF y
  Excel con resumen gerencial y detalle de las filas filtradas. "Con apoyo"
  significa donaciones u ofertas completadas registradas.
- Perfil del patrocinador con datos de cuenta y empresa editables, deportistas
  apoyados e historial de donaciones y ofertas completadas.
- Registro administrativo de donantes basado en donaciones existentes y
  detalle individual de patrocinadores restringido al administrador.
- Consulta de perfil deportivo completo por patrocinadores mediante un detalle
  autenticado; el administrador ve también los datos deportivos desde Usuarios.
- Registro deportivo de futbol y atletismo con competencias, fechas,
  estadisticas especificas y filtros por disciplina, nombre y estado de apoyo.
- Planificador interno de marketing para administradores con campanas,
  estados y resultados documentados manualmente.
- Gestion de carga y eliminacion de foto de perfil.
- El muro consume imagen, meta, recaudado y donantes; la API publica confirmo
  esos campos durante una prueba local.

## Pendiente o incompleto

- Las donaciones siguen usando pago simulado; sus importes son registros de
  la plataforma y no prueban transacciones procesadas externamente.
- Los resultados deportivos los declaran los deportistas; no hay verificacion
  documental o por una federacion.
- Las campanas son internas. La plataforma no registra impresiones, visitas
  ni alcance; los resultados son texto documentado por administradores.
- Las donaciones y ofertas tienen un flujo de pago simulado con QR a un recibo
  público de demostración y espera visual de tres segundos. El recibo muestra
  deportista, monto y concepto (sin el aviso de demostración, retirado a
  pedido del usuario) y la misma pestaña navega a él (React Router) al completar el pago. Al
  completarse, el patrocinador recibe un correo con deportista, monto y fecha,
  y el deportista una notificación y un correo de apoyo recibido. Las
  publicaciones pueden vincularse a una solicitud abierta; donaciones y
  ofertas completadas vinculadas se reflejan en su progreso. La solicitud
  acumula los montos de ofertas completadas.
- El endpoint valida el rol e identidad del patrocinador, solicitud existente
  y abierta, y monto positivo. Inserta la oferta pendiente y notifica al
  deportista. `OfertaPatrocinio` permite asignar `solicitud_id` y el endpoint
  lo persiste en la oferta. La migracion
  `2026_11_21_000002_add_solicitud_id_to_ofertas_patrocinio_table` se ejecuto
  en la base configurada para Laravel tras confirmar que la columna faltaba.
- `notificaciones` cuenta con `tipo` nullable y `prioridad` con valor por
  defecto `baja`. Las ofertas y donaciones nuevas asignan tipo; el API y el
  frontend muestran tipo y prioridad.
- Las migraciones puntuales de ofertas, notificaciones y recaudacion se
  aplicaron con autorizacion. El acumulado de ofertas completadas se almacena
  en `solicitudes_apoyo.monto_recaudado`; el API de publicaciones suma ese
  valor a las donaciones de cada publicacion vinculada.

## Hallazgos estaticos confirmados; efecto en ejecucion no probado

1. `docker-compose.yml` configura PostgreSQL, mientras
   `src/.env.example` elige SQLite y no define `DB_HOST=db`. El `.env.example`
   de la raiz deja vacias las variables de PostgreSQL. Falta verificar el
   `.env` efectivo y el servicio real.
2. La migracion de dominio agrega una restriccion con
   `ALTER TABLE ... ADD CONSTRAINT`; SQLite no soporta esa forma. No se
   ejecuto la migracion.
3. El seeder incluye una contrasena administrativa fija. La cuenta activa ya
   usa otra contrasena (2026-12-15), pero volver a ejecutar el seeder podria
   restablecerla.
4. Sanctum no establece expiracion global y el frontend guarda el token en
   `localStorage`. No se evaluo el despliegue ni el modelo de amenazas.
5. `auth.php` apunta al modelo `User`/tabla `users`; los flujos propios usan
   `Usuario`/tabla `usuarios`. Puede afectar funciones que usen el guard
   tradicional; no se encontro evidencia de fallo en el flujo actual de
   tokens.
6. Las fotos usan `/storage/...`, pero no se encontro `public/storage` ni un
   paso documentado para crear el enlace publico. Debe comprobarse en runtime.

## Verificaciones pendientes

- Verificar en navegador los modulos autenticados con datos reales (las
  migraciones ya estan aplicadas).
- Probar el QR a traves del tunel ngrok real y desde un celular.
- Probar visualmente los nuevos paneles de patrocinador, donantes, reportes,
  rendimiento y campanas en computadora y movil.
- Conteos de solo lectura desde `php artisan tinker` en el contenedor `app`
  (2026-11-20): `ofertas_patrocinio` 3, `notificaciones` 7 y
  `solicitudes_apoyo` 3. Esto confirma registros accesibles mediante la
  conexion configurada para Laravel, pero no valida por si solo todos los
  flujos de escritura.
- Confirmar el `.env` efectivo, la conexion desde Laravel a PostgreSQL y el
  estado de disponibilidad de la base al iniciar los contenedores.
- Probar en navegador la recuperación de contraseña y los correos de ofertas
  y donaciones con el proveedor de correo configurado; solo se validaron con
  `Mail::fake`.
- Probar en navegador la creacion y respuesta de ofertas con cuentas de prueba.
- Probar en navegador los flujos autenticados de notificaciones, donaciones
  y carga de fotos con las cuentas de prueba.
- Probar con cuentas de prueba el registro de un deportista y confirmar la
  notificacion en el panel del administrador; no se ejecuto este flujo.
- Probar en navegador ambos flujos de pago simulado; no se hicieron peticiones
  de pago/oferta de prueba que creen o modifiquen registros.
- Probar las migraciones en el motor objetivo y revisar la integridad de las
  claves foraneas sobre una base de prueba.
- Confirmar el acceso HTTP a las imagenes subidas.
- Los hallazgos de esta seccion son de auditoria estatica; no equivalen a una
  prueba de penetracion ni a validacion en produccion.
