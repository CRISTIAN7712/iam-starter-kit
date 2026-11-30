# Plantilla de seguridad con Spring Boot

[Volver al README general](../README.md) · [README del frontend](../front_template/README.md) · [Guía de endpoints](#guía-de-endpoints)

API de autenticación, autorización RBAC, administración de cuentas, sesiones y auditoría. Usa Java 21, Spring Boot 4.2, Gradle, Spring Security, JPA, PostgreSQL 17, Flyway y Springdoc.

## Inicio en Windows

1. Abre PowerShell en `security_template`. Con Docker, inicia Docker Desktop con el motor Linux. Para ejecutar Gradle directamente, instala JDK 21.
2. Si falta el archivo `.env`, ejecuta `Copy-Item .env.example .env`. Usa asignaciones `CLAVE=valor` y configura `DB_USERNAME` y `DB_PASSWORD` con los datos de tu base.
3. En el primer arranque, configura `BOOTSTRAP_ENABLED=true` y valores propios para `BOOTSTRAP_ADMIN_USERNAME`, `BOOTSTRAP_ADMIN_EMAIL` y `BOOTSTRAP_ADMIN_PASSWORD`. La contraseña debe tener al menos 15 caracteres y ocupar hasta 72 bytes UTF-8.
4. Elige cómo ejecutar el backend.

   - **Aplicación y PostgreSQL en Docker.** Ejecuta `docker compose up -d --build` y consulta `docker compose ps`. PostgreSQL usa el puerto 5432 dentro de la red de Compose. `POSTGRES_HOST_PORT` controla el puerto publicado a Windows.
   - **Aplicación en Windows y PostgreSQL local.** Arranca tu instalación de PostgreSQL o ejecuta `docker compose up -d postgres`. Luego usa `.\gradlew.bat bootRun` desde `security_template`. El perfil `dev` carga el `.env` desde ese directorio. `DB_URL` fija la URL completa. Si no está definida, se usa el puerto de `POSTGRES_HOST_PORT` o 5432 si la variable falta.

5. Abre [Swagger UI](http://localhost:8080/swagger-ui/index.html) en el perfil `dev`. Cuando hayas confirmado el ingreso de la cuenta inicial, cambia `BOOTSTRAP_ENABLED=false`, retira la contraseña de bootstrap del `.env` y reinicia el backend. Para Compose usa `docker compose up -d app`.

Para ejecutar las pruebas usa `.\gradlew.bat test` en Windows o `./gradlew test` en Linux y macOS. Los informes de cobertura se generan con la tarea `jacocoTestReport`. Consulta la [guía de configuración](docs/CONFIGURATION.md) y la [guía de despliegue](docs/DEPLOYMENT.md) para claves, perfiles y valores de producción.

## Guía de endpoints

- [Autenticación y sesiones propias](#autenticación-y-sesiones-propias)
- [Usuarios](#usuarios)
- [Roles](#roles)
- [Permisos](#permisos)
- [Auditoría](#auditoría)
- [Operación y configuración](#operación-y-configuración)
- [Diagnóstico de errores](#diagnóstico-de-errores)

### Preparar los ejemplos

Las rutas de negocio empiezan por `/api/v1` y la URL base local es `http://localhost:8080`. En Swagger ejecuta `POST /api/v1/auth/login`, copia el valor de `data.accessToken` y pégalo en **Authorize**. Swagger enviará `Authorization: Bearer <token>`. La [colección Postman](docs/security-template.postman_collection.json) también contiene peticiones de ejemplo.

Para probar los ejemplos que siguen en PowerShell 7, pega primero este bloque. Ajusta la URL y toma los IDs de los listados correspondientes antes de ejecutar peticiones sobre recursos concretos. Las escrituras de ejemplo están pensadas para una base de desarrollo.

```powershell
$BaseApi = 'http://localhost:8080/api/v1'
$AccessToken = ''
$RefreshToken = ''
$userId = 42
$roleId = 7
$permissionId = 13
$sessionId = 25
$eventId = 105

function Invoke-Api {
    param(
        [string]$Method,
        [string]$Path,
        [hashtable]$Body
    )
    $request = @{ Uri = "$BaseApi$Path"; Method = $Method }
    if ($AccessToken -and $Path -notin @('/auth/login', '/auth/refresh')) {
        $request.Headers = @{ Authorization = "Bearer $AccessToken" }
    }
    if ($PSBoundParameters.ContainsKey('Body')) {
        $request.ContentType = 'application/json'
        $request.Body = $Body | ConvertTo-Json -Depth 10
    }
    Invoke-RestMethod @request
}
```

Las respuestas `200` y `201` envuelven el resultado en `data` e incluyen `success`. Los listados paginados añaden `pagination`, con `page`, `size`, `totalElements`, `totalPages`, `first` y `last`. Una respuesta `204` tiene cuerpo vacío.

**Paginación.** `page` empieza en 0. `size` es 20 por defecto y el límite de los listados es 100. En los endpoints que admiten orden, envía un valor simple con el formato `sort=campo,asc` o `sort=campo,desc`. En Swagger, escribe por ejemplo `createdAt,desc` como valor. Si la URL resultante contiene `sort=%5B%22id%22%5D`, estás enviando `["id"]` y la API lo rechaza. Puedes omitir el parámetro si el orden predeterminado te sirve.

**Autorización.** Las operaciones protegidas requieren Bearer. Cada petición evalúa la sesión y los permisos vigentes. Si el endpoint pide dos permisos, la cuenta necesita ambos. Los roles y permisos efectivos provienen de asignaciones activas. Conserva los tokens fuera de archivos versionados y usa HTTPS fuera de desarrollo.

#### Flujo de alta y asignación de acceso

1. Inicia sesión con SUPER_ADMIN y ejecuta POST /auth/register. Guarda data.id como $userId.
2. Consulta GET /roles y guarda el ID del rol que quieres añadir como $roleId. Si necesitas un rol nuevo, créalo con POST /roles y vincula sus permisos con POST /roles/{id}/permissions/{permissionId}.
3. Ejecuta POST /users/{id}/roles/{roleId} para añadir el rol y conservar USER. Comprueba el resultado con GET /users/{id}/roles y GET /users/{id}/permissions.
4. Cuando el usuario inicie sesión con la contraseña temporal, utiliza el token de esa cuenta para ejecutar POST /auth/change-password. Después, inicia sesión de nuevo con la nueva contraseña.

### Autenticación y sesiones propias

Si `mustChangePassword` es `true`, usa el access token temporal para `/auth/change-password`, `/auth/logout` o `/auth/logout-all`. Después de cambiar la contraseña, inicia sesión de nuevo.

**Cuerpo de alta.** `firstName` y `lastName` son obligatorios y tienen hasta 100 caracteres. `username` admite 3 a 100 letras ASCII, dígitos, puntos, guiones o guiones bajos. `email` debe ser válido y tiene hasta 254 caracteres. `phone` es opcional y tiene hasta 40 caracteres. `password` y `confirmation` deben ser idénticos. La contraseña tiene un mínimo de 15 caracteres y un máximo de 72 bytes UTF-8.

#### Iniciar sesión · `POST /api/v1/auth/login`

**Acceso.** Público. **Éxito.** `200`.

Acepta nombre de usuario o correo electrónico en `identifier` y la contraseña en `password`. `identifier` admite hasta 254 caracteres. Devuelve `accessToken`, `refreshToken`, `tokenType`, `expiresAt` y `mustChangePassword` dentro de `data`.

```powershell
$credentials = @{
    identifier = Read-Host 'Nombre de usuario o correo'
    password = Read-Host 'Contraseña' -MaskInput
}
$tokens = (Invoke-Api POST '/auth/login' $credentials).data
$AccessToken = $tokens.accessToken
$RefreshToken = $tokens.refreshToken
$tokens.mustChangePassword
```

#### Renovar sesión · `POST /api/v1/auth/refresh`

**Acceso.** Público. **Éxito.** `200`.

Envía el `refreshToken` vigente en JSON. El servicio lo rota y devuelve un par de tokens nuevo, con el mismo formato que login. Sustituye ambos valores después de cada renovación. Para una cuenta que debe cambiar su contraseña temporal, usa el access token del ingreso para realizar el cambio.

```powershell
$tokens = (Invoke-Api POST '/auth/refresh' @{ refreshToken = $RefreshToken }).data
$AccessToken = $tokens.accessToken
$RefreshToken = $tokens.refreshToken
```

#### Cerrar sesión · `POST /api/v1/auth/logout`

**Acceso.** Bearer. **Éxito.** `204`.

Revoca la sesión identificada por el access token usado en la petición. Descarta el par de tokens de esa sesión al recibir `204`.

```powershell
Invoke-Api POST '/auth/logout'
```

#### Cerrar todas mis sesiones · `POST /api/v1/auth/logout-all`

**Acceso.** Bearer. **Éxito.** `204`.

Revoca todas las sesiones de la cuenta autenticada, incluida la actual. Después del `204`, inicia sesión para obtener un nuevo par de tokens.

```powershell
Invoke-Api POST '/auth/logout-all'
```

#### Cambiar contraseña · `POST /api/v1/auth/change-password`

**Acceso.** Bearer. **Éxito.** `204`.

Envía `currentPassword`, `password` y `confirmation`. La nueva contraseña debe ser distinta a la actual y cumplir la política. Al completarse se revocan todas las sesiones de la cuenta. Vuelve a iniciar sesión.

```powershell
$current = Read-Host 'Contraseña actual o temporal' -MaskInput
$new = Read-Host 'Nueva contraseña' -MaskInput
Invoke-Api POST '/auth/change-password' @{ currentPassword = $current; password = $new; confirmation = $new }
```

#### Registrar usuario · `POST /api/v1/auth/register`

**Acceso.** Bearer + `SUPER_ADMIN` + `USER_CREATE`. **Éxito.** `201`.

Da de alta una cuenta seleccionada. El cuerpo de alta se describe al inicio de esta sección. Devuelve el usuario creado en `data`, incluido su `id`. Se asigna el rol base `USER` y se exige cambiar la contraseña temporal en el primer acceso.

```powershell
$temporary = Read-Host 'Contraseña temporal' -MaskInput
Invoke-Api POST '/auth/register' @{
    firstName = 'Lucía'
    lastName = 'Ejemplo'
    username = 'lucia.demo'
    email = 'lucia@example.test'
    phone = '3001234567'
    password = $temporary
    confirmation = $temporary
}
```

#### Consultar mi cuenta · `GET /api/v1/auth/me`

**Acceso.** Bearer. **Éxito.** `200`.

Devuelve `data.user`, `data.roles` y `data.permissions` de la cuenta autenticada. Consulta este endpoint para diagnosticar el acceso de una sesión.

```powershell
Invoke-Api GET '/auth/me'
```

#### Consultar mis roles · `GET /api/v1/auth/me/roles`

**Acceso.** Bearer. **Éxito.** `200`.

Devuelve en `data` los códigos de roles activos de la cuenta autenticada, por ejemplo `["USER"]`.

```powershell
Invoke-Api GET '/auth/me/roles'
```

#### Consultar mis permisos · `GET /api/v1/auth/me/permissions`

**Acceso.** Bearer. **Éxito.** `200`.

Devuelve en `data` los códigos de permisos efectivos de la cuenta autenticada, por ejemplo `["AUDIT_READ"]`.

```powershell
Invoke-Api GET '/auth/me/permissions'
```

#### Listar mis sesiones · `GET /api/v1/auth/sessions`

**Acceso.** Bearer. **Éxito.** `200`.

Devuelve una página de las sesiones activas de la cuenta. Cada sesión incluye `id`, `userId`, IP, agente del navegador y fechas de creación, última actividad y expiración. Admite `page` y `size`.

**Consulta.** `page`, `size`.

```powershell
Invoke-Api GET '/auth/sessions?page=0&size=20'
```

#### Revocar mi sesión · `DELETE /api/v1/auth/sessions/{id}`

**Acceso.** Bearer. **Éxito.** `204`.

Revoca una sesión propia. Usa el `id` de la sesión obtenido con `GET /auth/sessions`. Si revocas la sesión actual, tendrás que iniciar sesión de nuevo.

```powershell
Invoke-Api DELETE "/auth/sessions/$sessionId"
```

### Usuarios

Los IDs son enteros positivos. Usa el `id` devuelto al crear o listar cuentas. Para conservar el rol base y agregar uno, usa `POST /users/{id}/roles/{roleId}`. Para reemplazar todos los roles en una llamada usa `PUT /users/{id}/roles`.

Para delegar acceso, el permiso de escritura es solo una parte de la comprobación. El servicio revisa también el alcance del actor y protege los recursos administrativos.

#### Listar usuarios · `GET /api/v1/users`

**Acceso.** Bearer + `USER_READ`. **Éxito.** `200`.

Lista cuentas del sistema. `search` busca por nombre, usuario o correo. `status` filtra por `ACTIVE`, `INACTIVE`, `PENDING_VERIFICATION`, `LOCKED`, `SUSPENDED` o `DELETED`. `role` recibe el código del rol, por ejemplo `USER`. Devuelve una página de usuarios.

**Consulta.** `search`, `status`, `role`, `sort`, `page`, `size`. Puedes ordenar por `id`, `username`, `createdAt`.

```powershell
Invoke-Api GET '/users?page=0&size=20&search=lucia&status=ACTIVE&role=USER&sort=createdAt,desc'
```

#### Crear usuario · `POST /api/v1/users`

**Acceso.** Bearer + `SUPER_ADMIN` + `USER_CREATE`. **Éxito.** `201`.

Ruta alternativa de alta administrativa. Recibe el mismo cuerpo y produce el mismo resultado que `POST /auth/register`. Usa una sola de las dos rutas para crear cada cuenta.

```powershell
$temporary = Read-Host 'Contraseña temporal' -MaskInput
Invoke-Api POST '/users' @{
    firstName = 'Lucía'
    lastName = 'Ejemplo'
    username = 'lucia.demo'
    email = 'lucia@example.test'
    phone = '3001234567'
    password = $temporary
    confirmation = $temporary
}
```

#### Consultar usuario · `GET /api/v1/users/{id}`

**Acceso.** Bearer + `USER_READ`. **Éxito.** `200`.

Consulta el perfil de la cuenta por su ID. Devuelve datos de identidad, estado, fechas y si tiene un cambio de contraseña pendiente.

```powershell
Invoke-Api GET "/users/$userId"
```

#### Editar perfil · `PUT /api/v1/users/{id}`

**Acceso.** Bearer + `USER_UPDATE`. **Éxito.** `200`.

Actualiza el perfil completo. Envía `firstName`, `lastName`, `username` y `email`. `phone` es opcional. Se aplican los límites de los campos de identidad del alta. Si cambia el correo se revocan las sesiones de esa cuenta. Devuelve el perfil actualizado.

```powershell
Invoke-Api PUT "/users/$userId" @{ firstName = 'Lucía'; lastName = 'Ejemplo'; username = 'lucia.demo'; email = 'lucia@example.test'; phone = '3001234567' }
```

#### Eliminar usuario · `DELETE /api/v1/users/{id}`

**Acceso.** Bearer + `USER_DELETE`. **Éxito.** `204`.

Marca la cuenta como `DELETED` y revoca sus sesiones. Puedes restaurarla con `POST /users/{id}/restore`. La API protege la última cuenta administrativa activa.

```powershell
Invoke-Api DELETE "/users/$userId"
```

#### Cambiar estado · `PATCH /api/v1/users/{id}/status`

**Acceso.** Bearer + `USER_CHANGE_STATUS`. **Éxito.** `204`.

Realiza una transición administrativa a `ACTIVE`, `INACTIVE` o `SUSPENDED` y revoca las sesiones de la cuenta. Para una cuenta eliminada, ejecuta primero la restauración.

```powershell
Invoke-Api PATCH "/users/$userId/status" @{ status = 'SUSPENDED' }
```

#### Restaurar usuario · `POST /api/v1/users/{id}/restore`

**Acceso.** Bearer + `USER_DELETE`. **Éxito.** `204`.

Restaura una cuenta que está en `DELETED` y la deja en `INACTIVE`. Para permitir el ingreso, actívala luego mediante `PATCH /users/{id}/status` con `ACTIVE`.

```powershell
Invoke-Api POST "/users/$userId/restore"
```

#### Desbloquear usuario · `POST /api/v1/users/{id}/unlock`

**Acceso.** Bearer + `USER_CHANGE_STATUS`. **Éxito.** `204`.

Retira un bloqueo temporal de una cuenta que está en `LOCKED` y la deja en `ACTIVE`.

```powershell
Invoke-Api POST "/users/$userId/unlock"
```

#### Exigir cambio de contraseña · `POST /api/v1/users/{id}/force-password-change`

**Acceso.** Bearer + `USER_UPDATE`. **Éxito.** `204`.

Marca el cambio de contraseña como obligatorio y revoca las sesiones actuales. En el siguiente ingreso, la cuenta deberá cambiar su contraseña. Se conserva la contraseña existente hasta que la cuenta la cambie.

```powershell
Invoke-Api POST "/users/$userId/force-password-change"
```

#### Consultar roles del usuario · `GET /api/v1/users/{id}/roles`

**Acceso.** Bearer + `USER_READ`. **Éxito.** `200`.

Devuelve en `data` los códigos de roles activos asociados a la cuenta. Usa el catálogo de roles para obtener los IDs que requieren las asignaciones.

```powershell
Invoke-Api GET "/users/$userId/roles"
```

#### Reemplazar roles · `PUT /api/v1/users/{id}/roles`

**Acceso.** Bearer + `USER_ASSIGN_ROLE`. **Éxito.** `204`.

Reemplaza el conjunto completo de roles. `ids` contiene IDs de roles, hasta 100. Un arreglo vacío solicita retirar todos los roles que se pueden quitar. Incluye en el arreglo los roles existentes que quieras conservar.

```powershell
Invoke-Api PUT "/users/$userId/roles" @{ ids = @($roleId) }
```

#### Asignar rol · `POST /api/v1/users/{id}/roles/{roleId}`

**Acceso.** Bearer + `USER_ASSIGN_ROLE`. **Éxito.** `204`.

Agrega el rol indicado a la cuenta. Usa el `id` del usuario y el `roleId` del catálogo. El resto de sus roles se conserva.

```powershell
Invoke-Api POST "/users/$userId/roles/$roleId"
```

#### Retirar rol · `DELETE /api/v1/users/{id}/roles/{roleId}`

**Acceso.** Bearer + `USER_ASSIGN_ROLE`. **Éxito.** `204`.

Retira el rol indicado. La API revisa si el actor puede delegar ese rol y protege el acceso del último superadministrador.

```powershell
Invoke-Api DELETE "/users/$userId/roles/$roleId"
```

#### Consultar permisos del usuario · `GET /api/v1/users/{id}/permissions`

**Acceso.** Bearer + `USER_READ`. **Éxito.** `200`.

Devuelve los códigos de permisos efectivos. Surgen de los permisos activos vinculados a los roles activos del usuario.

```powershell
Invoke-Api GET "/users/$userId/permissions"
```

#### Consultar sesiones del usuario · `GET /api/v1/users/{id}/sessions`

**Acceso.** Bearer + `SESSION_READ`. **Éxito.** `200`.

Lista las sesiones activas de la cuenta indicada. Devuelve dispositivos, IP y fechas de actividad. Admite `page` y `size`.

**Consulta.** `page`, `size`.

```powershell
Invoke-Api GET "/users/$userId/sessions?page=0&size=20"
```

#### Revocar sesiones del usuario · `DELETE /api/v1/users/{id}/sessions`

**Acceso.** Bearer + `SESSION_REVOKE`. **Éxito.** `204`.

Revoca todas las sesiones de la cuenta indicada. El usuario debe volver a iniciar sesión.

```powershell
Invoke-Api DELETE "/users/$userId/sessions"
```

### Roles

Los códigos de roles tienen 2 a 80 caracteres. Empiezan con una letra mayúscula ASCII y admiten mayúsculas, dígitos y guiones bajos. El nombre tiene hasta 100 caracteres y la descripción hasta 500. Usa el `id` devuelto por el catálogo al asignar un rol a un usuario.

#### Listar roles · `GET /api/v1/roles`

**Acceso.** Bearer + `ROLE_READ`. **Éxito.** `200`.

Lista los roles. `search` busca por nombre o código. Devuelve una página con sus IDs, nombres, códigos, descripciones y estado.

**Consulta.** `search`, `sort`, `page`, `size`. Puedes ordenar por `id`, `name`, `code`, `createdAt`.

```powershell
Invoke-Api GET '/roles?page=0&size=20&search=soporte&sort=name,asc'
```

#### Crear rol · `POST /api/v1/roles`

**Acceso.** Bearer + `ROLE_CREATE`. **Éxito.** `201`.

Crea un rol personalizado con `name` y `code`. `description` es opcional. El resultado incluye su `id` para asignar permisos y usarlo en cuentas.

```powershell
Invoke-Api POST '/roles' @{ name = 'Equipo de soporte'; code = 'TEAM_SUPPORT'; description = 'Acceso para soporte' }
```

#### Consultar rol · `GET /api/v1/roles/{id}`

**Acceso.** Bearer + `ROLE_READ`. **Éxito.** `200`.

Consulta por ID el nombre, código, descripción, estado, protección y fechas de un rol.

```powershell
Invoke-Api GET "/roles/$roleId"
```

#### Editar rol · `PUT /api/v1/roles/{id}`

**Acceso.** Bearer + `ROLE_UPDATE`. **Éxito.** `200`.

Edita nombre y descripción de un rol personalizado. Envía el código actual porque es inmutable. Devuelve el rol actualizado.

```powershell
Invoke-Api PUT "/roles/$roleId" @{ name = 'Soporte de operaciones'; code = 'TEAM_SUPPORT'; description = 'Soporte y consultas del portal' }
```

#### Eliminar rol · `DELETE /api/v1/roles/{id}`

**Acceso.** Bearer + `ROLE_DELETE`. **Éxito.** `204`.

Elimina un rol personalizado. Retira primero sus asignaciones a usuarios, incluso si el rol está inactivo. Los roles de sistema están protegidos.

```powershell
Invoke-Api DELETE "/roles/$roleId"
```

#### Cambiar estado del rol · `PATCH /api/v1/roles/{id}/status`

**Acceso.** Bearer + `ROLE_UPDATE`. **Éxito.** `204`.

Activa o desactiva un rol personalizado usando el booleano `active`. Los permisos de un rol desactivado dejan de contribuir al acceso efectivo.

```powershell
Invoke-Api PATCH "/roles/$roleId/status" @{ active = $false }
```

#### Listar usuarios del rol · `GET /api/v1/roles/{id}/users`

**Acceso.** Bearer + `ROLE_READ` + `USER_READ`. **Éxito.** `200`.

Lista las cuentas asociadas al rol. Usa el ID del rol. La API exige ambos permisos indicados.

**Consulta.** `sort`, `page`, `size`. Puedes ordenar por `id`, `username`, `createdAt`.

```powershell
Invoke-Api GET "/roles/$roleId/users?page=0&size=20&sort=username,asc"
```

#### Consultar permisos del rol · `GET /api/v1/roles/{id}/permissions`

**Acceso.** Bearer + `ROLE_READ`. **Éxito.** `200`.

Lista los permisos vinculados al rol. Las filas contienen `id`, `code`, `module` y `active`, entre otros campos.

**Consulta.** `sort`, `page`, `size`. Puedes ordenar por `id`, `name`, `code`, `createdAt`.

```powershell
Invoke-Api GET "/roles/$roleId/permissions?page=0&size=20&sort=code,asc"
```

#### Reemplazar permisos · `PUT /api/v1/roles/{id}/permissions`

**Acceso.** Bearer + `ROLE_ASSIGN_PERMISSION`. **Éxito.** `204`.

Reemplaza el conjunto completo de permisos del rol. Envía hasta 100 IDs en `ids`. Con `ids` vacío solicitas retirar las asignaciones. Conserva en el arreglo los permisos que deban permanecer vinculados.

```powershell
Invoke-Api PUT "/roles/$roleId/permissions" @{ ids = @($permissionId) }
```

#### Asignar permiso · `POST /api/v1/roles/{id}/permissions/{permissionId}`

**Acceso.** Bearer + `ROLE_ASSIGN_PERMISSION`. **Éxito.** `204`.

Agrega un permiso del catálogo al rol y conserva sus asignaciones previas. Usa el ID del rol y el ID del permiso.

```powershell
Invoke-Api POST "/roles/$roleId/permissions/$permissionId"
```

#### Retirar permiso · `DELETE /api/v1/roles/{id}/permissions/{permissionId}`

**Acceso.** Bearer + `ROLE_ASSIGN_PERMISSION`. **Éxito.** `204`.

Retira el permiso indicado del rol. Si el usuario recibe el mismo permiso por otro rol activo, conserva ese acceso.

```powershell
Invoke-Api DELETE "/roles/$roleId/permissions/$permissionId"
```

### Permisos

Los códigos de permisos siguen el mismo formato que los de roles. El campo `module` empieza con una letra minúscula ASCII y admite hasta 80 letras minúsculas ASCII, dígitos, guiones o guiones bajos. El nombre tiene hasta 100 caracteres y la descripción hasta 500.

#### Listar permisos · `GET /api/v1/permissions`

**Acceso.** Bearer + `PERMISSION_READ`. **Éxito.** `200`.

Lista el catálogo. `search` busca por nombre, código o módulo y `module` filtra por el módulo exacto, por ejemplo `reporting`.

**Consulta.** `search`, `module`, `sort`, `page`, `size`. Puedes ordenar por `id`, `name`, `code`, `createdAt`.

```powershell
Invoke-Api GET '/permissions?page=0&size=20&module=reporting&sort=code,asc'
```

#### Crear permiso · `POST /api/v1/permissions`

**Acceso.** Bearer + `PERMISSION_CREATE`. **Éxito.** `201`.

Crea un permiso con `name`, `code` y `module`. `description` es opcional. Devuelve la entrada con su ID. `SUPER_ADMIN` recibe automáticamente la asignación. Para que el permiso proteja una operación de aplicación, vincula su código a la autorización de dicha operación en el backend.

```powershell
Invoke-Api POST '/permissions' @{ name = 'Leer informes'; code = 'REPORT_READ'; description = 'Consulta de informes'; module = 'reporting' }
```

#### Consultar permiso · `GET /api/v1/permissions/{id}`

**Acceso.** Bearer + `PERMISSION_READ`. **Éxito.** `200`.

Consulta un permiso por ID, con su código, nombre, módulo, descripción, estado y protección.

```powershell
Invoke-Api GET "/permissions/$permissionId"
```

#### Editar permiso · `PUT /api/v1/permissions/{id}`

**Acceso.** Bearer + `PERMISSION_UPDATE`. **Éxito.** `200`.

Edita nombre, módulo y descripción de un permiso personalizado. Incluye el código actual porque es inmutable. Devuelve el permiso actualizado.

```powershell
Invoke-Api PUT "/permissions/$permissionId" @{ name = 'Consultar informes'; code = 'REPORT_READ'; description = 'Informes de operaciones'; module = 'reporting' }
```

#### Eliminar permiso · `DELETE /api/v1/permissions/{id}`

**Acceso.** Bearer + `PERMISSION_DELETE`. **Éxito.** `204`.

Elimina un permiso personalizado. Retíralo primero de los roles con asignaciones, salvo el vínculo automático con `SUPER_ADMIN` que elimina el servicio. Los permisos de sistema están protegidos.

```powershell
Invoke-Api DELETE "/permissions/$permissionId"
```

#### Cambiar estado del permiso · `PATCH /api/v1/permissions/{id}/status`

**Acceso.** Bearer + `PERMISSION_UPDATE`. **Éxito.** `204`.

Activa o desactiva un permiso personalizado mediante el booleano `active`. Un permiso inactivo deja de conceder acceso a través de los roles vinculados.

```powershell
Invoke-Api PATCH "/permissions/$permissionId/status" @{ active = $false }
```

#### Listar módulos · `GET /api/v1/permissions/modules`

**Acceso.** Bearer + `PERMISSION_READ`. **Éxito.** `200`.

Lista de forma paginada los módulos del catálogo. Usa el nombre de un módulo como filtro en `GET /permissions`.

**Consulta.** `sort`, `page`, `size`. Puedes ordenar por `module`.

```powershell
Invoke-Api GET '/permissions/modules?page=0&size=20&sort=module,asc'
```

#### Consultar roles del permiso · `GET /api/v1/permissions/{id}/roles`

**Acceso.** Bearer + `PERMISSION_READ`. **Éxito.** `200`.

Lista los roles que tienen asignado el permiso indicado. Es útil para revisar dependencias antes de retirar un permiso.

**Consulta.** `sort`, `page`, `size`. Puedes ordenar por `id`, `name`, `code`, `createdAt`.

```powershell
Invoke-Api GET "/permissions/$permissionId/roles?page=0&size=20&sort=name,asc"
```

### Auditoría

Escribe `from` y `to` como fechas ISO 8601 con zona horaria. `from` se incluye y `to` se excluye. Cuando envíes ambos, `to` debe ser posterior a `from`. Usa `Z` para UTC. Si construyes manualmente una URL con un desplazamiento positivo, codifica el signo `+` como `%2B`.

#### Listar eventos · `GET /api/v1/audit`

**Acceso.** Bearer + `AUDIT_READ`. **Éxito.** `200`.

Lista eventos y admite `userId`, `action`, `resourceType`, `result`, `from` y `to`. `userId` representa la cuenta que ejecutó la acción. Los filtros de texto de auditoría comparan el valor exacto registrado por el servicio. Devuelve una página de eventos.

**Consulta.** `userId`, `action`, `resourceType`, `result`, `from`, `to`, `sort`, `page`, `size`. Puedes ordenar por `id`, `action`, `createdAt`.

```powershell
Invoke-Api GET '/audit?action=LOGIN&resourceType=USER&result=FAILURE&from=2026-11-01T00:00:00Z&to=2026-12-01T00:00:00Z&page=0&size=20&sort=createdAt,desc'
```

#### Consultar evento · `GET /api/v1/audit/{id}`

**Acceso.** Bearer + `AUDIT_READ`. **Éxito.** `200`.

Consulta por ID un evento. Devuelve actor, acción, recurso, resultado, detalles y fecha. Cuando existe, `metadata` se devuelve como texto JSON.

```powershell
Invoke-Api GET "/audit/$eventId"
```

#### Consultar eventos por usuario · `GET /api/v1/audit/user/{userId}`

**Acceso.** Bearer + `AUDIT_READ`. **Éxito.** `200`.

Lista eventos cuyo actor es la cuenta indicada. Admite paginación y orden. Para combinar usuario con fechas u otros filtros, usa `GET /audit`.

**Consulta.** `sort`, `page`, `size`. Puedes ordenar por `id`, `action`, `createdAt`.

```powershell
Invoke-Api GET "/audit/user/$userId?page=0&size=20&sort=createdAt,desc"
```

#### Exportar auditoría · `GET /api/v1/audit/export`

**Acceso.** Bearer + `AUDIT_EXPORT`. **Éxito.** `200`.

Exporta hasta 1000 eventos en `data.entries`. `data.truncated` indica si existen más coincidencias. Admite los seis filtros de `GET /audit`. Divide el rango de fechas si el resultado está truncado.

**Consulta.** `userId`, `action`, `resourceType`, `result`, `from`, `to`.

```powershell
$export = (Invoke-Api GET '/audit/export?action=LOGIN&resourceType=USER&result=FAILURE&from=2026-11-01T00:00:00Z&to=2026-12-01T00:00:00Z').data
$export.truncated
$export.entries | ConvertTo-Json -Depth 10 -AsArray | Set-Content -Encoding utf8 'auditoria.json'
```

### Operación y configuración

| Ruta fuera de `/api/v1` | Uso | Acceso |
| --- | --- | --- |
| `GET /actuator/health` | Estado general del servicio | Público |
| `GET /actuator/health/liveness` | Estado de vida del proceso | Público |
| `GET /actuator/health/readiness` | Disponibilidad para recibir tráfico | Público |
| `GET /actuator/info` | Información publicada por Actuator | Bearer con sesión habilitada para rutas protegidas |
| `GET /v3/api-docs` | Especificación OpenAPI JSON | Público con perfil `dev`, deshabilitado en producción |
| `GET /swagger-ui/index.html` | Interfaz para probar la API | Público con perfil `dev`, deshabilitado en producción |

```powershell
Invoke-RestMethod 'http://localhost:8080/actuator/health'
```

Para un frontend local, agrega su origen a `CORS_ALLOWED_ORIGINS`. Los orígenes `http://localhost:5500` y `http://127.0.0.1:5500` deben estar por separado. Reinicia el backend al aplicar cambios.

### Diagnóstico de errores

Las respuestas de error usan `application/problem+json`. Revisa `detail`, `status`, `code` y `traceId`. El identificador de seguimiento permite buscar la solicitud en los registros del backend.

| HTTP | Qué revisar |
| --- | --- |
| `400` | Campos requeridos, direcciones de orden, fechas, IDs, nombres de atributos JSON y coincidencia de `password` con `confirmation`. |
| `401` | Para ingreso, revisa el identificador y la contraseña. Para rutas protegidas, verifica que estés usando el access token de una sesión vigente. |
| `403` | Revisa los permisos efectivos, restricciones de delegación y si queda pendiente el cambio de contraseña temporal. |
| `404` | Verifica el método, la ruta completa, el ID y, en sesiones propias, que la sesión pertenezca a la cuenta. |
| `409` | Revisa duplicados, el estado actual del recurso, las asignaciones existentes y las protecciones de roles del sistema. |
| `429` | Espera el tiempo indicado en la cabecera `Retry-After` antes de reintentar. |

## Documentación adicional

- [Arquitectura](ARCHITECTURE.md), [base de datos](docs/DATABASE.md) y [modelo de amenazas](docs/SECURITY_THREAT_MODEL.md).
- [Autenticación](docs/AUTHENTICATION.md), [JWT](docs/JWT.md) y [autorización](docs/AUTHORIZATION.md).
- [Configuración](docs/CONFIGURATION.md), [despliegue y generación de claves](docs/DEPLOYMENT.md).
- [Pruebas](docs/TESTING.md), [extensión de módulos](docs/EXTENDING_MODULES.md) e [informe de implementación](docs/IMPLEMENTATION_REPORT.md).
