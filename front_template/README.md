# Portal de seguridad y control de acceso

[Volver al README general](../README.md) · [Guía del backend y sus endpoints](../security_template/README.md#guía-de-endpoints)

Frontend estático en HTML, CSS y JavaScript con módulos ES. Se ejecuta directamente en el navegador.

## Ejecutar en desarrollo

1. Inicia el [backend Spring Boot](../security_template/README.md#inicio-en-windows).
2. Ajusta `API_BASE` en [config.js](config.js) si la API escucha en otra dirección. Su valor de desarrollo es `http://localhost:8080`.
3. Abre esta carpeta con Live Server en el puerto 5500. También puedes ejecutar `python -m http.server 5500` desde la carpeta y abrir el [portal local](http://localhost:5500/).
4. Comprueba que `CORS_ALLOWED_ORIGINS` en el backend incluye la dirección exacta que muestra tu navegador. Los orígenes `http://localhost:5500` y `http://127.0.0.1:5500` se configuran por separado.

## Uso del portal

- **Ingreso.** Usa el nombre de usuario o el correo y la contraseña. Si la cuenta tiene contraseña temporal, cámbiala cuando el portal te lo pida e inicia sesión de nuevo.
- **Resumen.** Abre un listado desde su métrica o un evento desde la actividad reciente. Los módulos y acciones visibles dependen de la sesión y los permisos.
- **Usuarios.** El alta está en **Usuarios → Nuevo usuario** y requiere `SUPER_ADMIN` y `USER_CREATE`. El asistente puede asignar roles si la cuenta que realiza el alta tiene `USER_ASSIGN_ROLE`. Si falla esa asignación después del alta, usa el reintento del asistente.
- **Roles y permisos.** Abre un rol para consultar su matriz. Abre el perfil de un usuario para consultar sus roles y permisos efectivos.
- **Listados y navegación.** La búsqueda, el orden y los filtros se guardan en la URL. Usa **Filtros** para desplegar opciones adicionales o Ctrl+K o Cmd+K para buscar destinos y acciones.
- **Cuenta.** Desde el avatar puedes abrir tu perfil, revisar tus sesiones o cerrar sesión.

## Validación y estructura

```powershell
node tests/check.mjs
node tests/check.mjs --live
```

El segundo comando compara los 50 contratos del frontend con el OpenAPI de la API local activa. Node se usa para estas pruebas.

- [Arquitectura](docs/arquitectura.md)
- [Componentes](docs/componentes.md)
- [Trazabilidad de las 50 operaciones](docs/trazabilidad.md)
- [Validación y límites](docs/validacion.md)

---
## 👨‍💻 Autor

**Ing. Cristian Díaz**

<p align="center">
  <img width="300" src="https://i.imgur.com/a7YBcsp.png">
</p>