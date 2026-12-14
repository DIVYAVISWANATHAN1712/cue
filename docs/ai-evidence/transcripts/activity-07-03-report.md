<!--
DRAFT, WRITTEN BEFORE STAGING.
This is CodeZero's Stage 6 acceptance report as drafted before the files were staged. Results of
staging and of the hygiene checks (git diff --cached --check, the file allowlist, the ignored
environment file, server/tests/staging.mjs) were produced after this file was written. They are
reported in the chat message and are not recorded here. Nothing below is a transcript.
-->

# Stage 6 acceptance report (draft)

Date: 14 December 2026. Baseline commit: d9c8b49.

## 1. Test results

| Item | Result | Source |
|---|---|---|
| Full suite | 7/7 suites, 27/27 tests, five successful runs | Executed by the developer |
| `--detectOpenHandles` run 1 | 7/7 suites, 27/27 tests, 29.510 s, normal exit, no open handles, only the native-ESM warning | Executed by the developer |
| `--detectOpenHandles` run 2 | 7/7 suites, 27/27 tests, 17.188 s, normal exit, no open handles, only the native-ESM warning | Executed by the developer |
| Coverage | Statements 81.98 %, branches 75.69 %, functions 94.11 %, lines 81.98 % | Executed by the developer. CodeZero confirmed the figures in `coverage-summary.json` |

CodeZero did not rerun the suite. The test files' last-modified times precede the recorded
coverage output and nothing under `server/src` changed.

## 2. Coverage review

No test was added to raise a percentage. Statements and lines are identical and equal the physical
line count of each file, so the figures include blank and comment lines and are indicative only.

Full coverage: application service, dashboard service, both controllers, validators, cookies and
all route files.

Gaps left for later: `server.js` and `config/database.js` (0 %), `config/env.js` failure paths
(22.44 % branches), `GET /api/health` and the unknown-route 404, `errorHandler.js` 4xx branches
(45.83 %), and expiry and malformed-token branches in `tokens.js` (63.63 %).

## 3. Database cleanup

Independent read-only check by CodeZero, counts only, explicit loopback URIs, `server/.env` not
read. `cue_test` and `cue` each held 0 users, 0 applications, 0 synthetic users, 0 test-named
applications and 0 orphaned applications.

## 4. Real versus simulated

Real: HTTP through Supertest, MongoDB, bcrypt, concurrent writers and both 100-entry caps.
Simulated and labelled as such in the suite: a database failure returning a generic 500, five
consecutive guard misses returning 409, and rate-limit outcomes in isolated Express fixtures.

## 5. Dependencies

`jest` ^30.5.2 and `supertest` ^7.3.2 added as development dependencies, plus the `test` and
`test:coverage` scripts. In `package-lock.json` the 109 existing entries are unchanged and the 325
added entries are all development-only. Production dependencies are identical.

## 6. Documentation and evidence

Updated: `README.md`, `docs/CODE0_USAGE.md`. Created: `docs/TEST_REPORT.md`,
`docs/ai-evidence/activity-07-automated-testing.md` and the three files in
`docs/ai-evidence/transcripts/` with the `activity-07-` prefix. The original Stage 6 request is not
available and was not reconstructed.

## 7. Limitations

- Backend only. Atlas, TLS, a reverse proxy, real HTTPS and browsers are untested.
- The suite is serial and shares `cue_test`.
- Jest's native ES-module mode is experimental and prints a warning.
- The suite is smaller than the 342-check Stage 4/5 verification script and does not replace it.
- Passing the suite does not establish that the application is secure or production-ready.

## 8. Boundaries

No commit, no push, no dependency upgrade, no frontend change, no sandbox weakening. The developer
reviews the staged change and decides whether to commit.
