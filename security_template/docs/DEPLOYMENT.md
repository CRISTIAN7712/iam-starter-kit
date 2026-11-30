# Despliegue

La configuración Compose incluida ejecuta el perfil de desarrollo y publica puertos en loopback. Para producción usa la imagen con su perfil predeterminado `prod`, PostgreSQL en red privada y un proxy HTTPS que termine TLS. Restringe el puerto HTTP entre el proxy y la aplicación. Configura orígenes web con HTTPS y conserva la identidad de las claves en todas las réplicas.

## Claves RSA

```bash
mkdir -p keys
umask 077
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out keys/jwt-private.pem
openssl pkey -in keys/jwt-private.pem -pubout -out keys/jwt-public.pem
```

Monta los archivos de solo lectura desde tu gestor de secretos y concede lectura al usuario de servicio de la imagen. Configura `JWT_PRIVATE_KEY_LOCATION=file:/run/secrets/jwt-private.pem` y `JWT_PUBLIC_KEY_LOCATION=file:/run/secrets/jwt-public.pem`. Asigna un `JWT_KEY_ID` identificable. Provisiona credenciales de base de datos de manera externa. Activa el bootstrap solo para el alta inicial.

Actuator publica sondas de salud sin detalles en `/actuator/health/liveness` y `/actuator/health/readiness`. La imagen ejecuta Java como usuario no root. Revisa la retención de auditoría y haz copias de seguridad cifradas de PostgreSQL.
