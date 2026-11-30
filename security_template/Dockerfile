FROM eclipse-temurin:21-jdk AS build
WORKDIR /workspace
COPY gradle gradle
COPY gradlew build.gradle settings.gradle gradle.properties ./
RUN chmod +x gradlew
COPY src/main src/main
RUN --mount=type=cache,target=/root/.gradle ./gradlew --no-daemon bootJar

FROM eclipse-temurin:21-jre
RUN groupadd --system spring && useradd --system --gid spring spring
WORKDIR /app
COPY --from=build /workspace/build/libs/security-template.jar /app/app.jar
ENV SPRING_PROFILES_ACTIVE=prod
USER spring
EXPOSE 8080
ENTRYPOINT ["java","-jar","/app/app.jar"]
