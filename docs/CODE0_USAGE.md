# CodeZero — AI-Assisted Development Log

## Project Overview

- Project: Cue
- Tagline: Know your next move.
- Application: Placement and Internship Application Tracker
- Developer: Divya Sree V
- Assessment: Software Developer Intern
- Technology Stack: MERN

## 1. AI Development Environment

- Primary assessment AI tool: CodeZero
- IDE: Visual Studio Code
- Extension version observed during setup: 2.3.2
- AI provider: Claude
- Model displayed: Sonnet 5.5
- Permission mode: Asks first
- Additional development assistance: ChatGPT

CodeZero is used for architecture analysis, security reviews, controlled implementation, debugging and verification.

ChatGPT is used for development planning, technical explanations, implementation guidance and independent evaluation of AI recommendations.

## 2. Responsible AI Workflow

The following workflow is followed throughout development:

1. Define the problem and implementation requirements.
2. Provide a focused prompt to CodeZero.
3. Review its recommendations and proposed changes.
4. Accept, modify or defer recommendations based on project requirements.
5. Authorize only necessary file modifications.
6. Inspect the resulting source code.
7. Independently verify functionality.
8. Document results and limitations.
9. Commit verified changes.

AI-generated suggestions are not automatically accepted.

## 3. Activity 01 — Architecture and Security Review

### Objective

Evaluate the initial React and Express foundation before implementing database integration and authentication.

### CodeZero Contribution

CodeZero performed a read-only review covering:

- Project structure.
- Express middleware.
- Error handling.
- Environment configuration.
- Git secret protection.
- Authentication architecture.
- Database ownership enforcement.
- Testing strategy.
- Deployment considerations.

### Reported Activity Metrics

- Duration: 4 minutes 21 seconds.
- Tool operations: 29.
- File modifications: None reported.

### Key Findings and Decisions

| Finding | Engineering Decision |
|---|---|
| Missing centralized error handling | Accepted and implemented |
| Silent environment configuration fallbacks | Accepted and corrected |
| Missing startup lifecycle management | Partially implemented; database sequencing deferred |
| Missing documentation | Addressed during Stage 1 |
| Missing cache protection | Accepted and implemented |
| Split-origin cookie and deployment risks | Same-origin API proxy strategy retained |
| Authentication security | Scheduled for Stage 3 |
| Database ownership enforcement | Scheduled for Stage 4 |
| Automated testing | Jest and Supertest retained |

### Independent Problem-Solving

The developer independently reproduced the missing centralized error-handling issue using malformed JSON.

The original response returned an HTML error page containing internal stack information.

Centralized error handling was subsequently implemented with ChatGPT guidance.

Manual regression testing confirmed structured JSON responses for HTTP 200, 400, 404 and 413.

### Architecture Decisions

- Retain the MERN architecture.
- Retain a minimal services layer where business logic requires it.
- CodeZero suggested deferring services until controllers grow, rather than removing the services layer entirely.
- Retain the five approved recruitment stages.
- Withdrawn was mentioned as an example of a terminal stage, not a required feature.
- Retain Jest and Supertest.
- Use a same-origin API proxy strategy.
- Avoid unnecessary architectural complexity.

Evidence: [Activity 01 — Initial Review](ai-evidence/activity-01-review.md)

## 4. Activity 02 — Follow-up Review

### Objective

Verify the corrective implementation and identify genuine blockers before MongoDB integration.

### Reported Activity Metrics

- Duration: 6 minutes 12 seconds.
- Tool operations: 25.
- File modifications: None reported.

### Findings

| ID | Finding | Current Status |
|---|---|---|
| N1 | Misleading startup success message | Corrected |
| N2 | Insufficient diagnostic logging | Corrected with controlled metadata |
| N3 | Missing AppError defaults | Corrected |
| N4 | Documentation inaccuracies | Addressed in this revision |
| N5 | Test environment isolation | Planned for Stages 2 and 6 |
| N6 | Environment template ignore rules | Deferred until required |
| N7 | Sensitive custom 5xx responses | Corrected |
| N8 | Production environment requirements | Documented |

### Developer Evaluation

The recommendation to log raw error stacks and request paths was modified because such information could expose sensitive data.

The approved approach uses controlled diagnostic metadata and generic public server-error responses.

Evidence: [Activity 02 — Follow-up Review](ai-evidence/activity-02-followup-review.md)

## 5. Activity 03 — Controlled Implementation

### Objective

Implement the approved reliability and security corrections.

### Authorized Files

- server/src/server.js
- server/src/utils/AppError.js
- server/src/middleware/errorHandler.js

### CodeZero Contribution

CodeZero directly implemented:

- Reliable server startup event handling.
- HTTP error status validation.
- AppError constructor defaults.
- Defensive error status validation.
- Generic public 5xx responses.
- Controlled diagnostic logging.
- Safe route identification.
- Allowlisted error classifications and diagnostic codes.

### Developer Refinements

The initial implementation proposal was modified to:

- Reject heuristic masking of arbitrary request paths.
- Use registered route patterns instead.
- Validate error statuses again inside the error handler.
- Prevent custom 5xx codes and messages from reaching clients.
- Use diagnostic allowlists rather than unrestricted error values.

### Reported Activity Metrics

- Implementation duration: 14 minutes 37 seconds.
- Tool operations: 15.
- Authorized files modified: 3.
- New dependencies: None reported.

### CodeZero Verification

| Verification Group | Passed | Failed |
|---|---:|---:|
| Server startup and application behaviour | 18 | 0 |
| Simulated startup errors | 5 | 0 |
| AppError and error middleware checks | 54 | 0 |
| Total | 77 | 0 |

These were reported ad-hoc verification checks, not persistent automated Jest tests.

Two shell execution attempts failed before tests ran. CodeZero subsequently used smaller scripts and PowerShell to complete verification.

Evidence: [Activity 03 — Implementation](ai-evidence/activity-03-implementation.md)

## 6. Independent Developer Verification

The developer inspected the three modified source files and executed JavaScript syntax checks.

### API Regression Results

| Verification | Result |
|---|---|
| Health endpoint — HTTP 200 | Passed |
| Unknown route — HTTP 404 | Passed |
| Malformed JSON — HTTP 400 | Passed |
| Oversized request — HTTP 413 | Passed |
| Unsupported encoding — HTTP 415 | Passed |
| Structured JSON responses | Passed |
| Cache-Control: no-store | Passed |
| Helmet security headers | Passed |
| No internal stack disclosure in tested responses | Passed |
| Invalid port configuration | Passed |
| Invalid client URL configuration | Developer-confirmed |
| Port conflict detection | Passed |
| Successful backend restart | Passed |
| Git secret exclusion | Passed |

### Environment Verification

Invalid port configuration was rejected with exit code 1.

Invalid client URL configuration was verified by the developer.

The updated startup implementation correctly reported an occupied port without printing a misleading success message.

After resolving the conflict, the backend started successfully and the five API regression requests passed.

## 7. Security Decisions

The project foundation includes:

- Centralized JSON error handling.
- Generic public 5xx error responses.
- Controlled server-side diagnostic logging.
- Explicit environment configuration validation.
- Restricted CORS configuration.
- Helmet security headers.
- API cache protection.
- Git exclusion of secret environment files.

Authentication, CSRF protection and rate limiting are recorded in Activity 05 (Section 13). Database ownership enforcement is planned for its implementation stage.

These planned controls are not represented as completed features.

## 8. Known Limitations

- A permanent backend test suite now exists (Activity 07, Section 15). It does not cover the frontend or several startup and error paths.
- The Jest and Supertest runs were executed by the developer and recorded by CodeZero. They are described in docs/TEST_REPORT.md.
- Some startup error checks were simulated.
- Real application-generated 5xx cache behaviour was not directly tested.
- Database integration is recorded in Activity 04 (Section 12) and authentication in Activity 05 (Section 13). Browser authentication integration was still pending when Activity 05 was recorded. The frontend of Stages 7 and 8 (Section 16) later added it, and the HTTP integration testing and the owner's manual browser review are recorded there and in Section 17. Formal browser acceptance testing and live deployment verification remain outstanding (see the verification status in Section 17).
- Developer-supplied 4xx messages and codes must never contain upstream sensitive information.
- Restricted diagnostic logging requires maintenance as the application grows.
- The current verification does not establish that the application is free from all security vulnerabilities.

## 9. Upcoming CodeZero Activities

| Activity | Planned Scope |
|---|---|
| Database integration (completed — see Section 12) | Schema validation, connection management and indexes |
| Authentication (completed — see Section 13) | Security implementation and verification |
| Application management | CRUD, ownership and business logic |
| Frontend | Reusable components and accessibility |
| Testing (backend suite completed — see Section 15) | Regression coverage and focused refactoring |

Future activities will be recorded only after they are actually performed.

## 10. Evidence Index

- [Activity 01 — Initial Architecture Review](ai-evidence/activity-01-review.md)
- [Activity 02 — Follow-up Review](ai-evidence/activity-02-followup-review.md)
- [Activity 03 — Controlled Implementation](ai-evidence/activity-03-implementation.md)
- [Activity 04 — Database Integration](ai-evidence/activity-04-database-integration.md)
- [Activity 05 — Authentication and Security](ai-evidence/activity-05-authentication.md) (with preserved prompts and reports in [ai-evidence/transcripts](ai-evidence/transcripts/))
- [Activity 06 — Application Management and Dashboard](ai-evidence/activity-06-application-management.md)
- [Activity 07 — Automated Backend Testing](ai-evidence/activity-07-automated-testing.md) and the [test report](TEST_REPORT.md)
- [Activity 08 — Frontend](ai-evidence/activity-08-frontend.md)
- [Activity 09 — Integration and Production Readiness](ai-evidence/activity-09-production-readiness.md) and the [deployment guide](DEPLOYMENT.md)

The evidence documents contain actual review material and structured summaries of AI-assisted activities.

## 11. Developer Accountability

AI tools assist the development process but do not replace engineering responsibility.

The developer remains responsible for understanding the implementation, reviewing changes, verifying functionality, protecting sensitive information and accurately documenting results.

This log will be updated throughout the project lifecycle.

## 12. Activity 04 — Database Integration

### Objective

Implement the MongoDB connection, the User and Application data models and a database-aware server lifecycle for Stage 2.

### CodeZero Contribution

CodeZero submitted an implementation plan, which was approved in the panel, and then completed all seven plan tasks:

- MongoDB URI validation in the environment configuration.
- Connection management and explicit model initialization.
- User and Application models with four database indexes.
- Server startup order and graceful shutdown.

### Engineering Decisions Accepted

- Validate the MongoDB URI without ever exposing it, relying on the driver parser for syntax.
- Reject repeated or conflicting security options and insecure TLS settings.
- Require TLS for production database connections.
- Isolate test databases: test mode never reads .env and requires a database name ending with _test.
- Exclude the password hash from queries and serialization.
- Build the indexes before the server accepts requests.
- Shut down gracefully with a bounded timeout.

### Corrections Requested During Plan Review

- Use cue as the development database name.
- Keep the _test restriction and require an explicit test URI.
- Initialize the models explicitly before HTTP startup and handle index failures safely.
- Note that atomic updates can bypass array validators.
- Reject conflicting security options and rely on driver parsing.
- Never read server/.env or connect to Atlas during verification.
- Keep generated CodeZero task metadata out of the commit.

The developer later decided to use a local MongoDB Community Server for development and to retain MongoDB Atlas for production.

### Reported Activity Metrics

- Implementation duration: 17 minutes 19 seconds.
- Live verification duration: 5 minutes 13 seconds.
- Plan tasks completed: 7 of 7.

### Verification Outcomes

| Verification | Result |
|---|---|
| Implementation checks, initial run | 184 passed, 4 failed |
| Implementation checks, final run | 187 passed, 0 failed |
| Live local database checks | 22 passed, 0 failed |

Two of the initial failures were genuine implementation defects, which were corrected: unwanted dotenv startup output and a shutdown timer that could allow a hung shutdown to exit successfully. The remaining failures were incorrect assertions in the temporary verification script, one of which was converted to an informational observation.

The live checks ran against MongoDB Community Server 8.0.40 using Mongoose 9.13.4, Zod 4.6.7 and Node.js 22.16.0. They confirmed the expected collections and indexes, rejection of a duplicate email by the unique index, persistence and cleanup of synthetic records, password hash exclusion, owner-scoped queries and planner use of the expected indexes.

The verification scripts were temporary, stored outside the repository, and are not a persistent automated test suite.

### Remaining Limitations

- MongoDB Atlas production connectivity and TLS handshake are unverified.
- Real signal delivery to a live backend is untested.
- The health endpoint does not check database readiness.
- Atomic array-size enforcement remains a future service-layer requirement.
- Backend network binding must be reviewed before production deployment.
- Local MongoDB is for loopback-only development.
- Zod request validation begins in Stage 3.
- The project is not represented as fully secure or production-ready.

Evidence: [Activity 04 — Database Integration](ai-evidence/activity-04-database-integration.md)

## 13. Activity 05 — Authentication and Security

### Objective and Scope

Implement the Stage 3 backend authentication module: registration, login, logout, current-user lookup and CSRF token issuance, with HTTP-only cookie sessions, CSRF protection and rate limiting. Application CRUD, the frontend, Atlas and Git commits were out of scope. The baseline was commit 87b8898.

### CodeZero Contribution

CodeZero inspected the existing source, submitted an implementation plan, and after approval in the panel completed all eight plan tasks:

- Four dependencies: bcrypt, jsonwebtoken, cookie-parser and express-rate-limit.
- Validation of two new secrets (JWT_SECRET and CSRF_SECRET).
- Token and cookie utilities, strict Zod validators and an authentication service.
- CSRF, authentication and rate-limiting middleware.
- Controller, routes, application wiring and docs/AUTHENTICATION.md.

### Developer-Directed Review

The developer reviewed the plan before approving it and required five refinements, which were incorporated into the plan:

1. Use express-rate-limit's IPv6-safe key generation for custom rate-limit keys.
2. Validate the secrets by decoded byte length, reject malformed encodings and reject identical underlying bytes across encodings, and document that format checks cannot prove randomness.
3. Let GET /api/auth/csrf recover from expired, malformed or tampered sessions so the browser is never stuck.
4. Document that the frontend retries only an explicit CSRF rejection, once, and never retries other 403 responses or uncertain mutations.
5. Keep invalid credentials and missing users distinct from database failures, which must become safe 500 responses.

### Engineering Decisions Accepted

- bcrypt work factor 12, passwords of 12 characters to 72 bytes, never trimmed or truncated.
- HS256 JWT in an HTTP-only, SameSite=Strict cookie limited to /api, with a fixed 24-hour lifetime.
- Signed double-submit CSRF tokens bound to the session id, plus an Origin check (Referer only as a fallback) on every unsafe method under /api.
- Rate limits: registration 10 per hour per address; login 10 failed per 15 minutes per address and email, and 50 per address.
- No trust proxy, and no server-side session store or token blacklist.

### Implementation Defects and Corrections

- The default import of express-rate-limit is deprecated and printed a warning. It was replaced with the named export.
- A wrong-type email reported "Email is required." The validator messages now distinguish a missing field from a wrong type.
- One failed assertion in the temporary script was an incorrect expectation (a 64-character string containing one "g" is valid base64url and is correctly accepted), not an implementation defect. The test was corrected.
- Documentation review found one overclaim in docs/AUTHENTICATION.md, which said response times do not reveal whether an account exists. It now states that timing differences are reduced but not proven removed.

### Verification Outcomes

| Verification | Result |
|---|---|
| Temporary implementation checks, first run | 276 passed, 1 failed (incorrect expectation) |
| Temporary implementation checks, final runs | 278 passed, 0 failed, run twice |
| Live acceptance checks on the running backend | 18 passed, 0 failed |

The implementation checks used real HTTP requests, real bcrypt and the isolated local cue_test database, with synthetic secrets and credentials. The development cue database was not written to. Synthetic test users were removed and an independent query confirmed that none remained.

Two checks were simulated: the duplicate-key branch of a registration race, and the production cookie attributes, which were checked over plain HTTP. Reported median login times were 251 ms for a wrong password and 249 ms for an unknown email. These timings do not prove complete resistance to timing side channels.

The verification scripts were temporary, stored outside the repository, and are not a permanent automated test suite. The permanent Jest and Supertest suite remains planned for Stage 6.

### Developer-Confirmed Setup and Live Acceptance

The developer reported generating the secrets locally with the documented PowerShell command, restarting the backend and confirming a successful start. CodeZero did not read server/.env. A later read-only check of the running backend passed all 18 checks: the health endpoint, an unauthenticated /api/auth/me returning 401, CSRF issuance with the expected cookie attributes, an unknown route returning 404, no-store cache headers, and no tokens, hashes, secrets or stack traces in any response.

### Remaining Limitations

- Stateless JWT logout does not revoke a stolen token.
- Rate limiting is in-memory and single-process.
- Registration reveals whether an email address is registered.
- Real HTTPS, reverse-proxy behaviour and real IPv6 sockets are untested.
- Atlas production authentication is untested.
- Browser authentication integration is pending.
- Format checks cannot prove that a secret is random.
- The project is not represented as fully secure or production-ready.

Status update, 14 December 2026: the list above is the record as of Stage 3 and is left as written. The browser authentication limitation was addressed afterwards by the Stages 7 and 8 frontend (Section 16, commit b54e317). What that did and did not establish is in the verification status in Section 17.

Evidence: [Activity 05 — Authentication and Security](ai-evidence/activity-05-authentication.md)

## 14. Activity 06 — Application management and dashboard

Claude Code prepared the Stages 4 and 5 plan in CodeZero. The developer clarified retry guarantees, inactive deadlines and memory costs, approved the revised plan and created the verification directory. Code-Zero powered by Codex implemented the eight API routes and ran the local HTTP and MongoDB checks.

Two completed runs passed 342 checks each. The verification helper now omits absent request bodies and the application service uses the current Mongoose return option. Cleanup was checked separately. Exact time boundaries and deterministic conflict tests have specific limitations described in the report.

See [Activity 06 evidence and transcripts](ai-evidence/activity-06-application-management.md) and the [API reference](API.md).

## 15. Activity 07 — Automated backend testing

### Objective and attribution

Give the backend a permanent, repeatable Jest and Supertest suite that runs against the isolated `cue_test` database, without changing production code.

The developer specified and approved Stage 6. The plan and tasks 1 to 4 (Jest and Supertest configuration, the database guard and fixtures, and the authentication, HTTP-safeguard, application, workflow and deadline suites) were carried out in an earlier session in which Code-Zero ran on the Codex provider. The continuity record available to this log does not identify who wrote the plan. That session stopped at a CodeZero usage limit reported in the transcript. Code-Zero powered by Claude (Sonnet 5.5 displayed) then continued from the coverage review and completed the independent database cleanup check, the documentation, the evidence and the staging checks. The developer executed every test run.

### What was built

- `server/jest.config.js` and the helpers `environment.js`, `database.js` and `fixtures.js`.
- Seven suites with 27 tests: isolation, authentication, HTTP safeguards, rate limits, applications, workflow and deadlines.
- The `test` and `test:coverage` scripts and two development dependencies, `jest` and `supertest`. All 109 existing lockfile entries are unchanged and the 325 added packages are development-only.
- No production source file was changed.

### Engineering decisions

- A guard refuses to write unless the mode is `test` and the live connection is exactly `cue_test` on `127.0.0.1:27017`. Fresh synthetic secrets are generated per run and `.env` is never read.
- Cleanup deletes by the owner ids of each run's users and is verified through a second connection. Read-only `cue` counts are compared before and after.
- Concurrency tests assert invariants and do not assume every writer succeeds. Retry exhaustion is simulated and labelled as simulated.
- No coverage threshold was set, and no test was added only to raise a percentage.

### Verification outcomes

| Verification | Result |
|---|---|
| Full suite, run by the developer | 7/7 suites and 27/27 tests, five successful runs |
| Two of those runs with `--detectOpenHandles` | Normal exit, no open handles reported |
| Statements, branches, functions and lines | 81.98 %, 75.69 %, 94.11 % and 81.98 % |
| Independent read-only check by CodeZero | `cue_test` and `cue` hold 0 users and 0 applications, with no synthetic leftovers or orphans |

CodeZero read the coverage summary independently and confirmed the figures. The V8 line and statement totals equal each file's physical line count, so the percentages include blank and comment lines and are indicative only.

### Limitations

- Not asserted by the permanent suite: `GET /api/health`, the unknown-route 404, process startup and shutdown, the database wrapper and the environment-failure paths (these were checked earlier only by temporary scripts and manually).
- Backend only. Atlas, TLS, a reverse proxy, real HTTPS and browsers are untested, and simulated failures cannot prove database atomicity.
- The suite is serial and shares `cue_test`. An external write to `cue` during a run can fail the count comparison.
- The original Stage 6 request and the earlier session's own reports were not available to this continuation, and they are not reconstructed.

Evidence: [Activity 07 — Automated Backend Testing](ai-evidence/activity-07-automated-testing.md) and the [test report](TEST_REPORT.md).

## 16. Activity 08 — Cue frontend, Stages 7 and 8

The developer approved the Quiet Premium specification, created the directories and installed dependencies manually. Code-Zero powered by Codex checked the packages and implemented the Vite proxy, React routes, in-memory CSRF handling, authentication screens, dashboard, list, board, editing, stage history and notes. The written design lock governed the local SVG, typography and color choices. No reference image was available for direct comparison.

The Windows helper failed before the agent’s build started. The owner’s first manual build failed because `@fontsource-variable/inter/latin.css` did not resolve. The owner changed `client/src/index.css` to import `@fontsource-variable/inter`. Vite 8.4.2 then built 4,650 modules in 1.22 s and emitted Inter and Instrument Serif assets. JavaScript was 379.07 KB (120.84 KB gzip) and CSS was 22.67 KB (6.13 KB gzip).

The owner manually reviewed the application in a browser, reported that it worked correctly and was satisfied with the visual design. No automated browser testing was performed.

Code-Zero verified the corrected import, reran ESLint and passed all five Node contract tests. The earlier 18 HTTP integration checks included synthetic cleanup. See [Activity 08](ai-evidence/activity-08-frontend.md) and [design decisions](DESIGN.md).

Stage 6 attribution clarification from the restored conversation history: Code-Zero using Codex submitted the approved testing plan. The developer ran the five full suites. Code-Zero using Claude completed the later review and staging record. See the dated addendum to Activity 07.

## 17. Activity 09 — Integration and production readiness

### Objective and attribution

Prepare Cue for single-origin hosting on Render without changing the approved interface, the existing behaviour or the production database safeguards. The developer approved one eight-task work item. Code-Zero powered by Codex implemented it. The developer then ran the checks that the Windows execution helper had blocked, and Code-Zero powered by Claude (Sonnet 5.5 displayed) recorded those results, finalized the documentation and ran the repository hygiene checks.

### What was built

- A fix for a confirmed CSRF refresh race: after a CSRF refusal, a failed account check no longer leaves a usable token for the next write. A permanent contract test covers it.
- Same-origin Express hosting of the Vite build, with structured JSON 404s for API misses, 404s for missing assets, startup validation of the bundle, production-only security headers and asset caching.
- A pinned Node runtime (`.node-version`, 22.24.0), `docs/DEPLOYMENT.md` and a stand-alone production smoke harness. The production database validator was not changed.

### Verification outcomes

Executed by the developer on 14 December 2026 and recorded here, not rerun by CodeZero:

| Verification | Result |
|---|---|
| Backend Jest suite | 7/7 suites, 27/27 tests (16.217 s). Coverage run 15.682 s |
| Jest coverage | Statements 80.88 %, branches 75.30 %, functions 91.95 %, lines 80.88 % |
| Fresh client production build | Vite 8.4.2, 4,650 modules, 1.58 s. JavaScript 379.14 KB (gzip 120.85 KB), CSS 22.67 KB (gzip 6.13 KB) |
| Production smoke harness | Two consecutive runs, 116 checks each, synthetic cleanup independently verified |
| Dependency audits | Frontend 0 and backend production-only 0. Backend full: 18 moderate in the Jest development chain (`glob`, `minimatch`) |

CodeZero confirmed the coverage totals against the coverage summary file and the bundle sizes against the files in `client/dist`. The Jest coverage and the smoke harness are different evidence: coverage measures what the 27 Jest tests execute in test mode, while the smoke harness runs the production configuration outside Jest and reports passed checks, not a percentage. The coverage fell from the Stage 6 figures because the new production-only code is not exercised by Jest.

### Decisions recorded

- The tested dependency versions are retained. The forced `npm audit` remediation would change the Jest version, so it was not run. The findings are documented as a known maintenance limitation.
- The Render build command was accidentally entered in Windows PowerShell, which rejected the `&&` separators before any step ran. That is a shell compatibility issue, not a build failure. The Linux command is preserved unchanged in the deployment guide.

### Limitations

Live Render HTTPS, reverse-proxy behaviour and Atlas connectivity are outstanding and are not claimed as verified, nor is the full Render build command on Linux with Node 22.24.0. No browser automation was performed. No Git push, deployment or Atlas access occurred. The developer's earlier browser feedback applies to Stages 7–8.

### Verification status: completed and outstanding

| Item | Status | What the record shows |
|---|---|---|
| HTTP integration testing | Completed | 18 Vite-proxy-to-Express checks with synthetic cleanup, run by Code-Zero (Activities 08 and 09). The production smoke harness, 116 checks in two consecutive runs by the developer on 14 December 2026, against the fresh bundle in the production configuration over loopback and `cue_test` |
| Owner manual browser review | Completed for the Stages 7–8 client | The developer reported that the application worked correctly and approved the visual design (Section 16). No browser review of the Stages 9–10 changes (the Express-served build, production headers and corrected CSRF handling) is recorded |
| Formal browser acceptance testing | Outstanding | The manual checklist in the [test report](TEST_REPORT.md#manual-browser-checklist) has not been executed and recorded. No browser automation, and no exhaustive keyboard or device testing |
| Live deployment verification | Outstanding | Live Render HTTPS, reverse-proxy behaviour, Atlas connectivity and the full Render build command on Linux with Node 22.24.0 |

The HTTP checks use scripted requests, not a browser, and a loopback server is not the deployed service. Completed items are not evidence for the outstanding ones.

Evidence: [Activity 09](ai-evidence/activity-09-production-readiness.md), the [test report](TEST_REPORT.md#stages-9-and-10) and the [deployment guide](DEPLOYMENT.md).


## 18. Production deployment and final evidence handoff (14 December 2026)

This addendum records a deployment milestone that happened **after** the CodeZero development activities above. It does not alter or retroactively credit the VS Code extension with cloud configuration work.

| Item | Actual evidence |
|---|---|
| Git source | `DIVYAVISWANATHAN1712/cue`, main, deployment commit `b3aecb180c6f0fdaac1d7bf4dc0f724400fdace6` |
| Render | Free Node.js web service `cue` in Singapore; live URL https://cue-epc6.onrender.com |
| Linux build | Completed successfully with Node 22.24.0, server production dependencies and compiled React client |
| Atlas | Cluster `cue-cluster` in AWS Mumbai; dedicated deployment database account scoped to `readWrite` on `cue` |
| Deployment logs | `MongoDB connected.`, `MongoDB indexes ready.`, `Cue API running on http://localhost:10000` |
| Terminal deploy status | `dep-dcfnkdvf3r2c739gi3c0` = `live` |
| Browser feedback | The developer reported the production application working; no exhaustive or automated browser run is claimed |

**Who did what:** CodeZero provided the logged VS Code architecture, implementation, review and verification activities detailed in Sections 3–17 and in [the activity files](ai-evidence/). The developer made product decisions, reviewed code and executed the recorded local tests. ChatGPT subsequently assisted with GitHub documentation, Render configuration and Atlas network setup using authorized service connections. This distinction preserves evidence attribution.

**Screenshot update (14 December 2026):** The developer supplied and committed two genuine VS Code/CodeZero screenshots: [implementation and review activity](screenshots/07-codezero-activity.png) and [Git Tree/source review](screenshots/08-codezero-git-history.png). Both are displayed in the [product gallery](screenshots/README.md). The latter documents commit history, not test execution. Formal browser automation, reverse-proxy rate-limit testing and a complete production HTTP security-header review are not represented by the confirmed deployment logs.

For reviewer-friendly context see [SUBMISSION.md](SUBMISSION.md), the [production guide](DEPLOYMENT.md), and [TEST_REPORT.md](TEST_REPORT.md).
