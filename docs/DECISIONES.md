# Decisiones tecnicas

Registrar aqui decisiones acordadas, no suposiciones inferidas del codigo.

## Documentacion de continuidad — 2026-11-15

- Estado: acordada.
- Decision: mantener contexto compartido en `AGENTS.md` y en
  `docs/ESTADO_PROYECTO.md`, `docs/HISTORIAL.md`,
  `docs/DECISIONES.md` y `docs/SIGUIENTE_TAREA.md`.
- Motivo: permitir continuidad entre asistentes con y sin acceso al proyecto
  local.
- Alcance: documentar contexto, evidencia, decisiones y siguiente paso; no
  sustituir el codigo como fuente de verdad.

## Decisiones tecnicas del producto

No se encontro documentacion que explique los motivos de las tecnologias o
del diseno actual. React/Vite, Laravel/Sanctum y PostgreSQL en Docker son
hechos observados en archivos, no decisiones con motivos confirmados.

### Pago simulado — 2026-11-20

- Estado: acordada por el usuario.
- Decision: implementar el pago simulado tanto para donaciones como para
  ofertas, acumulando el monto de una oferta completada en la solicitud
  vinculada. Una publicacion puede vincularse a una solicitud para combinar
  ese acumulado con las donaciones de la publicacion en su barra.
- Detalle: usar un QR ficticio y una espera de tres segundos antes de confirmar
  cada operacion en la API.

### Reportes, perfiles y marketing — 2026-11-24

- Estado: acordado durante la implementacion.
- Donantes: usar las donaciones ya vinculadas a cuentas patrocinadoras; no
  crear perfiles de donante externos ni atribuir importes no registrados.
- Privacidad: los detalles personales y el correo de patrocinadores/donantes
  se muestran al administrador; cada patrocinador consulta su propio perfil.
- Reportes deportivos: agregar registros estructurados de futbol (partidos,
  goles y asistencias) y atletismo (prueba, marca, unidad y puesto), asociados
  a competencias y fechas. Los registros los declara el deportista.
- Marketing: mantener las campanas como herramienta interna administrativa.
  Los resultados se documentan manualmente; no se presentan visitas o alcance
  sin instrumentacion.
- Consecuencia: se requieren migraciones para registros deportivos y campanas.
  No se aplicaron durante esta tarea.

## Formato para futuras decisiones

- Fecha y estado (propuesta / acordada / reemplazada).
- Decision.
- Motivo acordado.
- Consecuencias y alternativas consideradas.
- Referencias a archivos o tareas relacionadas.
