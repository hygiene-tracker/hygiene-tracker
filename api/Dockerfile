# Multi-stage build for the Hygiene Tracker API.
# Stage 1 compiles the jar with the full JDK; stage 2 runs it on a JRE only, so the final image
# has no compiler, Gradle or source code. Configuration and secrets come from environment
# variables at run time, never from the image.

# ---- Build -------------------------------------------------------------------------------
FROM eclipse-temurin:21-jdk AS build
WORKDIR /workspace

# Gradle wrapper and build files first, so dependencies are cached until they change.
COPY gradlew settings.gradle build.gradle ./
COPY gradle gradle
RUN set -eux; \
    for attempt in 1 2 3 4 5; do \
      if ./gradlew --no-daemon dependencies; then \
        exit 0; \
      fi; \
      sleep $((attempt * 10)); \
    done; \
    exit 1

# Tests are skipped here: CI runs them in its own job, and they need Docker (Testcontainers),
# which isn't available inside an image build.
COPY src src
RUN set -eux; \
    for attempt in 1 2 3 4 5; do \
      if ./gradlew --no-daemon bootJar -x test; then \
        break; \
      fi; \
      if [ "$attempt" -eq 5 ]; then \
        exit 1; \
      fi; \
      sleep $((attempt * 10)); \
    done; \
    find build/libs -name '*.jar' ! -name '*-plain.jar' -exec cp {} app.jar \;

# ---- Run ---------------------------------------------------------------------------------
FROM eclipse-temurin:21-jre
WORKDIR /app

# Run as an unprivileged user instead of root.
RUN useradd --system --uid 1001 --no-create-home app
COPY --from=build /workspace/app.jar app.jar
USER app

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
