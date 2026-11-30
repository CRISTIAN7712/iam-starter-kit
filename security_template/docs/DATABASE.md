# Base de datos

PostgreSQL conserva claves primarias de dominio BIGINT con identidad, llaves foráneas, restricciones únicas, índices y timestamps UTC. Las tablas de enlace guardan actor y fecha. La columna de metadatos de auditoría usa JSONB. La tabla técnica de límites usa una clave compuesta de operación, sujeto y ventana.

```mermaid
erDiagram
  USERS ||--o{ USER_ROLES : receives
  ROLES ||--o{ USER_ROLES : assigned
  ROLES ||--o{ ROLE_PERMISSIONS : contains
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : linked
  USERS ||--o{ USER_SESSIONS : opens
  USER_SESSIONS ||--o{ REFRESH_TOKENS : owns
  REFRESH_TOKENS o|--o| REFRESH_TOKENS : rotates
  USERS o|--o{ AUDIT_LOGS : acts
  USERS o|--o{ LOGIN_ATTEMPTS : attempts
```

Las migraciones V1–V8 crean el esquema y las asignaciones iniciales. V9 asigna todos los permisos existentes al rol SUPER_ADMIN e instala un trigger que asigna automáticamente cada permiso nuevo en PostgreSQL. Hibernate valida el esquema al arrancar. Mantén las migraciones aplicadas inmutables y crea una nueva versión para cualquier cambio. La limpieza periódica conserva intentos durante 30 días por defecto y elimina tokens y sesiones vencidos.

Las tablas `email_verification_tokens` y `password_reset_tokens` se conservan por compatibilidad con las migraciones históricas. La aplicación solo elimina los registros vencidos.
