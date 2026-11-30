# Extender la plantilla

1. Crea un paquete de dominio, por ejemplo `product`, con sus DTO, servicios y controladores.
2. Define códigos como `PRODUCT_READ` y `PRODUCT_UPDATE` y regístralos con una migración incremental.
3. Habilita acceso mediante `@PreAuthorize("hasAuthority('PRODUCT_READ')")` y verifica la titularidad en operaciones por identificador.
4. Crea un rol personalizado y asigna los permisos a través de la API.
5. Asigna el rol a un usuario y verifica acceso permitido, acceso denegado y retiro inmediato con el mismo JWT.

MFA, WebAuthn, OIDC, SSO, Redis y ABAC son extensiones futuras. Los puntos de integración son el proveedor de autenticación, la verificación de sesión, el cálculo de autoridades y la notificación de eventos.
