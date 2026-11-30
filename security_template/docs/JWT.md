# JWT y sesiones

RS256 es el algoritmo predeterminado. El decodificador valida firma, algoritmo, emisor, audiencia, expiración, not-before si está presente, tipo y kid. El JWT usa el identificador del usuario en `sub`, el de sesión en `sid` y la versión de seguridad en `ver`. Los access tokens duran 15 minutos y se envían como Bearer. La API recibe refresh tokens opacos como campos JSON en el endpoint de renovación.

```mermaid
sequenceDiagram
  Cliente->>API: POST refresh
  API->>PostgreSQL: Buscar hash y bloquear cuenta
  API->>PostgreSQL: Consumir token y guardar sucesor
  API-->>Cliente: Nuevo JWT y refresh token
  Cliente->>API: Presentar token consumido
  API->>PostgreSQL: Revocar sesión y registrar incidente
  API-->>Cliente: HTTP 401
```

```mermaid
stateDiagram-v2
  [*] --> Active: login
  Active --> Active: refresh
  Active --> Revoked: logout, cambio de estado o reutilización
  Active --> Expired: vida máxima
  Expired --> [*]: limpieza
  Revoked --> [*]: limpieza al vencer
```

La vida máxima de una sesión es 30 días. La renovación extiende la vigencia del refresh token hasta siete días a partir de su emisión, limitada por la expiración de la sesión. Serializa las renovaciones en el cliente. Ante una respuesta perdida, una repetición del token consumido cierra esa sesión.

El despliegue trabaja con un solo kid activo. Para rotar claves, crea un par nuevo, cambia `JWT_KEY_ID` y las ubicaciones de los PEM, y actualiza todas las instancias de forma coordinada. Los access tokens anteriores requieren renovación con un refresh token vigente. Para retirar también las sesiones anteriores tras un incidente, revócalas administrativamente. HS256 se configura con un secreto base64 de al menos 32 bytes aleatorios y se reserva para despliegues monolíticos que acepten compartir la clave de firma y validación.
