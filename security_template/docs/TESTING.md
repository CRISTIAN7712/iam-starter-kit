# Pruebas

Se usa JUnit con MockMvc y Testcontainers con PostgreSQL 17. Docker debe estar operativo. Ejecuta `./gradlew test jacocoTestReport` o `.\gradlew.bat test jacocoTestReport`. Los informes quedan en `build/reports/tests/test` y `build/reports/jacoco/test`. El objetivo de verificación es 85 % de líneas para los paquetes críticos declarados en Gradle.
