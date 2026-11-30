# Autenticación

El inicio de sesión acepta usuario o correo normalizado. El proveedor usa BCrypt, compara con un hash de referencia para cuentas inexistentes y devuelve un mensaje genérico ante rechazos. Los fallos se registran y pueden activar un bloqueo temporal.

```mermaid
sequenceDiagram
  Cliente->>API: POST login
  API->>PostgreSQL: Aplicar límites y bloquear fila del usuario
  API->>BCrypt: Validar contraseña
  API->>PostgreSQL: Registrar intento y crear sesión
  API-->>Cliente: JWT y refresh token
```

Una cuenta con contraseña temporal puede cambiarla o cerrar sesión. Al cambiarla se revocan todas las sesiones. SUPER_ADMIN crea cuentas seleccionadas mediante `POST /api/v1/auth/register` con una contraseña temporal. La aplicación asigna el rol USER y exige un cambio de contraseña en el primer acceso.

El correo electrónico se usa como identificador de cuenta. Las cuentas históricas en estado `PENDING_VERIFICATION` requieren activación administrativa explícita.
