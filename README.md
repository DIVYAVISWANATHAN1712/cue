# Cue

**Know your next move.**

![Cue dashboard showing the deployed application overview](docs/screenshots/02-dashboard.png)

[Live demo](https://cue-epc6.onrender.com) · [Product gallery](docs/screenshots/README.md) · [CodeZero activity log](docs/CODE0_USAGE.md)

A full-stack placement and internship application tracker designed to help students organize opportunities, monitor recruitment progress and manage important deadlines.

## Live Demo & Reviewer Guide

- **Live website:** [Open Cue](https://cue-epc6.onrender.com) — free Render hosting in Singapore; the first visit after inactivity may cold-start.
- **Submission overview, architecture and verified outcomes:** [docs/SUBMISSION.md](docs/SUBMISSION.md)
- **Product screenshots and CodeZero gallery:** [docs/screenshots/README.md](docs/screenshots/README.md)
- **Screenshot checklist:** [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md)
- **CodeZero / Code0 AI-assisted development log:** [docs/CODE0_USAGE.md](docs/CODE0_USAGE.md)
- **Engineering testing and known limits:** [docs/TEST_REPORT.md](docs/TEST_REPORT.md)
- **Production deployment details:** [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- **Design and frontend guidance:** [docs/DESIGN.md](docs/DESIGN.md)

**Visual evidence:** Seven developer-captured screenshots are committed under [`docs/screenshots/`](docs/screenshots/README.md), including the live dashboard and two CodeZero views. The developer reported the deployed application working in the browser; formal automated end-to-end browser verification remains separate.

## Problem Statement

Students frequently apply to multiple companies while managing assessments, interviews and academic commitments. Tracking these applications across spreadsheets, emails and different platforms can become difficult.

Cue aims to provide a centralized workspace for managing the recruitment journey.

## Project Status

**Deployment:** Cue is deployed to [Render (Singapore)](https://cue-epc6.onrender.com) from the `main` branch on the free tier, using MongoDB Atlas in Mumbai. Render confirmed deploy `dep-dcfnkdvf3r2c739gi3c0` **live** on 14 December 2026; startup logs showed `MongoDB connected`, `MongoDB indexes ready`, and `Cue API running`. The frontend production build succeeded. **The developer has reported the live application working in a browser. Formal automated browser acceptance and a detailed HTTPS response-header audit remain pending**; see the [Render guide](docs/DEPLOYMENT.md) and [local testing results](docs/TEST_REPORT.md#stages-9-and-10).

The React and Express foundations, centralized error handling, environment validation, MongoDB integration, the User and Application data models and the backend authentication API (registration, login, logout, current user, CSRF protection and rate limiting) are implemented and verified as described below.

The backend supports per-user application tracking, round notes, deadline alerts and dashboard statistics, and has a permanent Jest and Supertest suite (27 tests) that runs against the isolated `cue_test` database. Separate frontend checks cover API contracts and the local proxy.

## Features

### Implemented (backend)

- Secure user registration, login and logout.
- Password hashing with bcrypt and HTTP-only cookie sessions.
- CSRF protection for state-changing requests.
- Rate limiting for registration and login.
- Validated MongoDB connection, data models and indexes.

- Personalized application management.
- Recruitment stage tracking.
- Upcoming and overdue deadline identification.
- Application search, filtering and sorting.
- Recruitment round notes.
- Application stage history.
- Dashboard statistics and paginated results.
- Permanent automated backend tests (Jest and Supertest).

### Implemented client

- Registration, login, restored sessions and logout.
- Dashboard with deadlines and stage distribution, filtered list and paginated pipeline.
- Create, edit and delete applications, record transitions and manage round notes.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, JavaScript |
| Styling | Tailwind CSS 4 and CSS tokens |
| Backend | Node.js, Express |
| Database | MongoDB — local Community Server for development, MongoDB Atlas for production |
| ODM | Mongoose |
| Authentication | bcrypt, JSON Web Tokens (HS256) in HTTP-only cookies |
| Security | Signed double-submit CSRF tokens, express-rate-limit, Helmet |
| Validation | Zod |
| Testing | Jest and Supertest for Express, Node tests and HTTP smoke checks for the client |
| Version Control | Git, GitHub |
| AI Development Tools | CodeZero, ChatGPT |

Authentication dependencies: `bcrypt`, `jsonwebtoken`, `cookie-parser` and `express-rate-limit`. CSRF tokens use Node's built-in `crypto` module.

## Project Structure

    CUE/
    ├── client/
    │   ├── public/
    │   ├── src/
    │   └── package.json
    ├── server/
    │   ├── src/
    │   │   ├── config/
    │   │   ├── controllers/
    │   │   ├── middleware/
    │   │   ├── models/
    │   │   ├── routes/
    │   │   ├── services/
    │   │   ├── utils/
    │   │   ├── validators/
    │   │   ├── app.js
    │   │   └── server.js
    │   ├── jest.config.js
    │   ├── tests/
    │   ├── verification/
    │   ├── .env.example
    │   └── package.json
    ├── docs/
    │   ├── ai-evidence/
    │   ├── API.md
    │   ├── AUTHENTICATION.md
    │   ├── CODE0_USAGE.md
    │   └── TEST_REPORT.md
    ├── .gitignore
    └── README.md

## Local Development

### Prerequisites

- Node.js
- npm
- Git
- MongoDB Community Server, installed locally

The current backend has been verified using Node.js v22.16.0 and MongoDB Community Server 8.0.40 on Windows.

### Local MongoDB

Development uses a local MongoDB Community Server.

- The MongoDB service must be running on 127.0.0.1:27017.
- The development database is named `cue`. MongoDB creates it automatically on first use.
- Keep the service bound to the loopback address. It is intended for local development only.

On Windows, the service state can be checked with:

    Get-Service MongoDB

The backend connects to MongoDB and builds the model indexes before it starts accepting HTTP requests. If the database is unreachable, it prints a fixed error message and exits with code 1.

### Backend Setup

From the project root:

    cd server
    npm ci
    if (-not (Test-Path .env)) { Copy-Item .env.example .env }

The `if` check prevents an existing `.env` file from being overwritten.

`.env.example` contains placeholders, which are rejected at startup if left unchanged. For local development, set the following values in `.env`:

    PORT=5000
    NODE_ENV=development
    CLIENT_URL=http://localhost:5173
    MONGODB_URI=mongodb://127.0.0.1:27017/cue

### Authentication Secrets

The backend will not start without two independent secrets, `JWT_SECRET` and `CSRF_SECRET`. Create them with the command below rather than typing your own, because startup checks cannot prove that a value is random.

Run this single line in PowerShell **from the `server` folder**. It appends both secrets to `.env` without displaying them, uses the operating system's cryptographic random number generator, and does nothing if either secret already exists:

    if (Select-String -Path .env -Pattern '^\s*(JWT_SECRET|CSRF_SECRET)\s*=' -Quiet) { Write-Host 'JWT_SECRET or CSRF_SECRET already exists in .env. Nothing was changed.' } else { $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create(); $new = { $b = New-Object byte[] 32; $rng.GetBytes($b); ([System.BitConverter]::ToString($b) -replace '-', '').ToLower() }; Add-Content -Path .env -Encoding ascii -Value @('', '# Authentication secrets (generated locally; never commit)', ('JWT_SECRET=' + (& $new)), ('CSRF_SECRET=' + (& $new))); $rng.Dispose(); Write-Host 'JWT_SECRET and CSRF_SECRET were appended to .env. Values are not displayed.' }

Never commit `.env`. Start the backend afterwards:

    npm run dev

Backend URL: http://localhost:5000

### Frontend Setup

Open a separate terminal from the project root:

    cd client
    npm ci
    npm run dev

Frontend URL: http://localhost:5173

Run the backend locally on port 5000 with the client origin set to http://localhost:5173. Open that exact origin so the Vite proxy preserves the allowed Origin and HTTP-only cookies. Start at /register or /login. Production hosting will require same-origin /api routing and a fallback for client routes.

See the [design guide](docs/DESIGN.md) and [frontend evidence](docs/ai-evidence/activity-08-frontend.md).

## Environment Configuration

- NODE_ENV must be development, test or production.
- PORT must be an integer between 1 and 65535.
- CLIENT_URL must be a valid HTTP or HTTPS origin without a trailing slash or path.
- Production requires an HTTPS client origin.
- MONGODB_URI must be a `mongodb://` or `mongodb+srv://` connection string with an explicit database name.
- Repeated or conflicting security options, `tls=false` and the insecure TLS options are rejected.
- JWT_SECRET and CSRF_SECRET must each decode to at least 32 bytes (hex or unpadded base64url) and must be different from each other, even if written in different encodings.
- Sessions last a fixed 24 hours. The lifetime is not configurable.
- Connection strings and secrets are never included in error messages or logs.
- Never commit secret environment files.

### Production

Production uses one Express service for the React build and API. Supply validated configuration through the hosting environment. MongoDB requires TLS in production. Keep proxy trust off until the actual [proxy chain](docs/AUTHENTICATION.md) is verified.

### Automated Tests

The permanent backend tests use a separate, explicitly configured `cue_test` database.

- In test mode (`NODE_ENV=test`) the `.env` file is never read, so development credentials cannot be used by accident. Tests must supply their own synthetic secrets through the process environment.
- The test database name must end with `_test`.
- A database name ending with `_test` is rejected in every other mode.

### Running the Backend Tests

With Node 22, installed server dependencies and MongoDB listening on 127.0.0.1:27017, run from the `server` folder. No `.env` file is needed or read:

    npm test
    npm run test:coverage
    npm test -- --detectOpenHandles

The tests use real HTTP requests (Supertest) and the real `cue_test` database, create unique synthetic users, remove them afterwards and verify the removal through a second connection. They refuse to run against any other database. Do not write to the development `cue` database while they run, because the suites compare its document counts before and after. See [docs/TEST_REPORT.md](docs/TEST_REPORT.md) for safeguards, results, coverage and gaps.

## Database

### Models

| Model | Fields |
|---|---|
| User | name, email (trimmed, lowercase), passwordHash, createdAt, updatedAt |
| Application | userId, company, role, employmentType, compensation, applicationUrl, applicationDate, deadline, stage, notes, stageHistory, createdAt, updatedAt |

- `passwordHash` is excluded from normal queries and from serialized users. It must look like a bcrypt hash.
- Recruitment stages: Applied, Assessment, Interview, Offer and Rejected.
- Employment types: Internship and Full-time.
- Notes and stage history are embedded arrays limited to 100 entries each.

### Indexes

| Collection | Index | Purpose |
|---|---|---|
| users | email (unique) | Login lookup and one account per email address |
| applications | userId, createdAt (descending) | A user's applications, newest first |
| applications | userId, stage | Stage filtering and counts |
| applications | userId, deadline | Upcoming and overdue deadline queries |

## Current API

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | /api/health | No | API health verification |
| GET | /api/auth/csrf | No | Issue (or recover) a CSRF token |
| POST | /api/auth/register | No | Create an account and start a session |
| POST | /api/auth/login | No | Start a session |
| POST | /api/auth/logout | No | Clear the browser's session cookies |
| GET | /api/auth/me | Yes | Current user |

The health endpoint reports that the API is running. It does not query the database. See the [application and dashboard API](docs/API.md) for all eight authenticated routes under `/api/applications` and `/api/dashboard`.

### Successful Response

    {
      "success": true,
      "data": {
        "service": "Cue API",
        "status": "healthy"
      }
    }

### Error Response

    {
      "success": false,
      "error": {
        "code": "NOT_FOUND",
        "message": "The requested resource was not found."
      }
    }

## Authentication

- Registration and login return the sanitized user and set an **HTTP-only session cookie** (`cue_session`). The JWT is never returned in a response body or stored in browser storage.
- Cookies use `SameSite=Strict`, are limited to `/api` and are `Secure` in production. The frontend must therefore reach the API same-origin through a proxy.
- Every `POST`, `PUT`, `PATCH` and `DELETE` request under `/api` must come from the configured client origin and carry an `X-CSRF-Token` header obtained from `GET /api/auth/csrf`. Browsers keep the matching `cue_csrf` cookie automatically. Requests without a valid token receive HTTP 403.
- Passwords need at least 12 characters (maximum 72 bytes), are never trimmed or truncated, and are hashed with bcrypt (work factor 12).
- Registration is limited to 10 requests per hour per address. Login allows 10 failed attempts per 15 minutes per address and email, and 50 per address.
- Logging out clears the browser's cookies. It does not revoke a token that was already copied, which stays valid until it expires.

The full contract, the CSRF design and the rules the frontend must follow are in [docs/AUTHENTICATION.md](docs/AUTHENTICATION.md).

## Implemented Security Controls

- Helmet security headers.
- Restricted CORS configuration.
- Centralized JSON error handling.
- Generic public server-error responses.
- Controlled diagnostic logging.
- Defensive HTTP status validation.
- Request body size limits.
- Explicit environment validation.
- MongoDB URI validation without exposing the connection string.
- Production transport security requirements for the database connection.
- Test database isolation.
- Password hash exclusion from queries and serialization.
- API cache protection.
- Graceful shutdown with a bounded timeout.
- Git exclusion of secret environment files.
- bcrypt password hashing and strict request validation with Zod.
- Startup validation of the JWT and CSRF secrets, which are never printed or logged.
- HTTP-only, SameSite=Strict session cookies with a fixed 24-hour lifetime.
- Signed double-submit CSRF protection bound to the session, plus an Origin check.
- Rate limiting of registration and login with IPv6-safe keys.
- Identical responses for an unknown email and a wrong password, and generic 500 responses for database failures.

Application queries use the authenticated owner. Missing and foreign records share a 404 response.

## Testing and Verification

### Stages 4 and 5

With Node 22, installed server dependencies and MongoDB on 127.0.0.1 port 27017, run `node server/verification/stage45-verify.mjs` from the repository root. The runner starts a temporary HTTP listener, generates test secrets, writes only to cue_test and checks cleanup independently. Keep development data stable during the read-only cue count comparison.

Two successful runs each passed 342 checks. Concurrent outcomes can change the assertion count. Exact deadline boundaries use fixed-time MongoDB filters. Retry exhaustion uses simulated misses. See [API limits and consistency](docs/API.md#errors-and-consistency).

Frontend lint and all five contract tests passed after the font correction. The owner’s first manual build failed because `@fontsource-variable/inter/latin.css` did not resolve. The owner changed `client/src/index.css` to import `@fontsource-variable/inter`. Vite 8.4.2 then built 4,650 modules in 1.22 s and emitted Inter and Instrument Serif assets. JavaScript was 379.07 KB (120.84 KB gzip) and CSS was 22.67 KB (6.13 KB gzip).

Run these from the repository root with both sets of dependencies installed and MongoDB listening on local port 27017. The integration script creates temporary listeners, uses synthetic credentials and removes its own cue_test records.

```powershell
node --test client/verification/contracts.test.mjs
node client/verification/integration.mjs
```

From the client directory:

    npm run lint
    npm run build

The backend foundation has been manually verified for:

| Test | Result |
|---|---|
| Health endpoint — HTTP 200 | Passed |
| Invalid JSON — HTTP 400 | Passed |
| Unknown route — HTTP 404 | Passed |
| Oversized request — HTTP 413 | Passed |
| Unsupported encoding — HTTP 415 | Passed |
| Invalid environment configuration | Passed |
| Port conflict handling | Passed |
| JavaScript syntax verification | Passed |

### Stage 2 Verification

Stage 2 was verified with temporary scripts kept outside the repository, not with a persistent automated test suite.

| Verification | Result |
|---|---|
| Implementation checks, initial run | 184 passed, 4 failed |
| Implementation checks, final run | 187 passed, 0 failed |
| Live local database checks | 22 passed, 0 failed |

The initial failures were two implementation defects, which were corrected, and two incorrect script expectations. One further incorrect expectation was converted to an informational observation.

The live checks were run against local MongoDB Community Server 8.0.40 and covered the collections and indexes, the unique email index, persistence of notes and stage history, password hash exclusion, owner-scoped queries, query planner index usage and removal of the synthetic test records.

### Stage 3 Verification

Stage 3 was also verified with temporary scripts kept outside the repository, not with a persistent automated test suite.

| Verification | Result |
|---|---|
| Implementation checks (real HTTP, bcrypt and the isolated `cue_test` database) | 278 passed, 0 failed, run twice |
| Live acceptance checks against the running backend | 18 passed, 0 failed |

The implementation checks covered registration, login, logout, current-user lookup, input validation, duplicate and concurrent registration, the JWT, CSRF and Origin rules, rate limiting, cookie attributes and secret handling. Synthetic test users were removed afterwards, and the development `cue` database was not written to.

The live acceptance checks were read-only requests to the running backend (health, unauthenticated `/api/auth/me`, CSRF issuance and cookie attributes, unknown route, cache headers, and a scan of the responses for tokens, hashes, secrets and stack traces).

Two checks were simulated: the unique-index duplicate-key branch of a registration race, and the production cookie attributes (checked over plain HTTP). In a limited local measurement, median login times were 251 ms for a wrong password and 249 ms for an unknown email. That does not prove resistance to timing analysis.

### Stage 6 Verification

Stage 6 added a permanent automated backend suite. It is smaller than the earlier temporary scripts (27 tests, against 342 checks in the Stage 4 and 5 script) and does not reproduce all of their checks. The Stage 4 and 5 script remains in `server/verification/`, and the Stage 2 and 3 scripts were never stored in the repository.

| Verification | Result |
|---|---|
| Full suite (7 suites, 27 tests), run by the developer | Passed in five separate runs |
| Runs with `--detectOpenHandles` (two of the five) | Both exited normally, no open handles reported |
| Statement and line coverage | 81.98 % |
| Branch coverage | 75.69 % |
| Function coverage | 94.11 % |
| Independent read-only check of `cue_test` and `cue` after the runs | 0 synthetic users, 0 leftover applications, 0 orphans |

These are the Stage 6 figures. The run after the Stages 9 and 10 changes is below. The percentages come from the V8 provider, count blank and comment lines, and are indicative only. No coverage threshold is enforced. The runs were executed by the developer, and the independent database check was executed by CodeZero. The suite covers the backend only: process startup, the database wrapper, `GET /api/health`, the unknown-route 404 and the environment-failure paths are not asserted by it. Simulated failures and retry exhaustion cannot prove database atomicity. See [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

### Stages 9 and 10 Verification

Executed by the owner on 14 December 2026 with Node 22.16.0 and local MongoDB. CodeZero recorded the results and did not rerun them.

| Verification | Result |
|---|---|
| Backend Jest suite | 7 suites and 27 tests passed (16.217 s). The run with coverage also passed (15.682 s) |
| Jest coverage | Statements 80.88 %, branches 75.30 %, functions 91.95 %, lines 80.88 % |
| Fresh client production build | Vite 8.4.2, 4,650 modules, 1.58 s. JavaScript 379.14 KB (gzip 120.85 KB), CSS 22.67 KB (gzip 6.13 KB) |
| Production smoke harness (`server/verification/production-smoke.mjs`) | Two consecutive runs, 116 checks passed in each, synthetic cleanup independently verified |
| Dependency audits | Frontend: 0 vulnerabilities, full and production only. Backend production only: 0. Backend full: 18 moderate, all in the Jest development dependency chain (`glob`, `minimatch`) |

The Jest coverage and the smoke harness are separate evidence. Coverage measures what the 27 Jest tests execute in test mode and fell slightly because the new production-only server code is not exercised by Jest. The smoke harness runs the production configuration outside Jest, against the fresh bundle and the `cue_test` database with synthetic credentials, and reports a count of passed checks, not a coverage percentage.

The 18 backend audit findings are a known maintenance limitation. They are in development tooling that the documented Render build omits, and the forced fix would change the Jest version, so the tested versions were kept and no forced upgrade was run.

This paragraph originally recorded pre-deployment limitations. The full Render Linux build with Node 22.24.0, Atlas connectivity, index initialization and live deploy were subsequently confirmed on 14 December 2026. Live HTTP response-header and reverse-proxy identity audits remain outstanding. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) and [docs/TEST_REPORT.md](docs/TEST_REPORT.md#production-deployment-verification--14-december-2026-post-local-test-addendum).

## Current Limitations

- MongoDB Atlas production connectivity and index bootstrap were subsequently verified by Render startup logs on 14 December 2026. A separate audit of TLS certificate validation has not been recorded.
- Real HTTPS, reverse-proxy behavior and real IPv6 sockets have not been tested.
- The owner’s manual browser review did not establish automated browser coverage or exhaustive keyboard and device testing.
- Logout does not revoke a stolen JWT. It stays valid until it expires (at most 24 hours).
- Rate limiting is process-local. Proxy peers can share limits until client address handling is verified.
- The full backend dependency audit reports 18 moderate findings in the Jest development chain (`glob` and `minimatch`). They are development-only, and the forced fix that would change the Jest version was deliberately not applied.
- Registration reveals whether an email is already registered.
- Startup checks cannot prove that a secret is random, so secrets must be created with the documented command.
- Signal delivery to a live backend has not been tested. Graceful shutdown was verified against a stubbed database module.
- The health endpoint does not check database readiness.
- Notes and stage history are limited to 100 entries each. Stage 2 enforced this on save only. Since Stages 4 and 5 the application service also enforces it atomically in the update itself: a note or stage-history push matches only while fewer than 100 entries exist, and a full list returns HTTP 409 (`NOTES_LIMIT_REACHED` or `HISTORY_LIMIT_REACHED`). The Stage 6 suite exercises both caps with concurrent writers against local MongoDB. Writes that bypass the service layer are not covered by that check, and the behavior has not been verified on Atlas.
- The backend listens on all network interfaces. Its binding should be reviewed before production deployment.
- The local MongoDB service is for loopback-only development.
- The permanent test suite covers the backend only. It does not assert the health endpoint, the unknown-route 404, process startup or the environment-failure paths, and it has not been run against Atlas, over HTTPS or in a browser.

The project has not been assessed as fully secure or production-ready.

## AI-Assisted Development

Cue follows a controlled AI-assisted engineering workflow involving architecture analysis, security reviews, scoped implementation, developer approval and independent verification.

CodeZero (Code0 VS Code Extension) was used for actual codebase reviews and implementation activities. ChatGPT assisted planning, technical guidance and evaluation. The developer reviewed changes and separately executed the recorded local verification commands.

### Ten documented ways Code0 helped develop Cue

The five core activities requested by Frigga Cloud are shown first; five additional genuine contributions follow. Each entry links to its [full evidence and independent verification](docs/CODE0_CONTRIBUTIONS.md). Activities are split by engineering task even when they belong to the same CodeZero work session.

| # | Development task | Code0 contribution | Developer verification / outcome |
|---|---|---|---|
| **1** | Architecture and security review | Reviewed React/Express structure, error handling and deployment risks | Developer reproduced an error-response leak and confirmed corrected JSON error behavior. |
| **2** | MongoDB connection and schemas | Helped implement connection lifecycle, User/Application models and indexes | 22 real local MongoDB checks passed, with synthetic cleanup. |
| **3** | Authentication and CSRF | Implemented/reviewed registration, JWT cookies, bcrypt, rate limits and CSRF | 278 implementation assertions twice and 18 backend acceptance checks passed; simulation limitations recorded. |
| **4** | Application CRUD and authorization | Helped develop validated, user-scoped CRUD, notes and protected API routes | Stage 4–5 verification passed 342 checks in two runs. |
| **5** | Automated backend testing | Helped build Jest/Supertest test structure, fixtures and isolation safeguards | Developer ran 27 tests successfully in seven suites and checked database cleanup. |
| 6 | API error-handling implementation | Proposed and implemented scoped startup/error-middleware corrections | Developer reviewed security refinements and HTTP 200/400/404/413 behavior. |
| 7 | Deadline and recruitment-stage logic | Helped add correct stage history, concurrency guards, deadline filters and dashboard aggregation | Stage 4–5 verification covered deadlines and atomic stage/notes behavior. |
| 8 | Frontend React workspace | Built the auth flow, dashboard, application list, board and detail views against the API | Frontend contracts/integration checks passed; developer fixed a font import and verified a successful build. |
| 9 | Integration debugging and regression | Reviewed client/API integration, CSRF identity handling, proxy behavior and regression checks | 18 local HTTP integration checks and six contract checks passed; browser automation was not claimed. |
| 10 | Production readiness and verification | Helped implement single-origin serving, security headers, deployment guide and production smoke harness | Developer executed 116 passing smoke checks twice; Render later confirmed Linux build and Atlas startup separately. |

**AI attribution:** Code0 operated in VS Code with Claude and Codex providers during different stages. The developer approved technical decisions and separately executed recorded tests. ChatGPT also assisted planning and cloud deployment; the Render/Atlas account configuration was not a Code0 action.

**Evidence:** [Ten explained contributions](docs/CODE0_CONTRIBUTIONS.md) · [Original CodeZero activity log](docs/CODE0_USAGE.md) · [Activity records/transcripts](docs/ai-evidence/) · [Code0 screenshots](docs/screenshots/README.md) · [Testing and limitations](docs/TEST_REPORT.md).

## Development Roadmap

- [x] Project planning
- [x] React and Express foundation
- [x] Centralized error handling
- [x] Environment configuration validation
- [x] Initial security review and corrections
- [x] MongoDB integration and data models (Stage 2)
- [x] Secure authentication API (Stage 3)
- [x] Application management
- [x] Deadline tracking and stage history
- [x] Dashboard API
- [x] Automated backend testing (Stage 6)
- [x] Dashboard, application list and board implementation
- [x] Frontend integration with existing API
- [x] Production build and owner browser review
- [x] Single-origin production hosting and local production smoke verification (Stages 9 and 10)
- [x] Live Render deployment, public repository and final documentation

## Developer

**Divya Sree V**

Computer Science and Engineering — Artificial Intelligence and Machine Learning

KPR Institute of Engineering and Technology

Developed as a Software Developer Intern assessment project, emphasizing functionality, maintainability, security, responsible AI usage and independent verification.
