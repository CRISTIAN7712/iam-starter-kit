# API REST

Todas las rutas empiezan por `/api/v1`. Swagger genera la operación, el esquema y el requisito Bearer a partir de los controladores. Usa `Content-Type: application/json` para las solicitudes con cuerpo.

| Ruta base | Operaciones y permisos |
| --- | --- |
| /auth | Login y refresh son públicos. POST /auth/register requiere SUPER_ADMIN y USER_CREATE. Logout, cambio de contraseña, identidad y sesiones propias requieren Bearer. |
| /users | GET usa USER_READ, POST requiere SUPER_ADMIN y USER_CREATE, PUT usa USER_UPDATE y DELETE usa USER_DELETE. Cambio de estado y desbloqueo usan USER_CHANGE_STATUS. Restauración usa USER_DELETE. Asignaciones usan USER_ASSIGN_ROLE. |
| /users/{id}/sessions | GET usa SESSION_READ y DELETE usa SESSION_REVOKE. |
| /roles | GET usa ROLE_READ. La lista de usuarios de un rol requiere también USER_READ. POST usa ROLE_CREATE, PUT y PATCH usan ROLE_UPDATE, DELETE usa ROLE_DELETE. Los cambios de asignaciones requieren ROLE_ASSIGN_PERMISSION. |
| /permissions | GET usa PERMISSION_READ, POST usa PERMISSION_CREATE, PUT y PATCH usan PERMISSION_UPDATE y DELETE usa PERMISSION_DELETE. |
| /audit | Consulta usa AUDIT_READ. Exportación JSON usa AUDIT_EXPORT y devuelve hasta 1000 registros. |

Las respuestas de éxito incluyen `success` y `data`. Los listados paginados añaden `pagination`. Por ejemplo, `GET /users?page=0&size=20&sort=createdAt,desc&status=ACTIVE&role=ADMIN`. El máximo normal es 100 filas. Los filtros de auditoría admiten `userId`, `action`, `resourceType`, `result`, `from` inclusivo y `to` exclusivo.

Usa 201 para altas administrativas, 204 para cambios sin cuerpo de respuesta. Los errores usan `application/problem+json` con `status`, `code` y `traceId`. Las limitaciones de frecuencia usan 429 con `Retry-After`. La colección Postman contiene ejemplos de autenticación, administración y auditoría.

## Inventario de operaciones

| Método | Ruta |
| --- | --- |
| GET | `/api/v1/audit` |
| GET | `/api/v1/audit/{id}` |
| GET | `/api/v1/audit/export` |
| GET | `/api/v1/audit/user/{userId}` |
| POST | `/api/v1/auth/change-password` |
| POST | `/api/v1/auth/login` |
| POST | `/api/v1/auth/logout` |
| POST | `/api/v1/auth/logout-all` |
| GET | `/api/v1/auth/me` |
| GET | `/api/v1/auth/me/permissions` |
| GET | `/api/v1/auth/me/roles` |
| POST | `/api/v1/auth/refresh` |
| POST | `/api/v1/auth/register` |
| GET | `/api/v1/auth/sessions` |
| DELETE | `/api/v1/auth/sessions/{id}` |
| GET | `/api/v1/permissions` |
| POST | `/api/v1/permissions` |
| DELETE | `/api/v1/permissions/{id}` |
| GET | `/api/v1/permissions/{id}` |
| PUT | `/api/v1/permissions/{id}` |
| GET | `/api/v1/permissions/{id}/roles` |
| PATCH | `/api/v1/permissions/{id}/status` |
| GET | `/api/v1/permissions/modules` |
| GET | `/api/v1/roles` |
| POST | `/api/v1/roles` |
| DELETE | `/api/v1/roles/{id}` |
| GET | `/api/v1/roles/{id}` |
| PUT | `/api/v1/roles/{id}` |
| GET | `/api/v1/roles/{id}/permissions` |
| PUT | `/api/v1/roles/{id}/permissions` |
| DELETE | `/api/v1/roles/{id}/permissions/{permissionId}` |
| POST | `/api/v1/roles/{id}/permissions/{permissionId}` |
| PATCH | `/api/v1/roles/{id}/status` |
| GET | `/api/v1/roles/{id}/users` |
| GET | `/api/v1/users` |
| POST | `/api/v1/users` |
| DELETE | `/api/v1/users/{id}` |
| GET | `/api/v1/users/{id}` |
| PUT | `/api/v1/users/{id}` |
| POST | `/api/v1/users/{id}/force-password-change` |
| GET | `/api/v1/users/{id}/permissions` |
| POST | `/api/v1/users/{id}/restore` |
| GET | `/api/v1/users/{id}/roles` |
| PUT | `/api/v1/users/{id}/roles` |
| DELETE | `/api/v1/users/{id}/roles/{roleId}` |
| POST | `/api/v1/users/{id}/roles/{roleId}` |
| DELETE | `/api/v1/users/{id}/sessions` |
| GET | `/api/v1/users/{id}/sessions` |
| PATCH | `/api/v1/users/{id}/status` |
| POST | `/api/v1/users/{id}/unlock` |
