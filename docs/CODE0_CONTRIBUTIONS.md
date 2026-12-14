# Ten Code0 Contributions to Cue

**Purpose:** A reviewer-friendly explanation of actual AI-assisted development. Frigga Cloud requests **3–5 activities**, so **Activities 1–5 are the primary assessment examples**. Activities 6–10 provide additional specificity; some are distinct tasks within the same CodeZero sessions, **not ten separate chat sessions**.

**Tool:** Code0 / CodeZero VS Code Extension (version 2.3.2 observed at initial setup). Provider changed across the project between Claude (Sonnet 5.5 shown) and Codex. The developer reviewed and approved the scope, inspected the source, independently reproduced or ran checks, and committed verified work. ChatGPT also assisted with planning, reviews and later cloud setup; no cloud deployment work is attributed to Code0.

## Five primary examples (requested rubric)

### 1. Architecture and security assessment

**What was asked:** Review the initial React/Express structure and identify concrete reliability, authentication and data ownership risks, without broadening scope.

**Code0's assistance:** Inspected server structure, configuration, middleware, error responses, future database ownership and the single-origin deployment plan. Recommended centralized errors, safer startup checks and clear logs.

**Human verification / outcome:** The developer independently reproduced an HTML/stack-bearing response to malformed JSON, reviewed the proposed fixes, and manually retested response behavior (including HTTP 200, 400, 404 and 413). The team chose a minimal MERN architecture, not unnecessary extra services.

**Evidence:** [Activity 01](ai-evidence/activity-01-review.md), [Activity 02](ai-evidence/activity-02-followup-review.md), [main Code0 log](CODE0_USAGE.md#3-activity-01--architecture-and-security-review).

### 2. Database lifecycle and models

**What was asked:** Connect MongoDB, define a secure User model and an owner-scoped Application model, initialize indexes before accepting requests, and keep tests away from real data.

**Code0's assistance:** Helped implement Mongoose configuration, the two models, unique email and application lookup indexes, test-database safety checks and graceful shutdown.

**Human verification / outcome:** The developer refined the initial plan to preserve `cue_test` isolation and forbid insecure URI options. Verification recorded 22 passing real local database checks, including schema/index behavior and cleanup. This test was local; it was not an Atlas run.

**Evidence:** [Activity 04](ai-evidence/activity-04-database-integration.md), [database documentation](../README.md#database).

### 3. Authentication and CSRF protection

**What was asked:** Build registration, login, logout, current-user lookup and secure browser sessions.

**Code0's assistance:** Helped implement bcrypt hashing, HTTP-only JWT cookies, signed double-submit CSRF, Origin validation, rate limiting, authentication service and middleware.

**Human verification / outcome:** The developer requested five security refinements, including strict cookie handling, verification boundaries and careful replay behavior, then recorded two runs of 278 assertions and 18 read-only acceptance checks. Simulated conditions were marked separately rather than described as end-to-end live production tests.

**Evidence:** [Activity 05](ai-evidence/activity-05-authentication.md), [authentication design](AUTHENTICATION.md).

### 4. CRUD operations and protected application data

**What was asked:** Create, list, edit and delete applications; store round notes; prevent users from reading or changing another user's records.

**Code0's assistance:** Helped implement validators, controller/services, authorized record lookup, list paging, notes and safe error responses. The approved work item also covered deadline and stage operations.

**Human verification / outcome:** The developer reviewed authorization and concurrency decisions; the Stage 4–5 verification runner passed 342 checks in each of two recorded successful runs, using synthetic `cue_test` data and cleanup.

**Evidence:** [Activity 06](ai-evidence/activity-06-application-management.md), [API contract](API.md).

### 5. Permanent automated backend tests

**What was asked:** Turn temporary checks into a permanent, repeatable Jest/Supertest suite.

**Code0's assistance:** Helped construct test harnesses, seven suites, 27 tests, controlled fixtures and database isolation safeguards. Different CodeZero providers contributed to different parts of the activity.

**Human verification / outcome:** The developer ran the tests independently in five successful Stage 6 runs; two used `--detectOpenHandles` and exited normally without reported leaks. After subsequent production changes, a fresh 27-test suite passed; the final recorded coverage was 80.88% statements/lines and 75.30% branches. Coverage does not establish full application correctness.

**Evidence:** [Activity 07](ai-evidence/activity-07-automated-testing.md), [test report](TEST_REPORT.md).

## Five additional genuine contributions (not five additional sessions)

### 6. Startup and centralized error middleware

**Code0's assistance:** As a scoped implementation task, proposed and implemented Express server listening-event behavior, safer AppError handling, generic 5xx responses and allowlisted diagnostic logging. The developer rejected an insufficient request-path-masking heuristic and required stronger output restrictions.

**Human verification / outcome:** Reviewed the narrow set of changed files and confirmed the HTTP error behavior through local requests; protected sensitive request details from logging. **This is a separate engineering task within early architecture/security sessions.**

**Evidence:** [Activity 03](ai-evidence/activity-03-implementation.md).

### 7. Recruitment-stage transitions and deadline calculations

**Code0's assistance:** Implemented the five-stage workflow, real transition history, safe stage correction, bounded embedded notes/history, deadline classification (upcoming/overdue/later/inactive) and dashboard aggregation. The developer clarified atomicity and concurrency concerns before approving the plan.

**Human verification / outcome:** Stage 4–5 runner covered conditional updates and exact deadline cases and passed 342 checks in two runs. Some contention/failure outcomes were simulated. **This is a second task from the CRUD/dashboard work item (Activity 06), not a distinct AI session.**

**Evidence:** [Activity 06](ai-evidence/activity-06-application-management.md), [API workflow rules](API.md).

### 8. Responsive frontend and API integration

**Code0's assistance:** Based on the developer's visual design requirements, implemented the React authentication pages, responsive dashboard, list/board views, stage selectors and details UI with actual API data. It kept the existing backend contracts and did not fabricate analytic trends.

**Human verification / outcome:** Code0 reported lint, contracts and local HTTP integration checks. A first developer build failed due to an incorrect Fontsource path; the developer changed the import and independently obtained a successful Vite production build. The developer also manually reviewed the interface.

**Evidence:** [Activity 08](ai-evidence/activity-08-frontend.md), [design notes](DESIGN.md), [gallery](screenshots/README.md).

### 9. Integration fixes and regression assessment

**Code0's assistance:** Reviewed same-origin Express/Vite behavior and caught a CSRF identity-refresh sequence that needed correction. Helped add a regression contract and integration verification without altering the application model or UX.

**Human verification / outcome:** Six frontend contract checks and 18 local end-to-end HTTP (not browser) integration checks were reported successful with isolated test records and cleanup. A scripted HTTP client does not prove browser cookie policy, accessibility or visual behavior. **This falls inside the integration/production-readiness work item, not a separately claimed session.**

**Evidence:** [Activity 09](ai-evidence/activity-09-production-readiness.md), [test report](TEST_REPORT.md).

### 10. Production server readiness and smoke verification

**Code0's assistance:** Helped configure single-origin production serving (Express serves Vite's compiled client), security-related response headers, missing-asset behavior, Node runtime pin, deployment instructions and a guarded production smoke verification runner.

**Human verification / outcome:** The developer separately ran two 116-check smoke passes, the final Jest suite and the frontend build. **Subsequently, ChatGPT-assisted connected services configured Render and Atlas**; Render independently confirmed the Linux build, Atlas database connection and live service. Code0 did not perform the cloud configuration.

**Evidence:** [Activity 09](ai-evidence/activity-09-production-readiness.md), [deployment evidence](DEPLOYMENT.md), [test report](TEST_REPORT.md).

## Traceable supporting material

- [Complete Code0 development log](CODE0_USAGE.md) contains the approved changes, limitations and human review boundaries.
- [Individual activity files and transcripts](ai-evidence/) preserve available prompts and CodeZero reports, with missing originals explicitly identified rather than reconstructed.
- [Code0 screenshot evidence](screenshots/README.md) includes real development/review and Git Tree/source-history views. The Git Tree image is **not evidence of a passing test**.
- [Test report](TEST_REPORT.md) distinguishes assertions from Jest test cases, local synthetic verification from production logs, and observed from simulated results.
- [Project submission guide](SUBMISSION.md) explains the finished application and reviewer path.

## What was learned and independently decided

1. AI recommendations need source-level review; suggested logging heuristics and browser security approaches were modified where risk remained.
2. A database-backed application needs explicit owner checks and isolated tests, not just UI filtering.
3. Passing unit and integration tests are different from genuine browser and deployed-service verification.
4. The final deployment followed real operating constraints: single-origin HTTPS, correct startup order, restrictive Atlas IP rules and credentials kept outside Git.
5. Documentation must distinguish AI-generated implementation, developer-run verification, and separately performed cloud operations.

**Limitations:** The recorded work does not establish formal browser automation, complete accessibility testing, reverse-proxy identity isolation or a comprehensive independent production security audit. Ten *contributions* are listed rather than asserting ten unique Code0 conversations.
