# Componentes

| Componente | Archivo | Uso |
| --- | --- | --- |
| Estructura, navegación y diálogos | `index.html`, `app.js` | Menú adaptable, rutas, cuenta, tema, confirmación y panel lateral |
| Controles, encabezados y estados | `js/ui/components.js` | Acciones, etiquetas, carga, vacío y errores |
| Formularios | `js/ui/forms.js` | Campos, errores asociados y visibilidad de contraseña |
| Tabla paginada | `js/ui/table.js` | Columnas, acciones por fila, paginación y adaptación móvil |
| Filtros de listados | `js/ui/list-filters.js` | Búsqueda, opciones de orden, filtros avanzados e indicadores removibles |
| Pestañas | `js/ui/tabs.js` | Secciones de detalle con navegación por teclado |
| Búsqueda de comandos | `js/ui/palette.js` | Navegación y acciones filtradas por permisos |
| Asistente | `js/ui/wizard.js`, `app.js` | Identidad, credenciales, roles y revisión |
| Matriz de permisos | `js/ui/permission-matrix.js` | Búsqueda por permiso, grupos, selección parcial y cambios |
| Resumen | `js/features/dashboard.js` | Métricas y actividad procedentes de la API según el acceso |

Los colores, superficies, espaciado y tipografía se modifican desde los tokens de `css/foundation.css`. Los temas Claro y Oscuro también pueden seguir la preferencia del sistema. Los diálogos usan elementos nativos y las vistas mantienen estados de carga, vacío y error.
