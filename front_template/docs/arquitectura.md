# Arquitectura

`index.html` define el ingreso, la estructura autenticada y los diálogos. `app.js` compone las vistas, evalúa el acceso y coordina los casos de uso. `config.js` contiene la URL base del backend.

- `api.js` centraliza HTTP, cancelación, renovación, estado de autenticación y errores de la API. `operations.js` declara métodos, parámetros, cuerpos y requisitos del contrato.
- `js/core/router.js` serializa la vista y los filtros en el hash. El servidor estático recibe siempre la ruta raíz. Los cambios de filtro cancelan consultas anteriores y las rutas protegidas se vuelven a evaluar al navegar.
- `js/core/presentation.js` contiene las etiquetas visibles. `js/ui` concentra componentes DOM reutilizables y `js/features/dashboard.js` carga el resumen a demanda.
- `styles.css` declara el orden de las capas. `css/foundation.css` define los tokens, `css/layout.css` distribuye la interfaz y `css/components.css` da estilo a los controles.

El backend aplica la autorización. El portal usa la identidad, los roles y los permisos de la sesión para presentar las acciones disponibles y responde a los rechazos del servidor. El access token vive en memoria y el refresh token en `sessionStorage` de la pestaña. La renovación concurrente comparte una sola solicitud. Las escrituras requieren una decisión explícita para reintentar. La contraseña temporal generada en el asistente se conserva en memoria durante el flujo.

El asistente registra primero y luego reemplaza los roles. Si el segundo paso falla, se conserva el identificador del usuario creado y se ofrece reintentar la asignación. El registro y la asignación están sujetos a las autorizaciones de cada llamada.
