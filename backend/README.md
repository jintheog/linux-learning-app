# Linux learning backend

Java 21, Spring Boot, MySQL and Gradle. The local API listens on 127.0.0.1:8080 and stores progress for one learner across browser sessions.

## Run on Windows

Create a MySQL database named linux_learning and a dedicated user with migration and read/write privileges for that database. From the repository root, copy .env.example to .env and enter the local connection settings. In backend/ run `./gradlew.bat bootRun`. Flyway creates the tables on startup.

## First exercise

1. Read `GET /api/courses` and `GET /api/lessons/directory-navigation`.
2. Send `{"lessonId":"directory-navigation"}` to `POST /api/attempts`. The returned id identifies this learner's saved attempt.
3. Send `{"command":"pwd"}`, `{"command":"ls .."}`, then `{"command":"cd ../dir2"}` to `POST /api/attempts/directory-navigation/commands`. The response includes terminal output, feedback code, current directory and completion.
4. Read `GET /api/progress`. Restart practice with `POST /api/attempts/directory-navigation/reset`. Earned completion persists.

## Verify

Run `./gradlew.bat test bootJar`. The API test uses a fresh in-memory database by default. To exercise MySQL, set TEST_DB_URL, TEST_DB_USER and TEST_DB_PASSWORD to a dedicated **empty test database** before running the tests. The test writes lesson progress. Production uses MySQL.
