# Validación

- `node tests/check.mjs --live` valida los 50 métodos y rutas contra el OpenAPI local y comprueba los requisitos de autorización declarados. Las pruebas locales cubren el enrutador, la renovación concurrente, la recuperación en lecturas y la ausencia de reintento automático en escrituras.
- En navegador con un servidor de prueba se recorrieron el ingreso administrativo, el resumen, la paleta, el asistente de alta y el reintento de asignación después de una respuesta 409. Se comprobaron los permisos efectivos con su rol de origen, la selección parcial en la matriz y la restauración de la URL filtrada y de la sesión tras recargar.
- El contrato del backend admite sesiones propias y sesiones por usuario. Los permisos efectivos proceden de roles. La acción de contraseña administrativa disponible exige un cambio al usuario. El backend expone operaciones independientes para crear un usuario y asignar sus roles.
- Queda pendiente una auditoría formal de accesibilidad y la ejecución integral de las operaciones de escritura con una base de datos de integración. La prueba del asistente empleó datos de prueba aislados.

Se verificó el listado sin desbordamiento horizontal a 320, 390, 768, 1024, 1280, 1440 y 1920 px, así como el menú móvil en los dos primeros tamaños. También se comprobó el tema oscuro, el botón Atrás del navegador y el avance con Enter en el asistente.

La revisión visual posterior se probó con perfiles administrativo y básico de un servidor aislado. Se comprobó la apertura de eventos, la combinación de búsqueda y filtros, su restauración al recargar, el menú de cuenta y la preferencia de barra lateral. Se probó el listado entre 320 y 1440 px, incluido el cambio de tabla a tarjetas.
