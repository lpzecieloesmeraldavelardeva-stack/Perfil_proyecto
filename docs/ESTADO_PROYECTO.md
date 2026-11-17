# Estado del proyecto

Ultima revision documental: 15 de noviembre de 2026.
Base: lectura estatica; no se ejecutaron la aplicacion, pruebas ni migraciones.

## Proposito y arquitectura

Plataforma web para conectar deportistas bolivianos y patrocinadores.

- Frontend: React 19, TypeScript, Vite 8, React Router y React Bootstrap
  (`frontend/`).
- Backend: PHP 8.3, Laravel 13 y Laravel Sanctum (`src/`).
- Infraestructura declarada: Docker Compose, Nginx y PostgreSQL 16; Vite
  configura un proxy para `/api` y `/storage`.
- Esquema de dominio: usuarios con roles, deportistas, patrocinadores,
  disciplinas, perfiles deportivos, logros, solicitudes, ofertas y
  notificaciones.

## Funcionalidades observadas en el codigo

- Pagina publica con disciplinas, estadisticas e imagenes de deportistas
  destacados.
- Registro e inicio de sesion para deportista y patrocinador.
- Perfil de deportista, foto, logros y solicitudes de apoyo.
- Consulta y respuesta a ofertas por parte del deportista.
- Panel con secciones para los roles deportista, patrocinador y administrador.

## Pendiente o incompleto

- Las secciones de patrocinador (explorar, donaciones y publicaciones) y
  administrador (usuarios, disciplinas y reportes) son marcadores de posicion.
- No se encontraron rutas API para crear ofertas, gestionar disciplinas,
  administrar usuarios o generar reportes.
- No se encontro una interfaz para consultar notificaciones.
- El formulario de registro no solicita empresa; el backend usa el nombre
  de la persona como valor alternativo.
- La interfaz no expone la operacion existente para quitar la foto.

## Hallazgos estaticos confirmados; efecto en ejecucion no probado

1. `docker-compose.yml` configura PostgreSQL, mientras
   `src/.env.example` elige SQLite y no define `DB_HOST=db`. El `.env.example`
   de la raiz deja vacias las variables de PostgreSQL. Falta verificar el
   `.env` efectivo y el servicio real.
2. La migracion de dominio agrega una restriccion con
   `ALTER TABLE ... ADD CONSTRAINT`; SQLite no soporta esa forma. No se
   ejecuto la migracion.
3. El seeder incluye una contrasena administrativa fija. No se sabe si se
   ejecuta en produccion ni si la contrasena se cambia.
4. Sanctum no establece expiracion global y el frontend guarda el token en
   `localStorage`. No se evaluo el despliegue ni el modelo de amenazas.
5. `auth.php` apunta al modelo `User`/tabla `users`; los flujos propios usan
   `Usuario`/tabla `usuarios`. Puede afectar funciones que usen el guard
   tradicional; no se encontro evidencia de fallo en el flujo actual de
   tokens.
6. Las fotos usan `/storage/...`, pero no se encontro `public/storage` ni un
   paso documentado para crear el enlace publico. Debe comprobarse en runtime.

## Verificaciones pendientes

- Confirmar el `.env` efectivo, la conexion desde Laravel a PostgreSQL y el
  estado de disponibilidad de la base al iniciar los contenedores.
- Probar el proxy Vite -> Nginx/Laravel y los flujos de registro, login,
  token, logout y llamadas protegidas.
- Probar las migraciones en el motor objetivo y revisar la integridad de las
  claves foraneas sobre una base de prueba.
- Confirmar la publicacion y el acceso a fotos.
- Los hallazgos de esta seccion son de auditoria estatica; no equivalen a una
  prueba de penetracion ni a validacion en produccion.
