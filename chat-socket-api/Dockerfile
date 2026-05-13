# syntax=docker/dockerfile:1.6

# ---------- Stage 1: build ----------
# Use a JDK image with Maven baked in so we don't need a separate Maven layer.
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /workspace

# Cache deps first by copying just the pom.
COPY pom.xml ./
RUN mvn -B -q -e -DskipTests dependency:go-offline

# Now copy sources and build the fat jar.
COPY src ./src
RUN mvn -B -q -e -DskipTests package

# ---------- Stage 2: runtime ----------
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

# Copy only the jar from the build stage.
COPY --from=build /workspace/target/*.jar app.jar

# Render injects $PORT at runtime; the app reads it from application.properties.
# We don't EXPOSE a fixed port — Render handles routing.
ENV JAVA_OPTS=""
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar /app/app.jar"]
