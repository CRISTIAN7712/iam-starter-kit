# Autorización

La autorización efectiva es la unión de los permisos activos de los roles activos del usuario. El convertidor JWT consulta PostgreSQL al autenticar cada solicitud y expone los códigos mediante `GrantedAuthority`. Los controladores verifican permisos con `@PreAuthorize`; los servicios comprueban el alcance de las delegaciones y la titularidad de las sesiones.

```mermaid
flowchart LR
  A[Usuario] --> B[Roles activos]
  B --> C[Permisos activos]
  C --> D[Autoridades Spring Security]
  D --> E[Control de método y alcance]
```

| Rol inicial | Acceso |
| --- | --- |
| SUPER_ADMIN | Todos los permisos del catálogo, incluidas las altas posteriores. Solo este rol puede crear cuentas. |
| ADMIN | USER_READ, ROLE_READ, PERMISSION_READ |
| USER | Recursos propios autenticados |
| AUDITOR | AUDIT_READ, AUDIT_EXPORT |

Los roles y permisos de sistema están protegidos. Las asignaciones a usuarios y roles se auditan. La eliminación de un rol personalizado requiere retirar las asignaciones de usuarios y la eliminación de un permiso requiere retirar sus asignaciones de otros roles. El vínculo automático con SUPER_ADMIN se retira al eliminarlo. El catálogo conserva códigos inmutables porque los controladores los usan como contrato. Crear una fila de permiso requiere vincular su código a las operaciones correspondientes en el código fuente.
