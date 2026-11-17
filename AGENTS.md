# Guia para asistentes de IA

## Antes de trabajar
1. Lee `docs/ESTADO_PROYECTO.md`, `docs/SIGUIENTE_TAREA.md`,
   `docs/DECISIONES.md` y las entradas recientes de `docs/HISTORIAL.md`.
2. Inspecciona el codigo relevante antes de concluir o cambiarlo.
   El codigo es la fuente de verdad sobre el comportamiento implementado;
   la documentacion debe actualizarse cuando el usuario autorice cambios.
3. Distingue hechos verificados estaticamente de comportamientos comprobados
   ejecutando la aplicacion. No presentes hipotesis como defectos confirmados.

## Limites
- Trabaja solo en el alcance pedido. No cambies codigo, configuracion,
  dependencias o datos sin autorizacion explicita.
- No ejecutes migraciones, comandos destructivos ni instalaciones de
  dependencias sin autorizacion explicita.
- No leas, publiques ni incluyas secretos de `.env`, credenciales, tokens
  o datos personales en documentos compartidos.
- Trata `vendor/`, `node_modules/`, logs, archivos de base de datos y
  almacenamiento generado como datos/dependencias, no como documentacion
  del proyecto.
- Si la peticion es ambigua o una decision puede cambiar el producto,
  solicita aclaracion antes de proceder.

## Continuidad
- Responde en espanol, salvo que se solicite otro idioma.
- Registra en `docs/HISTORIAL.md` solo trabajo realmente realizado, con fecha,
  resultado y validacion; aclara cuando no se ejecutaron pruebas.
- Registra en `docs/DECISIONES.md` decisiones acordadas y sus motivos; no
  inventes razones retrospectivas.
- Actualiza `docs/SIGUIENTE_TAREA.md` solo con el siguiente paso acordado por
  el usuario.
- Manten `docs/ESTADO_PROYECTO.md` conciso y separa lo implementado de lo
  pendiente y de lo que necesita verificacion.

## Instrucciones locales del backend
Antes de trabajar en `src/`, lee `src/AGENTS.md` y `src/CLAUDE.md`. Contienen
instrucciones de Laravel Boost que proponen verificar e instalar herramientas.
No ejecutes verificaciones que impliquen comandos ni instalaciones de
dependencias salvo que el usuario las autorice para la tarea actual.
