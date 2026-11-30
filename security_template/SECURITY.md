# Seguridad

Comunica hallazgos por el canal privado habilitado por el equipo que despliegue la plantilla. Incluye el alcance, versión, impacto observado y medidas de mitigación. Evita incluir datos personales, credenciales o tokens.

Usa el perfil `prod`, TLS y claves externas en despliegues reales. El perfil de desarrollo tiene un PostgreSQL local con credenciales de ejemplo y genera claves RSA efímeras si no se montan claves. La [guía de despliegue](docs/DEPLOYMENT.md) cubre la configuración de producción y el [modelo de amenazas](docs/SECURITY_THREAT_MODEL.md) registra riesgos residuales.
