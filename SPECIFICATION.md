# Linux Learning App specification

Proposed first release for beginners studying the supplied CentOS course. A learner should be able to open a lesson, understand what a command does, practice it, get specific feedback, and resume after closing the browser.

## Independent Linux operations as the learning outcome

Train a beginner to own routine Linux server work within an assigned scope. Teach how to establish the current state, make a reversible change, verify the result from a client's perspective, and record evidence for the next operator. Include escalation when the cause, authority or impact exceeds that scope.

Progress from Linux Essentials (shell, files, permissions and documentation) to Server Administration (accounts, packages, services, logs, storage and recovery) and Network Administration (addressing, DNS, SSH, firewall policy and service reachability). Use instructor emphasis to sequence lessons. Identify missing operational prerequisites as additional authored lessons with their own sources.

Use [RHCSA EX200](https://www.redhat.com/en/services/training/ex200-red-hat-certified-system-administrator-rhcsa-exam) as a practical administration benchmark and [KAIT Linux Master Level 1](https://manager.ihd.or.kr/introducesubject1.do) to review coverage of system management and network services. Teach the supplied CentOS environment and identify version-dependent differences when adapting RHEL tasks.

Assess transfer on real VMs. Begin with a worked example, then offer a new task with observable acceptance criteria and optional hints. For the final exercise, give a service ticket for an unfamiliar two-VM setup. The learner documents the symptom, restores an internal service, verifies it from the client and after a planned reboot, and demonstrates rollback on the lab VM. Keep simulated completion separate from self-verified VM evidence.

## Curriculum and first release

Start with a guided path through Linux Essentials. The first playable lesson covers directories and files. Given a sample home directory, the learner uses pwd to identify their location, ls to discover directories, and cd to reach a named destination. Success depends on the final directory, so equivalent paths work. An unknown command gives a hint and leaves the practice state intact.

Use the remaining Essentials units to expand the path. Server Administration and Network Administration are later tracks. Author Korean lesson text as a proposed starting language, retaining English commands and terminal output. Each lesson records its source filename, unit, and CentOS version. The source folders include both CentOS 9 and 10 materials. Review each original document before publishing adapted content. Keep the original files outside the repository.

### How to select topics for each lesson

Cross-reference the instructor notes with the matching unit before writing a lesson. Use topics the instructor emphasized or practiced to set learning objectives. Respect explicit instructions to skip a topic. Read markers in context: a note about omitted command output is not an instruction to skip the command. For each lesson, keep a short authoring record of the unit section, corresponding note heading and reason for including or deferring a topic. If the notes are silent, leave the topic outside the required path unless it is a prerequisite, and record that judgment. Verify any claim that a tool is obsolete against documentation for the target distribution. Keep classroom credentials and contact details out of published lessons and the repository.

For each unit, independently check current distribution guidance and upstream documentation. Record the source link, target version, review date and scope decision alongside the instructor evidence. Choose one observable beginner task per exercise. Require the options needed for that task, introduce other options when a later task needs them, and teach learners how to look up the rest. If the notes and current guidance differ, document the difference and keep optional modern context separate from required coursework.

Pilot decision (2026-12-09): practice finding and entering a directory using pwd, ls and cd. Accept equivalent paths. Introduce ls -a when the task involves a hidden file and ls -l when inspecting permissions. Include a later exercise using man ls to discover an unfamiliar option. File operations, permissions and documentation lookup appear in the [Red Hat Enterprise Linux 10 administration objectives](https://www.redhat.com/en/services/training/ex200-red-hat-certified-system-administrator-rhcsa-exam). The proposed lesson order is an editorial choice.

## Technology and responsibilities

| Component      | Proposed technology                            | Responsibility                                                                                         |
| -------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| frontend/      | React, TypeScript, Vite                        | Course outline, lesson reader, keyboard-accessible practice prompt, feedback and progress              |
| backend/       | Java 21, Spring Boot, Spring Web MVC (Gradle Wrapper)                   | Serve lessons, validate requests, evaluate simulated commands and save progress                        |
| Course content | Version-controlled JSON under backend/content/ | Stable lesson IDs, objectives, explanations, example output, exercise fixtures and completion criteria |
| Learner data   | Spring Data JPA with Hibernate and MySQL                  | One local learner, current exercise state and lesson completion                               |
| Verification   | JUnit for the backend, Vitest for the frontend and Playwright for browser tests                          | Command behavior, API persistence and a browser test of the complete learning flow                     |

The first release runs locally for one learner. React and Spring Boot run directly on the PC. MySQL can run as a local service or through Docker Compose with a named data volume. REST controllers delegate exercise logic to Java services. Spring Data repositories store attempts and completions within a service-level transaction. The backend serves the built frontend and JSON API from the same origin. During development Vite proxies API calls to the separate backend process.

## Project structure and layer boundaries

Organize both projects by feature: lessons, practice and progress. Within each feature, separate the following responsibilities as the feature grows.

| Frontend location under frontend/src/ | Responsibility |
| --- | --- |
| app/ | Register routes and compose the application layout. |
| features/<feature>/ | React pages and components render lessons, practice output and progress. Keep input text and focus local to the practice UI. |
| features/<feature>/use*.ts | Feature hooks coordinate loading, submissions and error states. Refresh progress after a successful completion. |
| features/<feature>/api.ts | Typed functions implement the feature's HTTP requests and response contracts. A shared client in shared/api/ handles JSON and HTTP errors. |

| Backend package inside a feature | Responsibility |
| --- | --- |
| controller/ and dto/ | Spring MVC controllers validate request DTOs, map service results to HTTP responses. |
| service/ | Services coordinate use cases, define transaction boundaries. |
| domain | Plain Java classes implement exercise rules, virtual filesystem behavior and completion checks. |
| repository/ and entity/ | Spring Data repositories and JPA entities load and save learner state. The lessons feature reads version-controlled JSON from a content loader. |

For a practice submission, the terminal component passes the input to its hook. The hook calls the practice API. The controller delegates to the practice service, which loads the attempt, calls the domain evaluator and saves the result in one transaction. The UI renders the returned output. A controller test covers the HTTP contract, a plain Java test covers command behavior and a persistence test covers saved state.

## Extending the application

- **Add a screen.** Put its page, components, hooks and API functions in the owning feature. Register its route in frontend/src/app/. Put reusable UI in shared/ when multiple features use the same behavior. Keep the HTTP client shared and endpoint definitions with their feature.
- **Add or translate UI text.** Keep Korean UI messages in a locale catalog per feature, plus a common catalog for shared actions. Components look up stable keys such as practice.runCommand through one shared lookup function. Start with Korean as the default and fallback. Add another locale by supplying the same keys. Keep full sentences together and interpolate named values so translations can change word order.
- **Add a lesson.** Use a stable, language-independent lesson ID. Store localized titles, explanations and hints separately from exercise fixtures and grading criteria. Add content to the course outline and validate IDs, references and required fields during the build. Editing a title or translating a lesson preserves saved progress. Lessons using existing exercise mechanics require content changes only.
- **Add command behavior.** Implement the rule in practice/domain and cover it with a focused evaluator test. Return structured outcomes for learner feedback so the UI can translate messages while displaying simulated terminal output verbatim.
- **Evolve the backend.** Keep controllers, services, DTOs, entities and repositories within their feature. Use concrete service classes and introduce a service interface when there is a distinct implementation to support. Put cross-feature exception handling and Spring configuration in global/. Treat HTTP DTOs as the frontend contract and keep database entities internal.
- **Protect existing learners.** Test that lesson IDs remain valid and that existing attempts and completions survive persistence changes. Introduce versioned database migrations with the first persistent schema.

## Backend dependencies

Use the ShiftMate_Back Gradle build as the reference for Java 21, Spring Boot 4.0.2 (the backend uses 4.0.10), the dependency-management plugin 1.1.7 and Gradle Wrapper 9.3.0. These versions record the local reference baseline.

| Gradle configuration | Dependencies | Use in the first release |
| --- | --- | --- |
| implementation | org.springframework.boot:spring-boot-starter-webmvc, org.springframework.boot:spring-boot-starter-validation | Serve the lesson API and validate incoming exercise requests |
| implementation | org.springframework.boot:spring-boot-starter-data-jpa | Persist local attempts and completions |
| runtimeOnly | com.mysql:mysql-connector-j | Connect Spring Boot to MySQL |
| testImplementation | org.springframework.boot:spring-boot-starter-webmvc-test, org.springframework.boot:spring-boot-starter-data-jpa-test | Test controller responses and repository behavior |
| testRuntimeOnly | org.junit.platform:junit-platform-launcher | Run backend tests with Gradle and useJUnitPlatform() |

Run repository tests against a separate MySQL test database. Load database credentials from local environment settings ignored by Git.

## Request flow and persistence

1. The browser requests GET /api/courses for the outline and GET /api/lessons/{id} for lesson content. Answer checks stay on the backend.
2. POST /api/attempts starts or resumes a saved attempt for the single local learner.
3. POST /api/attempts/{id}/commands accepts one input line. The backend interprets supported commands against a virtual filesystem, and returns output, a hint when needed, and completion status. Learner input never runs in a host shell.
4. Save the resulting exercise state and any completion together in a database transaction. GET /api/progress restores progress for the local learner. Resetting a practice attempt restores its fixture and preserves previously earned lesson completion.

The first release assumes one person using a regular browser profile on localhost. No registration or login is required. Cross-device accounts, live Linux machines and instructor dashboards are deferred.

## Delivery and acceptance

Develop and test on dev. The first milestone is complete when a learner can finish the directory exercise, reload the browser, and see the saved completion. Tests should also verify that invalid input preserves state and that a fresh browser session resumes saved progress. Run unit, API and browser tests and build the production frontend before merging deployment-ready changes into main. Hosting selection and automatic deployment remain open.
