# Modelo de amenazas

| Escenario | Control y riesgo residual |
| --- | --- |
| Fuerza bruta y credential stuffing | BCrypt, límites persistidos por IP y cuenta, y bloqueo temporal. Un tercero todavía puede provocar bloqueos con solicitudes distribuidas. |
| Robo de refresh token | Entropía de 256 bits, hash de almacenamiento y uso único. Una reutilización revoca la sesión. Un access token robado sigue siendo Bearer hasta la caducidad o revocación. |
| Acceso a recursos ajenos | Permisos por operación y consultas de sesión restringidas al usuario. Los módulos nuevos deben aplicar sus propias reglas de titularidad. |
| Escalamiento de privilegios | Verificación de permisos delegables, protección de códigos de sistema y control transaccional del último administrador operativo. |
| Inyección SQL y asignación masiva | Parámetros enlazados, ordenamiento permitido y DTO cerrados. |
| CSRF y CORS | La API autentica mediante Bearer y usa refresh tokens en JSON. CSRF está desactivado en este modo. Si se introducen cookies de autenticación, debe habilitarse CSRF para los endpoints correspondientes. |
| Enumeración | Mensajes equivalentes para intentos de inicio de sesión rechazados. |
| Exposición de secretos | Configuración externa, claves efímeras para desarrollo y registros sin tokens ni contraseñas. Limita el acceso a la base, respaldos y registros de auditoría. |
