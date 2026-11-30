# Arquitectura

La API se organiza como monolito modular por funcionalidad. Spring MVC recibe DTO validados. Los servicios concentran las transacciones. JPA gestiona el ciclo de vida de las cuentas y JdbcClient atiende consultas delimitadas, rotación de tokens y operaciones sobre asociaciones. Flyway controla el esquema y PostgreSQL garantiza integridad.

```mermaid
flowchart LR
  Client[Cliente] --> Web[Spring MVC y Spring Security]
  Web --> Auth[Autenticación y cuentas]
  Web --> Admin[Usuarios y catálogo RBAC]
  Web --> Audit[Consulta de auditoría]
  Auth --> Database[(PostgreSQL)]
  Admin --> Database
  Audit --> Database
```

Las renovaciones y revocaciones adquieren el bloqueo de la cuenta antes de modificar sesiones o tokens. Los cambios administrativos al catálogo y las asignaciones usan un bloqueo consultivo transaccional para serializar cambios en RBAC y proteger al último administrador. Los contadores de frecuencia son atómicos y persistentes en PostgreSQL.

La autorización se calcula por solicitud y las sesiones del dominio se almacenan en PostgreSQL. La capa HTTP usa la política stateless de Spring Security.
