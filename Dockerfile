FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src
COPY . .
RUN mvn -B -ntp -q -pl app -am package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /src/app/target/*-exec.jar app.jar
# Sin colector OTLP en la demo: evita warnings de exportación en CloudWatch. Se puede sobrescribir en la task definition.
ENV MANAGEMENT_TRACING_EXPORT_OTLP_ENABLED=false
USER ubuntu
EXPOSE 8080
ENTRYPOINT ["java","-XX:MaxRAMPercentage=75","-jar","app.jar"]
