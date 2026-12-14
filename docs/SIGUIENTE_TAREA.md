# Siguiente tarea

- Estado: campos de categorización de notificaciones agregados; falta probar
  visualmente la presentación en localhost.
- Tarea realizada: migración aplicada para `tipo` nullable y `prioridad`
  predeterminada a `baja`; los avisos de ofertas y donaciones ahora guardan
  tipos y la interfaz muestra tipo/prioridad.
- Resultado: PostgreSQL confirma las dos columnas y el default; migración
  registrada; controladores pasan `php -l`.
- Siguiente paso acordado: probar visualmente notificaciones de oferta y
  donación y acordar los tipos/prioridades de eventos adicionales como
  urgencias o quermes.
- Alcance: se aplicó solo la migración solicitada; no se insertaron datos de
  prueba ni se cambiaron registros existentes.
