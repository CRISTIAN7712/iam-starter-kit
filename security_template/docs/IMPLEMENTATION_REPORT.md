# Informe de implementación y validación

Este informe corresponde a la entrega inicial, anterior a la retirada de SMTP, Mailpit y los flujos por correo. Consulta el README y la referencia de API para la configuración vigente.

Proyecto actualizado en la carpeta original `C:\Users\crist\Documents\Plataformas educativas\plantilla seguridad\security_template`.

## Arquitectura y decisiones

Monolito modular con Java 21, Spring Boot 4.2.0, Spring Security, PostgreSQL 17 y Flyway. Se conservó el paquete raíz del proyecto inicial. JPA gestiona las cuentas y sus fechas de auditoría. JdbcClient se usa para proyecciones paginadas, consultas de autorización, contadores persistentes y operaciones de concurrencia. El Gradle Wrapper 9.9.2 fija el checksum de distribución y Gradle verifica los artefactos resueltos. La documentación interactiva usa Springdoc 3.2.1. [Requisitos de Spring Boot](https://docs.spring.io/spring-boot/system-requirements.html) · [Matriz de compatibilidad de Springdoc](https://github.com/springdoc/springdoc.github.io/blob/master/src/docs/asciidoc/faq.adoc)

Los usuarios y los roles se relacionan mediante `user_roles`. Los roles y permisos se relacionan mediante `role_permissions`. Cada usuario puede tener varias sesiones. Cada sesión conserva la cadena de rotación de refresh tokens. Los tokens de correo y recuperación pertenecen a una cuenta y tienen expiración y consumo únicos. Las tablas del dominio usan identidad BIGINT. Los tokens opacos se generan con 256 bits aleatorios y se almacenan mediante hashes.

En cada solicitud autenticada se comprueban cuenta, sesión, versión de seguridad y permisos vigentes. La rotación y las revocaciones se serializan por cuenta. Los controles administrativos protegen los privilegios del último superadministrador operativo, el catálogo del sistema y la delegación de permisos. Se incluye registro opcional, bootstrap idempotente, límites persistentes en PostgreSQL, auditoría y notificaciones SMTP.

## API y permisos iniciales

La API expone 54 operaciones bajo `/api/v1`. Los ejemplos y los parámetros están en `docs/API.md`, Swagger y la colección Postman.

| Módulo | Operaciones |
| --- | --- |
| Autenticación y sesiones propias | Registro, login, refresh, logout actual y global, solicitud y confirmación de recuperación, cambio de contraseña, verificación y reenvío de correo, identidad, roles, permisos y sesiones propias |
| Usuarios | Buscar, consultar, crear, editar, eliminar lógicamente, restaurar, cambiar estado, desbloquear, forzar cambio de contraseña y administrar roles y sesiones |
| Roles | Buscar, consultar, crear, editar, activar, desactivar, eliminar, consultar usuarios asociados y agregar, retirar o reemplazar permisos |
| Permisos | Buscar, consultar, crear, editar, activar, desactivar, eliminar, agrupar por módulo y consultar roles asociados |
| Auditoría | Listar y filtrar, consultar por ID o usuario y exportar hasta 1000 eventos |

| Rol de sistema | Permisos iniciales |
| --- | --- |
| SUPER_ADMIN | USER_CREATE, USER_READ, USER_UPDATE, USER_DELETE, USER_ASSIGN_ROLE, USER_CHANGE_STATUS, ROLE_CREATE, ROLE_READ, ROLE_UPDATE, ROLE_DELETE, ROLE_ASSIGN_PERMISSION, PERMISSION_CREATE, PERMISSION_READ, PERMISSION_UPDATE, PERMISSION_DELETE, SESSION_READ, SESSION_REVOKE, AUDIT_READ, AUDIT_EXPORT |
| ADMIN | USER_READ, ROLE_READ, PERMISSION_READ |
| USER | Operaciones autenticadas de la propia cuenta |
| AUDITOR | AUDIT_READ, AUDIT_EXPORT |

## Validación local

- `gradlew.bat clean build jacocoTestReport jacocoTestCoverageVerification` completó compilación, pruebas, Checkstyle, Spotless y verificación de cobertura.
- Pasaron 15 pruebas. Trece usaron MockMvc, Mockito y Testcontainers con PostgreSQL 17. Dos comprobaron claves y validación JWT. Se ejercitaron la reutilización y renovación concurrente, la revocación inmediata de permisos, el aislamiento de sesiones, el bloqueo y desbloqueo, la contraseña temporal, la recuperación con tokens válidos, usados y expirados, la unión de permisos de varios roles, la verificación de correo y la protección del último administrador.
- JaCoCo midió **91,41 %** de líneas en todo el proyecto (1192 de 1304) y **96,35 %** en los componentes críticos (793 de 823). El umbral configurado es 85 %.
- `gradlew.bat bootRun` arrancó la JVM local con el perfil `dev`. Flyway aplicó las ocho migraciones y la sonda de disponibilidad devolvió `UP`.
- `docker compose up -d --build --wait` completó la construcción y dejó saludables la aplicación, PostgreSQL y Mailpit. La comprobación HTTP obtuvo 200 en Swagger y Mailpit y 401 en la ruta administrativa anónima. Se verificaron las 54 operaciones OpenAPI, el esquema Bearer y el UID 999 del proceso de la aplicación.
- Trivy 0.76.2 reportó cero hallazgos de secretos en el código fuente. En la imagen final, detectó 140 paquetes de Ubuntu, 114 paquetes Java y 11 paquetes Go, con cero hallazgos de severidad alta o crítica. [Cobertura del escáner de Java](https://trivy.dev/docs/latest/guide/coverage/language/java/)

## Instalación

1. Desde la carpeta del proyecto, ejecuta `Copy-Item .env.example .env`.
2. Configura tu usuario, correo y contraseña de bootstrap y cambia `BOOTSTRAP_ENABLED=true`.
3. Ejecuta `docker compose up -d --build`.
4. Abre Swagger. PostgreSQL escucha en el puerto local 5433, porque el puerto 5432 ya estaba ocupado en el equipo. [Swagger UI](http://localhost:8080/swagger-ui/index.html)
5. Tras iniciar sesión, deshabilita el bootstrap, retira la contraseña de inicialización de `.env` y ejecuta `docker compose up -d app`.

Para ejecutar desde Java en Windows, usa `docker compose up -d postgres` y `.\gradlew.bat bootRun`. El despliegue de producción requiere configuración externa y un proxy HTTPS. Consulta `docs/DEPLOYMENT.md`.

## Límites y riesgos pendientes

- El workflow de GitHub Actions se incluyó en el proyecto. La carpeta inicial carecía de remoto Git y la validación de este informe se realizó localmente.
- La rotación de claves usa un único `kid` activo. Requiere actualizar las réplicas de forma coordinada y renovar los access tokens anteriores.
- Los enlaces usan el frontend configurado. Las páginas de verificación y recuperación corresponden a la aplicación que consuma la API. Las pruebas automatizadas simulan SMTP. La entrega poscommit admite reenvío, sin una cola de correo persistente.
- Los límites usan la IP del socket. En un despliegue con proxy, los clientes pueden compartir el límite del proxy. El bloqueo temporal conserva el riesgo residual de abuso para causar bloqueos.
- La plantilla incluye una lista de contraseñas comunes de ejemplo y admite una lista externa. La detección de contraseñas comprometidas depende de la lista que se configure.
- MFA, WebAuthn, OIDC y SSO son extensiones futuras. El perfil de producción y su infraestructura externa requieren validación en el entorno de despliegue.
