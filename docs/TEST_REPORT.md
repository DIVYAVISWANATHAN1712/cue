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

**Read these with care.** The V8 provider reports statements and lines identically, and each file's total equals its physical line count, so the percentages include blank and comment lines. Treat them as indicative; branches and functions are the better signals. No coverage threshold is enforced.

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

- The suite covers the backend only. The frontend is untested.
- It runs against one local MongoDB instance. Atlas, TLS, a reverse proxy, real HTTPS and browsers are untested.
- HTTP-level tests use the real clock, so exact deadline boundaries are checked with fixed instants against the MongoDB filters instead.
- Rate-limit behaviour is checked with synthetic outcomes, not with real login attempts.
- Concurrency tests show that invariants hold for the interleavings that occurred. Simulated guard misses and simulated database errors cannot prove database atomicity.
- The suite must run serially against the shared `cue_test` database, and an external write to `cue` during a run can fail the count comparison.
- Node's native ES-module support in Jest is still experimental and prints a warning.
- Passing these tests does not establish that the application is free of vulnerabilities.
