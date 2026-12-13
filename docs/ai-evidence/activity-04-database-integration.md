# Activity 04 — AI-Assisted Database Integration

## 1. Activity Information

- Project: Cue — Placement and Internship Application Tracker
- Date: 13 December 2026
- Development Stage: Stage 2 — MongoDB integration, data models and server lifecycle
- AI Tool: CodeZero
- AI Provider: Claude
- Model Displayed: Sonnet 5.5
- Workflow: plan submitted, corrected by the developer, approved in the CodeZero panel, then executed task by task
- Reported Implementation Duration: 17 minutes 19 seconds
- Reported Live Verification Duration: 5 minutes 13 seconds

The two durations were read from the CodeZero panel and recorded by the developer. Token usage and tool-operation counts were not recorded for this activity.

## 2. Objective

Add the database foundation to the backend:

- A validated MongoDB connection configuration.
- Connection management and explicit model initialization.
- The User and Application data models.
- A minimal index set for the planned access patterns.
- A server lifecycle that connects to the database before accepting requests and shuts down gracefully.

Authentication, application CRUD, request validation and the dashboard were out of scope.

## 3. Scope and Constraints

CodeZero was authorized to modify only:

- server/package.json and server/package-lock.json
- server/.env.example
- server/src/config/env.js
- server/src/config/database.js (new)
- server/src/models/User.js (new)
- server/src/models/Application.js (new)
- server/src/server.js

server/src/app.js remained unmodified so that it stays importable without opening a database connection or listening on a port.

The following were prohibited: reading or printing server/.env, connecting to MongoDB Atlas during verification, creating Git commits, modifying the frontend, and installing unnecessary dependencies.

## 4. Plan Review and Developer Corrections

CodeZero submitted an implementation plan that was approved in the panel before any file was modified. The developer requested these corrections, which were incorporated into the plan before approval:

1. Use cue as the development database name.
2. Retain the _test database naming rule. Test mode must require an explicitly supplied test URI and must not fall back to development credentials.
3. Initialize the User and Application models explicitly after connecting and before accepting HTTP requests, and handle index initialization failures safely.
4. Retain the embedded array limits and note that atomic updates such as $push can bypass array validators, so the limits must also be enforced in the service layer.
5. Reject conflicting or duplicate security-sensitive URI options and insecure TLS settings, relying on the MongoDB driver parser where appropriate.
6. Retain bcrypt hash format validation, the minimal index set, safe logging, graceful shutdown and the verification strategy.
7. Never read server/.env and never connect to Atlas during automated verification.
8. Keep generated CodeZero task metadata out of the project commit.

After implementation, the developer decided to use a local MongoDB Community Server for development and to retain MongoDB Atlas for production.

## 5. CodeZero Implementation Contribution

All seven plan tasks were completed.

| File | Change |
|---|---|
| server/package.json, server/package-lock.json | Added mongoose and zod. |
| server/.env.example | Added a MONGODB_URI placeholder and test-isolation comments. |
| server/src/config/env.js | Added MONGODB_URI validation and the test-mode .env rule. |
| server/src/config/database.js | New: connect, initialize models, disconnect. |
| server/src/models/User.js | New: User model and unique email index. |
| server/src/models/Application.js | New: Application model, embedded arrays and three indexes. |
| server/src/server.js | Connects, initializes models, then listens; graceful shutdown. |

## 6. Important Implementation Decisions

### 6.1 MongoDB URI Validation and Test Database Isolation

- Only mongodb:// and mongodb+srv:// are accepted. Syntax, hosts, ports and mongodb+srv rules are checked by the MongoDB driver parser, which does not open a connection.
- An explicit database name is required (letters, digits, underscores and hyphens, up to 63 characters). Unchanged placeholder text is rejected.
- Repeated security options, setting both tls and ssl, tls=false, ssl=false and the insecure TLS flags are rejected in every environment.
- Production mongodb:// strings must enable TLS. mongodb+srv:// implies TLS.
- Every error message is a fixed string. The connection string is never echoed and is a non-enumerable property of the frozen configuration object.
- In test mode the .env file is not read, and the database name must end with _test. In every other mode a name ending with _test is rejected. A test run therefore cannot silently use development credentials.

### 6.2 Password Hash Protection

- The passwordHash field is excluded from normal queries and must be selected explicitly.
- toJSON and toObject remove it from serialized users.
- It must look like a bcrypt hash, so plaintext cannot be saved by mistake. No hashing or authentication was implemented in this stage.

### 6.3 Database Indexes

| Collection | Index | Purpose |
|---|---|---|
| users | { email: 1 } unique | Login lookup and one account per email address |
| applications | { userId: 1, createdAt: -1 } | A user's applications, newest first |
| applications | { userId: 1, stage: 1 } | Stage filtering and counts |
| applications | { userId: 1, deadline: 1 } | Upcoming and overdue deadline queries |

No standalone userId, company or role index and no unique company-and-role constraint were created.

### 6.4 Explicit Model Initialization

Both schemas disable automatic index and collection creation. After connecting, initializeModels() builds the indexes and the server begins listening only afterwards. A failure logs one fixed sentence, disconnects the database and exits with code 1 before any request is accepted.

### 6.5 Graceful Shutdown

SIGINT and SIGTERM share one shutdown routine guarded against duplicate execution. It closes the HTTP server, disconnects the database and exits with code 0. A 10-second timer forces exit code 1 if cleanup hangs, and cleanup failures print only fixed messages.

## 7. Defects Identified and Corrected

### 7.1 Implementation Defects

Two genuine defects in the implementation were found by the verification script and corrected:

1. dotenv printed its own status line at startup, which the previous startup did not. It was corrected by loading dotenv in quiet mode.
2. The forced-exit shutdown timer was unreferenced, so a hung shutdown could end with exit code 0 instead of failing. The timer was made a normal timer so that unfinished cleanup always exits with code 1.

### 7.2 Incorrect Verification Expectations

Three failed assertions were errors in the temporary verification script, not product defects:

- The driver rejects uppercase boolean option values such as TLS=TRUE. Option names are case-insensitive but values are not.
- The driver accepts unusual host-name characters (an exclamation mark and a space). An unreachable host fails at connection time. This assertion was converted to an informational observation.

These are recorded separately so that script mistakes are not presented as implementation defects.

## 8. Implementation Verification

The checks were run by CodeZero using a temporary script stored outside the repository, with fake non-secret values and no real database.

| Run | Passed | Failed |
|---|---:|---:|
| Initial | 184 | 4 |
| Final | 187 | 0 |

The four initial failures were the two defects in 7.1 and two incorrect expectations from 7.2. A further incorrect expectation appeared on the second run. The final result includes one hostname assertion converted to an informational observation.

Coverage included: syntax of changed files; valid and invalid URI configurations; production TLS and test-isolation rules; no secret in any error; User and Application validation; embedded notes and stage history; declared indexes; app.js importing without starting a server; secret-file exclusion; and the server lifecycle against a stubbed database module.

This script is not a permanent automated test suite. It was not committed and is not part of the repository. Persistent Jest and Supertest tests are planned for a later stage.

## 9. Live Local Verification

Environment:

- MongoDB Community Server 8.0.40 on Windows.
- Mongoose 9.13.4, Zod 4.6.7, Node.js 22.16.0.

The live verification ran for 5 minutes 13 seconds and used an explicitly constructed local URI (mongodb://127.0.0.1:27017/cue). server/.env was not read and Atlas was not contacted.

| Check | Result |
|---|---|
| MongoDB service running and listening only on 127.0.0.1:27017 | Passed |
| Users and applications collections with exactly the expected indexes | Passed |
| Database smoke test (users, applications, indexes, cleanup) | 22 passed, 0 failed |
| Duplicate email rejected by the actual unique index | Passed |
| Synthetic records created, retrieved and deleted | Passed |
| Password hash excluded from normal selection and serialization | Passed |
| Embedded note and stage history persisted | Passed |
| Owner-scoped query returned no unrelated application | Passed |
| Query planner used the expected indexes | Passed |
| Zero synthetic records remained | Passed |
| GET /api/health returned HTTP 200 | Passed |
| Invalid API route returned HTTP 404 with the JSON error contract | Passed |
| Secret environment files ignored and not tracked | Passed |

The smoke test used unique synthetic identifiers and removed only the records it created, by identifier. Both collections held zero documents before and after, so preservation of existing records was not meaningfully exercised.

The collections and indexes already existed before the smoke test. This is assumed to result from the running backend's startup initialization; its logs were not inspected.

## 10. Remaining Limitations

- MongoDB Atlas production connectivity and the TLS handshake remain unverified.
- Real signal delivery to a live backend remains untested. Shutdown was verified against a stubbed database module with signals emitted inside the process.
- The health endpoint does not query database readiness.
- Atomic array-size enforcement for notes and stage history remains a future service-layer requirement.
- The backend currently listens on all network interfaces and its binding should be reviewed before production deployment.
- The local MongoDB service is intended for loopback-only development. Its configuration contains no authorization setting.
- Zod is installed but request validation begins in Stage 3.
- A unique index does not replace handling duplicate-key errors in the service layer.
- Test-database isolation has been verified at configuration level only. No persistent automated tests exist yet.
- Passing these checks does not establish that the application is secure or production-ready.

## 11. Evidence Integrity

The results above were produced by CodeZero during this activity and recorded without modification. Independent developer verification of Stage 2 is not recorded in this document.
