# Activity 05 — AI-Assisted Authentication and Security

This is a curated summary. Original prompts and reports are preserved separately and labelled in section 3. Nothing in this document is an original transcript.

## 1. Activity Information

- Project: Cue — Placement and Internship Application Tracker
- Date: 13 December 2026
- Development Stage: Stage 3 — Authentication and security
- Baseline commit: 87b8898 (Stage 2: MongoDB integration and data models)
- AI Tool: CodeZero
- AI Provider: Claude
- Model Displayed: Sonnet 5.5
- Workflow: plan submitted, reviewed and refined by the developer, approved in the CodeZero panel, executed task by task, then verified
- Duration, token usage and tool-operation counts: not recorded for this activity

## 2. Objective

Implement the backend authentication module: registration, login, logout, current-user lookup and CSRF token issuance, using bcrypt password hashing, JWT sessions in HTTP-only cookies, signed double-submit CSRF protection and rate limiting, with minimal dependencies.

Out of scope: application CRUD, the frontend, MongoDB Atlas, and Git commits. The complete task text is preserved verbatim (see section 3).

## 3. Preserved Evidence

| File | Kind | Content |
|---|---|---|
| [transcripts/activity-05-01-original-task-prompt.md](transcripts/activity-05-01-original-task-prompt.md) | **Verbatim** | The developer's original Stage 3 task prompt |
| [transcripts/activity-05-02-plan-messages.md](transcripts/activity-05-02-plan-messages.md) | **Verbatim** | CodeZero's two messages after submitting the plan (original and revised) |
| [transcripts/activity-05-03-review-refinements-prompt.md](transcripts/activity-05-03-review-refinements-prompt.md) | **Verbatim** | The developer's review with five refinements |
| [transcripts/activity-05-04-approved-plan.md](transcripts/activity-05-04-approved-plan.md) | **Exact file copy** | The plan document approved in the panel (byte-identical to the file CodeZero wrote) |
| [transcripts/activity-05-05-implementation-report.md](transcripts/activity-05-05-implementation-report.md) | **Verbatim** | CodeZero's final implementation report |
| This file | **Curated summary** | Everything else below |

The verbatim files were reproduced from the conversation as it was available to CodeZero on 13 December 2026. Only an explanatory comment and separator rules were added to them. The files are numbered in conversation order.

### Not available, and not reconstructed

- The text of the first plan submission. The plan file was edited in place to add the "Revision after review" section, so the approved plan is preserved but the pre-review version is not a separate file. Its content differs only by the five refinements listed in section 6.
- The complete raw output of the verification script. Only the filtered output (all non-passing lines plus the summary) was shown during the run. Excerpts are quoted in section 9 and labelled.
- Intermediate tool-call logs, internal task-tracking records and CodeZero's internal notes. These are not repository evidence and are not included.
- Earlier activities' original transcripts (Activities 01 to 04) are outside this activity's scope.

## 4. Plan and Architectural Decisions

CodeZero inspected the existing source and submitted an eight-task plan covering dependencies, secret validation, token and cookie utilities, validation and service, middleware, routes and wiring, documentation and verification. The approved decisions were:

- bcrypt work factor 12; passwords of 12 characters to 72 bytes; never trimmed or truncated.
- HS256 JWT with `sub`, `jti`, `iat`, `exp`, fixed issuer and audience, in an HTTP-only, `SameSite=Strict` cookie limited to `/api`, with a fixed 24-hour lifetime.
- Signed double-submit CSRF tokens bound to the JWT session id, with a signed pre-authentication context, plus an `Origin` check (Referer only as a fallback) on every unsafe method under `/api`.
- Rate limits: registration 10 per hour per address; login 10 failed attempts per 15 minutes per address and email, and 50 per address. No `trust proxy`.
- No server-side session store or token blacklist.
- CSRF protection applied once for all of `/api`, so future routes are protected by default.

## 5. Developer Review: Five Refinements

The developer reviewed the plan and required these refinements before approval (full wording in `transcripts/activity-05-03-review-refinements-prompt.md`):

1. IPv6-safe key generation for custom rate-limit keys.
2. Secret validation by decoded byte length, rejecting malformed encodings and identical bytes across encodings, with documentation that format checks cannot prove randomness.
3. Recovery from expired, malformed or tampered sessions through `GET /api/auth/csrf`.
4. Documentation that the frontend retries only an explicit CSRF rejection, once, and never retries other 403s or uncertain mutations.
5. Credential and missing-user failures kept distinct from database failures, which must become safe 500 responses.

## 6. Implementation Summary

### Files created (under `server/src/` unless noted)

- `controllers/authController.js`
- `services/authService.js`
- `routes/authRoutes.js`
- `validators/authValidators.js`
- `middleware/authenticate.js`, `middleware/csrf.js`, `middleware/rateLimiter.js`, `middleware/validate.js`
- `utils/tokens.js`, `utils/cookies.js`
- `docs/AUTHENTICATION.md` (repository root)

### Files modified

- `server/src/app.js` (cookie parsing, CSRF protection, authentication routes)
- `server/src/config/env.js` (JWT and CSRF secret validation, fixed session lifetime)
- `server/src/models/User.js` (one line: `EMAIL_PATTERN` is exported)
- `server/.env.example` (secret placeholders and generation instructions)
- `server/package.json` and `server/package-lock.json`

Documentation updated after implementation: `README.md`, `docs/CODE0_USAGE.md` and `docs/AUTHENTICATION.md`.

### Dependencies added

| Package | Version |
|---|---|
| bcrypt | 6.0.0 |
| jsonwebtoken | 9.0.3 |
| cookie-parser | 1.4.7 |
| express-rate-limit | 8.7.6 |

Installed against Node.js v22.16.0 and Express 5.3.0. `npm install` reported 0 vulnerabilities. CSRF tokens use Node's built-in `crypto` module.

## 7. Defects Discovered and Corrected

| Item | Kind | Correction |
|---|---|---|
| The default import of express-rate-limit is deprecated and printed a warning | Implementation defect | Replaced with the named `rateLimit` export |
| A wrong-type email reported "Email is required." | Implementation defect (message accuracy) | Validators now distinguish a missing field from a wrong type |
| A 64-character string with one `g` was accepted as a secret | Incorrect verification expectation | The string is valid base64url, so acceptance is correct; the test was fixed |
| `docs/AUTHENTICATION.md` said response times "do not reveal" whether an account exists | Documentation overclaim, found during this documentation review | Reworded: timing differences are reduced but not proven removed |

The verification run itself did not uncover any further implementation defect.

## 8. Verification Method

Verification used temporary scripts stored outside the repository, in the CodeZero plans folder: `cue-stage3-verify.mjs` and `cue-stage3-helpers.mjs`. They are not part of the commit, so the results cannot be reproduced from the repository alone. They are not a permanent automated test suite. The permanent Jest and Supertest suite remains planned for Stage 6.

Declared commands run by CodeZero (from the repository root):

1. `npm --prefix server install bcrypt jsonwebtoken cookie-parser express-rate-limit`
2. `npm --prefix server ls bcrypt jsonwebtoken cookie-parser express-rate-limit --depth=0`
3. `node "C:\Users\DIVYA V\.code0\plans\cue-stage3-verify.mjs"`
4. `git status --short`

CodeZero also ran syntax checks and small ad-hoc probes during implementation. They are not separately logged.

The script started the real `app.js` in child processes and used real HTTP requests, real bcrypt and the isolated local `cue_test` database, with freshly generated synthetic secrets and test credentials. `server/.env`, Atlas and the development `cue` database were not used.

## 9. Verification Results

| Run | Result |
|---|---|
| First run of the temporary implementation checks | 276 passed, 1 failed (an incorrect expectation) |
| Final runs of the temporary implementation checks | 278 passed, 0 failed, run twice |
| Live acceptance checks on the running backend | 18 passed, 0 failed |

The checks covered registration, login, logout, current-user lookup, input validation and the password byte limit, duplicate and concurrent registration, equivalent login failures, a JWT rejection matrix (tampered, expired, wrong algorithm, issuer, audience and subject, deleted user), a CSRF and Origin matrix, recovery from stale sessions, simulated database failures, rate limiting with standard headers and a spoofed `X-Forwarded-For`, IPv6 key unit tests, cookie attributes by environment, secret validation, the PowerShell generation command against a temporary `.env`, and scans of every response and process output for secrets.

Synthetic users were removed by each probe, and an independent query of `cue_test` found none remaining. The development `cue` database user count was unchanged.

### Executed, simulated and untested

- **Executed:** the real application, real bcrypt, the real local `cue_test` database and real HTTP over the loopback interface.
- **Simulated:** the duplicate-key (error 11000) branch of a registration race, because the existence pre-check was bypassed in-process; and the production cookie attributes, which were checked over plain HTTP.
- **Untested:** real HTTPS or TLS and Secure-cookie behaviour in a browser; browser cookie and SameSite handling; a reverse proxy and `trust proxy`; a real IPv6 socket (only the key function was unit-tested); multi-process or restarted rate-limit stores; MongoDB Atlas; the PowerShell command in PowerShell 7 (Windows PowerShell 5.1 was used); and the real `server/.env`.

### Timing measurement

In the temporary script, median login times were 251 ms for a wrong password and 249 ms for an unknown email, with both including a cost-12 bcrypt comparison. This is a limited local measurement and does not prove complete resistance to timing side channels.

### Output excerpts (verbatim, filtered)

First run, failing line and summary:

```
FAIL  env rejects: hex with a non-hex character  -- was ACCEPTED
=== SUMMARY: 276 passed, 1 failed ===
FAILED:
 - env rejects: hex with a non-hex character
```

Final run, summary:

```
=== SUMMARY: 278 passed, 0 failed ===
EXECUTED: real app.js, real bcrypt, real local MongoDB database cue_test, real HTTP requests over loopback.
SIMULATED: unique-index race handling (pre-check bypassed in-process); production cookie attributes (production configuration, but plain HTTP on loopback).
NOT TESTED: real HTTPS/TLS and Secure-cookie behaviour in a browser; any browser cookie handling or SameSite enforcement; a reverse proxy and trust proxy configuration; multi-process or restarted rate-limit stores; Atlas; token revocation (not implemented); the real server/.env.
```

## 10. Developer-Confirmed Environment Setup

The developer stated that the JWT and CSRF secrets were generated locally with the documented PowerShell command, that the backend was restarted, and that it started successfully. This was reported by the developer. CodeZero did not read or modify `server/.env` and did not observe the generation itself.

## 11. Live Acceptance Results

After the developer's restart, CodeZero ran read-only HTTP requests against the running backend on port 5000. Cookie and token values were not printed.

| Check | Result |
|---|---|
| `GET /api/health` returned 200 with the unchanged contract | Passed |
| `GET /api/auth/me` without a session returned 401 `UNAUTHENTICATED` | Passed |
| `GET /api/auth/csrf` returned 200 with only `csrfToken` in `data` | Passed |
| CSRF cookie: name `cue_csrf`, HttpOnly, SameSite=Strict, Path=/api, Max-Age 3600, no Domain, not Secure in development | Passed |
| An anonymous visitor receives only the CSRF cookie (no session cookie) | Passed |
| An unknown GET API route returned 404 `NOT_FOUND` in the JSON contract | Passed |
| `Cache-Control: no-store` on the health, auth and 404 responses | Passed |
| The configured frontend origin is allowed with credentials; a foreign origin is never echoed | Passed |
| No JWT-shaped value, bcrypt hash, secret-shaped hex string, secret name, `mongodb://` text or stack trace in any response | Passed |

Total: 18 passed, 0 failed. One backend process (listening on the dual-stack wildcard address, port 5000) was identified and no duplicate instance was found. The Vite development server was seen listening on port 5173, but no frontend integration was tested.

No mutating requests were made against the running backend, and no account was created in the development database.

## 12. Remaining Limitations

- Stateless JWT logout does not revoke a stolen token, which stays valid until it expires.
- Rate limiting is in-memory and single-process.
- Registration reveals whether an email address is already registered.
- Real HTTPS, reverse-proxy behaviour and real IPv6 sockets are untested.
- Atlas production authentication is untested.
- Browser authentication integration is pending.
- Formatting checks cannot prove that a secret is random.
- The backend listens on all network interfaces. Its binding should be reviewed before production deployment.
- Unsafe requests to unknown API paths return 403 until they carry a valid CSRF token.
- No permanent automated test suite exists yet.
- The project is not represented as fully secure or production-ready.

## 13. Human Review and Approval Boundaries

- The plan was reviewed by the developer, who required five refinements before approving it in the CodeZero panel. CodeZero could not approve its own plan.
- The developer generated the secrets locally and restarted the backend. CodeZero did not read or modify `server/.env`.
- CodeZero did not create Git commits and did not push. Staging and the commit are decided and executed by the developer.
- The developer remains responsible for reviewing the staged changes and accepting or rejecting this record.

## 14. Evidence Integrity

The verbatim transcripts and the plan copy were not edited beyond the labelling described in section 3. The summaries and excerpts above were written by CodeZero from the actual command output. No timestamp, test result, screenshot or developer verification has been invented. Where evidence is unavailable, that is stated rather than reconstructed.
