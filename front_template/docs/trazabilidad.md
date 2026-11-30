# Matriz de trazabilidad

Inventario de las 50 operaciones. Se cotejaron métodos, rutas y requisitos de autorización con OpenAPI local. El recorrido en navegador usó datos de prueba.

| Funcionalidad | Método | Endpoint | Acceso | Componente anterior | Componente nuevo | Estado | Verificación |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Iniciar sesión | POST | `/api/v1/auth/login` | Credenciales o refresh token | Ingreso, cuenta o sesiones | Pantalla de ingreso | Contrato cotejado | OpenAPI y recorrido en navegador |
| Renovar sesión | POST | `/api/v1/auth/refresh` | Credenciales o refresh token | Ingreso, cuenta o sesiones | Renovación de sesión | Contrato cotejado | OpenAPI y recorrido en navegador |
| Cerrar sesión | POST | `/api/v1/auth/logout` | Sesión | Ingreso, cuenta o sesiones | Menú de cuenta | Contrato cotejado | OpenAPI |
| Cerrar todas mis sesiones | POST | `/api/v1/auth/logout-all` | Sesión | Ingreso, cuenta o sesiones | Mis sesiones | Contrato cotejado | OpenAPI |
| Cambiar contraseña | POST | `/api/v1/auth/change-password` | Sesión | Ingreso, cuenta o sesiones | Seguridad de mi cuenta | Contrato cotejado | OpenAPI |
| Registrar usuario | POST | `/api/v1/auth/register` | SUPER_ADMIN y USER_CREATE | Ingreso, cuenta o sesiones | Asistente de alta | Contrato cotejado | OpenAPI y recorrido en navegador |
| Consultar mi cuenta | GET | `/api/v1/auth/me` | Sesión | Ingreso, cuenta o sesiones | Perfil y control de acceso | Contrato cotejado | OpenAPI y recorrido en navegador |
| Consultar mis roles | GET | `/api/v1/auth/me/roles` | Sesión | Ingreso, cuenta o sesiones | Perfil (consulta agregada /me) | Contrato cotejado | OpenAPI |
| Consultar mis permisos | GET | `/api/v1/auth/me/permissions` | Sesión | Ingreso, cuenta o sesiones | Perfil (consulta agregada /me) | Contrato cotejado | OpenAPI |
| Listar mis sesiones | GET | `/api/v1/auth/sessions` | Sesión | Ingreso, cuenta o sesiones | Mis sesiones | Contrato cotejado | OpenAPI |
| Revocar mi sesión | DELETE | `/api/v1/auth/sessions/{id}` | Sesión | Ingreso, cuenta o sesiones | Mis sesiones | Contrato cotejado | OpenAPI |
| Listar usuarios | GET | `/api/v1/users` | USER_READ | Listado, drawer o detalles técnicos | Listado de usuarios y resumen | Contrato cotejado | OpenAPI y recorrido en navegador |
| Crear usuario | POST | `/api/v1/users` | SUPER_ADMIN y USER_CREATE | Listado, drawer o detalles técnicos | Contrato de alta (asistente usa /auth/register) | Contrato cotejado | OpenAPI |
| Consultar usuario | GET | `/api/v1/users/{id}` | USER_READ | Listado, drawer o detalles técnicos | Detalle y acciones de usuario | Contrato cotejado | OpenAPI |
| Editar perfil | PUT | `/api/v1/users/{id}` | USER_UPDATE | Listado, drawer o detalles técnicos | Detalle y acciones de usuario | Contrato cotejado | OpenAPI |
| Eliminar usuario | DELETE | `/api/v1/users/{id}` | USER_DELETE | Listado, drawer o detalles técnicos | Detalle y acciones de usuario | Contrato cotejado | OpenAPI |
| Cambiar estado | PATCH | `/api/v1/users/{id}/status` | USER_CHANGE_STATUS | Listado, drawer o detalles técnicos | Acciones de usuario | Contrato cotejado | OpenAPI |
| Restaurar usuario | POST | `/api/v1/users/{id}/restore` | USER_DELETE | Listado, drawer o detalles técnicos | Acciones de usuario | Contrato cotejado | OpenAPI |
| Desbloquear usuario | POST | `/api/v1/users/{id}/unlock` | USER_CHANGE_STATUS | Listado, drawer o detalles técnicos | Acciones de usuario | Contrato cotejado | OpenAPI |
| Exigir cambio de contraseña | POST | `/api/v1/users/{id}/force-password-change` | USER_UPDATE | Listado, drawer o detalles técnicos | Seguridad del usuario | Contrato cotejado | OpenAPI |
| Consultar roles del usuario | GET | `/api/v1/users/{id}/roles` | USER_READ | Listado, drawer o detalles técnicos | Panel de roles y asistente | Contrato cotejado | OpenAPI |
| Reemplazar roles | PUT | `/api/v1/users/{id}/roles` | USER_ASSIGN_ROLE | Listado, drawer o detalles técnicos | Panel de roles y asistente | Contrato cotejado | OpenAPI y recorrido en navegador |
| Asignar rol | POST | `/api/v1/users/{id}/roles/{roleId}` | USER_ASSIGN_ROLE | Listado, drawer o detalles técnicos | Panel de roles (acción individual) | Contrato cotejado | OpenAPI |
| Retirar rol | DELETE | `/api/v1/users/{id}/roles/{roleId}` | USER_ASSIGN_ROLE | Listado, drawer o detalles técnicos | Panel de roles (acción individual) | Contrato cotejado | OpenAPI |
| Consultar permisos del usuario | GET | `/api/v1/users/{id}/permissions` | USER_READ | Listado, drawer o detalles técnicos | Panel de permisos efectivos | Contrato cotejado | OpenAPI y recorrido en navegador |
| Consultar sesiones del usuario | GET | `/api/v1/users/{id}/sessions` | SESSION_READ | Listado, drawer o detalles técnicos | Seguridad del usuario | Contrato cotejado | OpenAPI |
| Revocar sesiones del usuario | DELETE | `/api/v1/users/{id}/sessions` | SESSION_REVOKE | Listado, drawer o detalles técnicos | Seguridad del usuario | Contrato cotejado | OpenAPI |
| Listar roles | GET | `/api/v1/roles` | ROLE_READ | Listado, drawer o detalles técnicos | Listado, detalle y acciones de roles | Contrato cotejado | OpenAPI y recorrido en navegador |
| Crear rol | POST | `/api/v1/roles` | ROLE_CREATE | Listado, drawer o detalles técnicos | Listado, detalle y acciones de roles | Contrato cotejado | OpenAPI |
| Consultar rol | GET | `/api/v1/roles/{id}` | ROLE_READ | Listado, drawer o detalles técnicos | Listado, detalle y acciones de roles | Contrato cotejado | OpenAPI |
| Editar rol | PUT | `/api/v1/roles/{id}` | ROLE_UPDATE | Listado, drawer o detalles técnicos | Listado, detalle y acciones de roles | Contrato cotejado | OpenAPI |
| Eliminar rol | DELETE | `/api/v1/roles/{id}` | ROLE_DELETE | Listado, drawer o detalles técnicos | Listado, detalle y acciones de roles | Contrato cotejado | OpenAPI |
| Cambiar estado del rol | PATCH | `/api/v1/roles/{id}/status` | ROLE_UPDATE | Listado, drawer o detalles técnicos | Listado, detalle y acciones de roles | Contrato cotejado | OpenAPI |
| Listar usuarios del rol | GET | `/api/v1/roles/{id}/users` | ROLE_READ y USER_READ | Listado, drawer o detalles técnicos | Usuarios del rol | Contrato cotejado | OpenAPI |
| Consultar permisos del rol | GET | `/api/v1/roles/{id}/permissions` | ROLE_READ | Listado, drawer o detalles técnicos | Matriz de permisos | Contrato cotejado | OpenAPI y recorrido en navegador |
| Reemplazar permisos | PUT | `/api/v1/roles/{id}/permissions` | ROLE_ASSIGN_PERMISSION | Listado, drawer o detalles técnicos | Matriz de permisos | Contrato cotejado | OpenAPI |
| Asignar permiso | POST | `/api/v1/roles/{id}/permissions/{permissionId}` | ROLE_ASSIGN_PERMISSION | Listado, drawer o detalles técnicos | Matriz de permisos | Contrato cotejado | OpenAPI |
| Retirar permiso | DELETE | `/api/v1/roles/{id}/permissions/{permissionId}` | ROLE_ASSIGN_PERMISSION | Listado, drawer o detalles técnicos | Matriz de permisos | Contrato cotejado | OpenAPI |
| Listar permisos | GET | `/api/v1/permissions` | PERMISSION_READ | Listado, drawer o detalles técnicos | Catálogo, detalle y acciones de permisos | Contrato cotejado | OpenAPI y recorrido en navegador |
| Crear permiso | POST | `/api/v1/permissions` | PERMISSION_CREATE | Listado, drawer o detalles técnicos | Catálogo, detalle y acciones de permisos | Contrato cotejado | OpenAPI |
| Consultar permiso | GET | `/api/v1/permissions/{id}` | PERMISSION_READ | Listado, drawer o detalles técnicos | Catálogo, detalle y acciones de permisos | Contrato cotejado | OpenAPI |
| Editar permiso | PUT | `/api/v1/permissions/{id}` | PERMISSION_UPDATE | Listado, drawer o detalles técnicos | Catálogo, detalle y acciones de permisos | Contrato cotejado | OpenAPI |
| Eliminar permiso | DELETE | `/api/v1/permissions/{id}` | PERMISSION_DELETE | Listado, drawer o detalles técnicos | Catálogo, detalle y acciones de permisos | Contrato cotejado | OpenAPI |
| Cambiar estado del permiso | PATCH | `/api/v1/permissions/{id}/status` | PERMISSION_UPDATE | Listado, drawer o detalles técnicos | Catálogo, detalle y acciones de permisos | Contrato cotejado | OpenAPI |
| Listar módulos | GET | `/api/v1/permissions/modules` | PERMISSION_READ | Listado, drawer o detalles técnicos | Catálogo, detalle y acciones de permisos | Contrato cotejado | OpenAPI |
| Consultar roles del permiso | GET | `/api/v1/permissions/{id}/roles` | PERMISSION_READ | Listado, drawer o detalles técnicos | Roles con este permiso | Contrato cotejado | OpenAPI |
| Listar eventos | GET | `/api/v1/audit` | AUDIT_READ | Listado, drawer o detalles técnicos | Resumen, listado y detalle de auditoría | Contrato cotejado | OpenAPI y recorrido en navegador |
| Consultar evento | GET | `/api/v1/audit/{id}` | AUDIT_READ | Listado, drawer o detalles técnicos | Resumen, listado y detalle de auditoría | Contrato cotejado | OpenAPI |
| Consultar eventos por usuario | GET | `/api/v1/audit/user/{userId}` | AUDIT_READ | Listado, drawer o detalles técnicos | Actividad del usuario | Contrato cotejado | OpenAPI |
| Exportar auditoría | GET | `/api/v1/audit/export` | AUDIT_EXPORT | Listado, drawer o detalles técnicos | Exportación de auditoría | Contrato cotejado | OpenAPI |
