# Configuración

Los valores de Spring Boot están en archivos `.properties`. Selecciona `dev`, `test` o `prod` mediante `SPRING_PROFILES_ACTIVE`. Usa variables de entorno o archivos montados desde un gestor de secretos.

| Variables | Finalidad |
| --- | --- |
| DB_URL, DB_USERNAME, DB_PASSWORD | Conexión PostgreSQL |
| JWT_PRIVATE_KEY_LOCATION, JWT_PUBLIC_KEY_LOCATION, JWT_KEY_ID | Par RSA y kid activo |
| JWT_ALGORITHM, JWT_SECRET, JWT_ISSUER, JWT_AUDIENCE | Modalidad HS256 opcional e identidad de tokens |
| JWT_ACCESS_TTL, JWT_REFRESH_TTL | Vigencia inicial de tokens |
| BOOTSTRAP_ENABLED, BOOTSTRAP_ADMIN_USERNAME, BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_PASSWORD | Alta inicial de administrador |
| CORS_ALLOWED_ORIGINS | Orígenes permitidos |
| SERVER_PORT | Puerto del servidor fuera de Compose |

Las propiedades `app.security` admiten sobreescritura por las reglas de configuración de Spring Boot. Consulta `application.properties` para factor BCrypt, lista de contraseñas, sesiones y límites por operación. Un origen CORS es esquema, host y puerto opcional. El servidor obtiene la IP del socket y descarta encabezados de reenvío.
