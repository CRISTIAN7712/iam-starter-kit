# Plantilla de seguridad y control de acceso

Proyecto de referencia para autenticación, administración de usuarios y autorización basada en roles. El portal web consume una API Spring Boot respaldada por PostgreSQL.

| Parte | Documentación | Dirección local |
| --- | --- | --- |
| Frontend HTML, CSS y JavaScript | [README del frontend](front_template/README.md) | [Portal](http://localhost:5500/) |
| Backend Spring Boot | [README del backend](security_template/README.md) · [Guía de los 50 endpoints](security_template/README.md#guía-de-endpoints) | [Swagger UI](http://localhost:8080/swagger-ui/index.html) |

## Arranque local en Windows

1. Desde esta carpeta, abre PowerShell y entra en `security_template`. Si todavía no tienes un `.env`, copia el ejemplo. Conserva tu configuración si el archivo ya existe.

   ```powershell
   Set-Location .\security_template
   if (-not (Test-Path .env)) { Copy-Item .env.example .env }
   ```

2. Configura la conexión de PostgreSQL y, para el primer arranque, habilita el bootstrap con tus propios valores `BOOTSTRAP_ADMIN_*`. La [guía del backend](security_template/README.md#inicio-en-windows) explica cómo arrancar con Docker Compose o con Gradle y cómo desactivar el bootstrap una vez creada la cuenta.
3. Comprueba que la API responde desde [Swagger UI](http://localhost:8080/swagger-ui/index.html). El perfil `dev` habilita Swagger.
4. Abre `front_template` con Live Server en el puerto 5500. Desde PowerShell también puedes cambiar a `..\front_template`, ejecutar `python -m http.server 5500` y abrir el [portal](http://localhost:5500/).
5. Inicia sesión con la cuenta administrativa. En **Usuarios → Nuevo usuario**, crea las cuentas seleccionadas y asigna los roles. Cada cuenta nueva cambia su contraseña temporal en el primer ingreso.

## Soporte rápido

- **CORS.** Incluye el origen exacto del portal en `CORS_ALLOWED_ORIGINS`. `http://localhost:5500` y `http://127.0.0.1:5500` son orígenes distintos. Reinicia la API tras editar la configuración.
- **PostgreSQL.** Si el backend se ejecuta directamente, revisa `DB_URL` y `POSTGRES_HOST_PORT` en `security_template/.env`. `DB_URL` tiene prioridad sobre el puerto usado para construir la URL de desarrollo.
- **Orden de listados.** Usa un valor como `sort=createdAt,desc` o deja el parámetro vacío. La guía del backend enumera los campos permitidos en cada listado.

Mantén las credenciales, los tokens y el archivo `security_template/.env` fuera del control de versiones.

---
## 👨‍💻 Autor

**Ing. Cristian Díaz**

<p align="center">
  <img width="300" src="https://i.imgur.com/a7YBcsp.png">
</p>