# 리눅스 실습실

A local Korean Linux learning app. The first exercise starts in `/home/learner/dir1`. Find its sibling directory and reach it using the simulated terminal.

## Run locally on Windows

Use Java 21, Node.js 22.12+ and MySQL. From the repository root, copy `.env.example` to `.env` and set a local database password. If using the included Docker database, run `docker compose up -d --wait mysql`. The named volume holds your progress across restarts. An existing MySQL installation can use the database and grant setup in the [backend guide](backend/README.md).

1. In `backend`, run `.\gradlew.bat bootRun`.
2. In a second PowerShell window, open `frontend` and run `npm.cmd ci`, then `npm.cmd run dev`.
3. Open the local URL printed by Vite. It forwards API requests to Spring Boot. Reopening the lesson resumes the saved directory. Reset returns you to the starting directory and preserves earned completion.

## Build

Run `npm.cmd run build` in frontend, then `.\gradlew.bat test bootJar` in backend. When starting from backend with the production JAR, the app serves the built frontend from the adjacent frontend/dist folder.

## Lesson selection

The November 7 instructor notes list pwd, cd and ls. In recording seven, the instructor emphasizes relative and absolute paths at 13:13 and demonstrates sibling navigation at 25:43. The lesson uses a fixed starting directory so learners can predict what a relative path means. Listing permissions and advanced options are later topics. The behavior of directory listing and reporting the working directory was cross-checked on 2026-12-14 with the [GNU Coreutils manual](https://www.gnu.org/software/coreutils/manual/coreutils.html).
