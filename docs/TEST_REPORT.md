# Backend test report — Stage 6

This report describes the permanent automated backend suite, what it proves, what it does not, and the results that were actually observed. It does not claim the application is fully secure or production-ready.

## 1. What exists

| Item | Value |
|---|---|
| Runner | Jest 30.5.2 with native ES modules (`--experimental-vm-modules`) |
| HTTP client | Supertest 7.3.2 against the exported Express app (no fixed listener) |
| Suites / tests | 7 suites, 27 tests, run serially (`--runInBand`) |
| Database | Real local MongoDB at `127.0.0.1:27017`, database `cue_test` only |
| Coverage | V8 provider over `server/src/**/*.js`, including files no test loads |
| Added dependencies | `jest` and `supertest`, as development dependencies only |

Files: `server/jest.config.js`, and in `server/tests/` the helpers `environment.js`, `database.js`, `fixtures.js` and the suites below.

## 2. How to run

Prerequisites: Node.js 22, installed server dependencies, and MongoDB listening on `127.0.0.1:27017`. No `.env` is needed or read.

```powershell
cd server
npm test                  # all suites
npm run test:coverage     # all suites with a coverage table
npm test -- --detectOpenHandles
```

The suite creates and removes its own synthetic users and applications in `cue_test` and builds the required indexes there. Do not write to the development `cue` database while it runs: each database-backed suite compares read-only `cue` document counts before and after and fails if they differ.

## 3. Safeguards

- `tests/environment.js` runs before any application module (Jest `setupFiles`). It sets `NODE_ENV=test`, the exact target `mongodb://127.0.0.1:27017/cue_test`, and fresh random synthetic JWT and CSRF secrets for every run. The application's own rules then keep dotenv disabled in test mode.
- `tests/database.js` refuses to write unless the mode is `test`, the URI is exactly the target, and the live connection is named `cue_test` on `127.0.0.1:27017` and connected. `isolation.test.js` proves that a changed name, extra option, other host, other mode or wrong live connection is rejected.
- Automatic collection creation and indexing are disabled; indexes are created explicitly, only after those checks.
- Every identity is unique per run (`cue6-<uuid>@example.com`). After each test, cleanup deletes applications by the owner ids of that run's users, then those users, and re-counts through a second, independent connection that must find zero.
- Mocks are restored after every test. Nothing starts a fixed port.

## 4. Coverage of behaviour

| Suite | Tests | Real or simulated |
|---|---:|---|
| `isolation.test.js` | 2 | Real database: guard rejections, run-owned cleanup |
| `auth.test.js` | 3 | Real HTTP and MongoDB: registration, normalization, validation, duplicate, password privacy, login, identical failure responses, `/me`, logout and cleared cookies |
| `http.test.js` | 5 | Real HTTP: cookie flags, invalid and expired synthetic sessions, CSRF, Origin and Referer, malformed and oversized JSON. **Simulated:** a database failure returning a generic 500 |
| `limits.test.js` | 3 | Real limiter middleware in isolated Express apps with **synthetic** downstream outcomes and forwarded headers; no database and no bcrypt |
| `applications.test.js` | 5 | Real HTTP and MongoDB: CRUD, authorization and uniform 404s, strict inputs, protected fields, literal search, filters, ordering, paging, empty results |
| `workflow.test.js` | 5 | Real MongoDB: notes, initial history, skipped, repeated and corrected stages, real concurrent writers, both 100-entry caps. **Simulated:** five guard misses returning 409 |
| `deadlines.test.js` | 4 | Real MongoDB: classification against filters at fixed instants around now and 72 hours, overdue edits, rejection of past deadlines, terminal stages, dashboard totals and bounded lists |

Concurrency tests assert the invariants, not that every writer succeeds: each accepted transition has the right `previousStage`, the accepted set equals the history, and refused writers get the documented 409. The caps are checked with three simultaneous writers against a record holding 99 entries.

## 5. Results

All runs below were executed by the developer in their own terminal, not by CodeZero. CodeZero recorded them and did not rerun the suite in this continuation. The test files' last-modified times (13 December, 15:50 to 15:59) precede the recorded coverage output (16:02), and `git status` shows no change under `server/src`, so no fresh verification was required.

| Run | Suites | Tests | Duration |
|---|---|---|---:|
| Normal (recorded in the earlier session) | 7/7 | 27/27 | 18.186 s |
| With coverage (recorded in the earlier session) | 7/7 | 27/27 | 25.844 s |
| Repeat (recorded in the earlier session) | 7/7 | 27/27 | 16.819 s |
| `--detectOpenHandles`, run 1 | 7/7 | 27/27 | 29.510 s |
| `--detectOpenHandles`, run 2 | 7/7 | 27/27 | 17.188 s |

That is five successful full-suite runs. Both open-handle runs exited normally, reported no open handles, and showed only Node's experimental-ESM warning. Durations are dominated by bcrypt (work factor 12) in account creation.

### Coverage

CodeZero read `server/coverage/coverage-summary.json` independently and confirmed the developer's figures.

| Metric | Covered / total | Percent |
|---|---:|---:|
| Statements | 1702 / 2076 | 81.98 % |
| Branches | 246 / 325 | 75.69 % |
| Functions | 80 / 85 | 94.11 % |
| Lines | 1702 / 2076 | 81.98 % |

**Read these with care.** The V8 provider reports statements and lines identically, and each file's total equals its physical line count, so the percentages include blank and comment lines. Treat them as indicative; branches and functions are the better signals. No coverage threshold is enforced. These are the Stage 6 figures. The run after the Stages 9 and 10 source changes is recorded under [Stages 9 and 10](#stages-9-and-10).

Fully covered (lines, functions and branches all 100 %): the application service, dashboard service, application controller, dashboard controller, application validators, the validation middleware, the cookie utilities and the three route files.

### Known gaps

- `server.js` (0 %) and `config/database.js` (0 %): process startup, shutdown and the database wrapper are never loaded by the suite, which uses its own guarded connection.
- `config/env.js` (72.52 % lines, 22.44 % branches): the invalid-configuration paths were only exercised by earlier temporary scripts.
- `GET /api/health` and the unknown-route 404 handler are not asserted by the permanent suite (they were verified manually and by earlier temporary scripts).
- `middleware/errorHandler.js` (45.83 % branches): the 415, charset and generic 4xx classifications.
- `utils/tokens.js` (63.63 % branches): expiry and malformed CSRF token branches. `models/User.js`: the serialization transform is not called directly.

No tests were added only to raise a percentage. Closing the health, 404, environment and error-handler gaps is the recommended next step.

## 6. Independent cleanup verification

After the runs, CodeZero queried both databases read-only through explicit loopback URIs (no `.env`), counting documents only:

| Database | Users | Applications | Synthetic users | Test-named applications | Orphaned applications |
|---|---:|---:|---:|---:|---:|
| `cue_test` | 0 | 0 | 0 | 0 | 0 |
| `cue` | 0 | 0 | 0 | 0 | 0 |

The development database was not written to by the suite.

## 7. Dependency changes

`server/package.json` adds the `test` and `test:coverage` scripts and the development dependencies `jest` and `supertest` only. A field-by-field comparison of `package-lock.json` against the previous commit found all 109 existing package entries unchanged (version, resolved URL, integrity and flags), 325 packages added and every one flagged as development-only, and identical production dependencies.

## 8. Defects

No production source file was changed during Stage 6 (`git status` shows changes only to `package.json`, `package-lock.json`, `jest.config.js` and `tests/`), and no implementation defect is recorded in the information available. Defects, if any, that the earlier session found and fixed inside the new test files are not itemized in the available record.

## 9. Limitations

- The Jest suite covers the backend only. The frontend has separate Node contract and integration checks (see Stages 9 and 10), not Jest tests.
- It runs against one local MongoDB instance. Atlas, TLS, a reverse proxy, real HTTPS and browsers are untested.
- HTTP-level tests use the real clock, so exact deadline boundaries are checked with fixed instants against the MongoDB filters instead.
- Rate-limit behaviour is checked with synthetic outcomes, not with real login attempts.
- Concurrency tests show that invariants hold for the interleavings that occurred. Simulated guard misses and simulated database errors cannot prove database atomicity.
- The suite must run serially against the shared `cue_test` database, and an external write to `cue` during a run can fail the count comparison.
- Node's native ES-module support in Jest is still experimental and prints a warning.
- Passing these tests does not establish that the application is free of vulnerabilities.

## Stages 9 and 10

Local runtime: Node 22.16.0 and npm 10.9.2. The deployment pin in `.node-version` is Node 22.24.0, which has not been run locally. Each result below is labelled with who produced it. CodeZero did not rerun the owner's checks in this continuation.

### Owner-executed results (14 December 2026)

The owner ran these in their own terminal and reported the outcomes. The exact command lines were not supplied; the intended commands are listed in [Activity 09](ai-evidence/activity-09-production-readiness.md).

| Check | Result |
|---|---|
| Backend Jest suite | 7/7 suites, 27/27 tests, 16.217 s |
| Backend Jest suite with coverage | 7/7 suites, 27/27 tests, 15.682 s |
| Fresh client production build | Vite 8.4.2, 4,650 modules transformed in 1.58 s. JavaScript 379.14 KB (gzip 120.85 KB). CSS 22.67 KB (gzip 6.13 KB) |
| Production smoke harness, two consecutive runs against the fresh bundle | 116 checks passed in each run. Independent synthetic cleanup verified in both |

CodeZero cross-checked two figures against files on disk. `server/coverage/coverage-summary.json` (written 14 December, 09:26) matches the coverage totals below, and the built bundles in `client/dist/assets` are 379,144 bytes (JavaScript) and 22,670 bytes (CSS), which matches the reported sizes. Durations, gzip sizes and the smoke results were not independently re-measured.

### Jest coverage

| Metric | Covered / total | This run | Stage 6 run |
|---|---:|---:|---:|
| Statements | 1731 / 2140 | 80.88 % | 81.98 % |
| Branches | 247 / 328 | 75.30 % | 75.69 % |
| Functions | 80 / 87 | 91.95 % | 94.11 % |
| Lines | 1731 / 2140 | 80.88 % | 81.98 % |

The V8 caveat from section 5 still applies: statements and lines are identical and include blank and comment lines, so treat the percentages as indicative. No threshold is enforced.

The figures fell because of new code that the Jest suite does not exercise, not because tests were lost: the same 27 tests ran, and no Jest test was added for the Stages 9 and 10 server changes. `server/src/middleware/frontend.js` is new. Under Jest 10 of its 43 lines run (the ones that execute when the module is imported) and neither of its two functions is called, so the function count moved from 80 of 85 to 80 of 87. `app.js` is at 82 of 89 lines and 2 of 4 branches, and `server.js` is still 0 of 121 lines, because Jest runs with `NODE_ENV=test` and never takes the production-only paths.

### Jest coverage versus production smoke verification

These are separate kinds of evidence. Do not add them together or compare them as percentages.

- **Jest coverage** measures how much of `server/src` the 27 Jest tests execute, with the application in test mode.
- **Production smoke verification** is `server/verification/production-smoke.mjs`, a stand-alone script outside Jest. It loads the application with `NODE_ENV=production` and synthetic configuration, serves it from an ephemeral loopback listener against `cue_test` and counts passed checks (116). It covers the React shell and seven deep links, the production Content-Security-Policy and related headers, asset caching, 404 responses for missing assets and unknown routes, JSON API responses and cookie attributes, the CSRF and foreign-origin refusals, and a cycle of register, logout, login, create, read, update, dashboard and delete with independent cleanup. It produces no coverage percentage, and nothing it executes is counted in the Jest figures.
- The production-only code in `frontend.js` and `app.js` is therefore checked by the smoke harness and not by Jest coverage. The `0.0.0.0` binding in `server.js` is checked by neither: the harness listens on an ephemeral loopback port and bypasses the startup entry point.

### Dependency audits (owner-executed)

| Audit | Result |
|---|---|
| Backend, full | 18 moderate vulnerabilities in the Jest development dependency chain, involving `glob` and `minimatch` |
| Backend, production only | 0 vulnerabilities |
| Frontend, full | 0 vulnerabilities |
| Frontend, production only | 0 vulnerabilities |

Advisory identifiers reported with the backend findings: GHSA-3g3m-2fjr-6pw4, GHSA-qxr8-q827-836c, GHSA-c6wh-w8c3-cv3g, GHSA-g3hv-75wg-m249 and GHSA-c859-jr93-m5j4.

**Known maintenance limitation.** The remediation that `npm audit fix --force` proposes changes the Jest version, so it was not applied. The tested versions (Jest 30.5.2 and Supertest 7.3.2, with the lockfile unchanged) are retained, and no upgrade, installation or forced fix was performed. The findings are in development tooling only: the production-only audit is clean, and the documented Render build installs the server with `--omit=dev`. Jest still runs on developer machines. Revisit the chain when a Jest release resolves it without breaking the suite, and rerun the full suite and all four audits after any change.

### Earlier agent-executed checks

Run by Code-Zero (Codex) earlier in this stage, from the repository root.

| Check | Observed outcome |
|---|---|
| `npm.cmd --prefix client run lint` | Exit 0 |
| `node --test client/verification/contracts.test.mjs` | 6 passed including 28 color tokens and failed identity refresh |
| `node client/verification/integration.mjs` | 18 passed, synthetic cleanup verified |
| `node server/verification/production-smoke.mjs` | 116 passed on the build that existed then. Superseded by the owner's two runs against the fresh bundle above |

The lint, contract and integration checks were not part of the owner's reported runs.

### Smoke harness design

The smoke runner imports the production Express app from a directory guarded against dotenv files. It supplies synthetic environment configuration with an unused TLS URI, bypasses the normal startup entry point only in the harness and connects directly to guarded local cue_test. The production database validator is unchanged. Secure cookie flags are checked before explicit replay over loopback. No automatic browser policy, real TLS, external proxy, production database, index bootstrap or signal delivery is established by this test.

### Not verified

- **Live Render HTTPS.** Redirects, HSTS in effect, real `Secure` cookie delivery and the Content-Security-Policy in a real browser have not been checked. The smoke harness inspects cookie flags and replays cookies over loopback; it does not establish browser or TLS behaviour.
- **Reverse-proxy behaviour.** Proxy trust is deliberately off and rate-limit identity behind Render has not been observed.
- **MongoDB Atlas connectivity.** TLS, the SRV URI, database user privileges, index creation and the access list have not been exercised. All database runs used local MongoDB and `cue_test`.
- **The Render build as a whole, on Linux and Node 22.24.0.** The Render build command was accidentally entered in Windows PowerShell, which rejected the `&&` separators before any step ran. That is a shell compatibility issue, not a build failure. The command is unchanged in [the deployment guide](DEPLOYMENT.md#build-command-and-shell-compatibility). Only its client build step has an equivalent local result, the owner's successful Vite build above.
- **Startup and signal handling in the deployed process**, and any browser automation. The checklist below is still manual.

### Manual browser checklist

The owner approved the earlier Stages 7–8 client. Browser automation was unavailable for this pass. On the rebuilt service, check mobile and desktop navigation, direct refresh, keyboard focus and dialogs, form errors, login persistence, switching accounts between tabs, timeout and logout. Check empty states, duplicate submits, search, paging, board moves, stage corrections, notes, local deadline display and dashboard updates. Inspect CSP violations and asset caching in developer tools. Use only synthetic accounts.


## Production deployment verification — 14 December 2026 (post-local test addendum)

This section supersedes only the previously outstanding **deployment-related facts**, not the historical observations or local test results above.

| Verification | Observed outcome | Evidence type |
|---|---|---|
| Render Linux installation and Vite production build | Passed with Node.js 22.24.0 from `.node-version` | Render build log |
| MongoDB Atlas production connection | `MongoDB connected.` | Render runtime log |
| MongoDB indexes | `MongoDB indexes ready.` | Render runtime log |
| Backend startup | `Cue API running on http://localhost:10000` | Render runtime log |
| Web deployment | `dep-dcfnkdvf3r2c739gi3c0` reached `live` | Render deploy API |
| Public endpoint | Render assigned `https://cue-epc6.onrender.com` | Render service metadata |
| Manual browser check | Developer reported the deployed app working | Owner feedback, not a written per-case test matrix |
| Atlas network policy | Added only `74.220.52.0/24` and `74.220.60.0/24` for Singapore egress | Atlas access-list inspection |

The first attempt failed because the required environment variables had not been populated at the time it started. The second built successfully but could not initially reach Atlas because the Render outbound CIDR blocks were not in Atlas's allowed network list. After those two ranges were added, the third deploy reached `live` and logged a successful database connection and index initialization. The failures are retained here as troubleshooting evidence, not counted as passing tests.

**Still not independently verified:** actual HTTP response headers (including HSTS/CSP), same-origin CSRF/authentication behavior under automated browser testing, multiple-client reverse-proxy rate-limit isolation, complete mobile/device coverage, accessibility keyboard audit and graceful shutdown while requests are active. Informal owner approval does not establish those properties.

Production service URL: https://cue-epc6.onrender.com. See [DEPLOYMENT.md](DEPLOYMENT.md) and [SUBMISSION.md](SUBMISSION.md). **Seven developer-captured screenshots are now committed:** [product and CodeZero gallery](screenshots/README.md). The screenshots do not replace formal browser automation.
