# Activity 07 — Automated backend testing

This is a curated summary. The records it relies on are listed in section 2 and labelled as exact copies, verbatim text or drafts.

## 1. Activity information

- Project: Cue — Placement and Internship Application Tracker
- Development stage: Stage 6 — Permanent automated backend tests
- Baseline commit: d9c8b49 (Stages 4 and 5: application management and dashboard)
- Tool: CodeZero. Part of the work ran with the Codex provider and the rest with Claude (Sonnet 5.5 displayed), see section 3.
- Duration, token usage and tool-operation counts: not available for this activity.

## 2. Records

| File | Kind | Content |
|---|---|---|
| [transcripts/activity-07-01-prompt.md](transcripts/activity-07-01-prompt.md) | Verbatim, partial | The developer's resume instruction for the second half of the work, plus a note that the original Stage 6 request is unavailable |
| [transcripts/activity-07-02-plan.md](transcripts/activity-07-02-plan.md) | Exact file copy | The Stage 6 plan approved in the CodeZero panel |
| [transcripts/activity-07-03-report.md](transcripts/activity-07-03-report.md) | Draft written before staging | CodeZero's acceptance report. The staging and hygiene results were produced after the file was written and appear only in the chat message |
| [../TEST_REPORT.md](../TEST_REPORT.md) | Report | Results, safeguards, coverage, gaps and limitations |

### Not available, and not reconstructed

- The original Stage 6 request. The session was handed from the Codex provider to Claude and only fragments of the earlier conversation reached this continuation.
- The earlier session's own messages and tool output. Only a continuity summary was available. The three earlier run durations and the earlier coverage assessment in this record come from that summary and are labelled as such.
- Duration, token and tool-call counts.
- The identity of the plan's author, which the available record does not state.

## 3. Attribution

The developer specified and approved Stage 6 in CodeZero and executed every test run in their own terminal. The plan, the Jest and Supertest configuration, the database guard and fixtures, and the authentication, HTTP-safeguard, application, workflow and deadline suites (tasks 1 to 4) were produced in an earlier session in which Code-Zero ran on the Codex provider. That session stopped at a CodeZero usage limit reported in the transcript.

Code-Zero powered by Claude continued from task 5 on the developer's instruction. It did the coverage review, an independent read-only database cleanup check, the dependency and isolation review, the documentation, this evidence and the staging checks. It created no test, changed no production source and installed nothing.

## 4. What was built

- `server/jest.config.js`, three helpers and seven suites with 27 tests in `server/tests/`.
- `test` and `test:coverage` scripts, and `jest` 30.5.2 and `supertest` 7.3.2 as development dependencies only.
- `server/tests/staging.mjs`, a read-only script that checks the staged paths, credential patterns, ignored environment files, generated-file exclusions and dependency changes.
- No production source file was changed (`git status` shows no change under `server/src`).

## 5. Results

| Item | Result | Source |
|---|---|---|
| Full suite | 7/7 suites, 27/27 tests, five successful runs | Executed by the developer |
| `--detectOpenHandles` | Two runs, 29.510 s and 17.188 s, normal exit, no open handles, only the native-ESM warning | Executed by the developer |
| Coverage | Statements 81.98 %, branches 75.69 %, functions 94.11 %, lines 81.98 % | Executed by the developer, confirmed by CodeZero from `coverage-summary.json` |
| Cleanup | `cue_test` and `cue`: 0 users, 0 applications, 0 synthetic users, 0 test-named applications, 0 orphans | Read-only query by CodeZero |
| Lockfile | 109 existing entries unchanged, 325 added all development-only, production dependencies identical | Field-by-field comparison by CodeZero |

The three earlier runs (18.186 s, 25.844 s with coverage, 16.819 s) are recorded in the continuity summary as developer-executed. CodeZero did not rerun the suite, because the test files' last-modified times precede the recorded coverage output and nothing under `server/src` changed.

**Coverage caveat.** The V8 provider reports lines and statements identically, and each file's total equals its physical line count, so the percentages include blank and comment lines. They are indicative only, and no threshold is enforced.

**Real versus simulated.** Real: HTTP through Supertest, MongoDB, bcrypt, concurrent writers and both 100-entry caps. Simulated and labelled as such: a database failure returning a generic 500, five consecutive guard misses returning 409, and rate-limit outcomes in isolated Express fixtures. Simulations cannot prove database atomicity.

## 6. Coverage review

No tests were added to raise a percentage. The review found these gaps and left them for later:

- `server.js` and `config/database.js` (both 0 %).
- `config/env.js` failure paths (22.44 % branches).
- `GET /api/health` and the unknown-route 404 are not asserted by the permanent suite.
- `errorHandler.js` 4xx classification branches (45.83 %), and expiry and malformed branches in `tokens.js` (63.63 %).

Full coverage of the application service, dashboard service, validators, cookies and routes was confirmed.

## 7. Limitations

- Backend only. Atlas, TLS, a reverse proxy, real HTTPS and browsers are untested.
- The suite is serial and shares `cue_test`. An external write to `cue` during a run can fail the count comparison.
- Jest's native ES-module mode is experimental and prints a warning.
- Passing the suite does not establish that the application is secure or production-ready.

## 8. Human review boundaries

- The developer approved the plan and ran every test.
- CodeZero did not commit or push and weakened no sandbox restriction. It did not read `server/.env`.
- The developer reviews the staged change and decides whether to commit.

## Follow-up from the restored history, 14 December 2026

The initial record describes the information available at handoff. The restored history shows Code-Zero using Codex submitted the Stage 6 plan. The developer's request began “# Cue — Stage 6: Permanent Automated Backend Testing” and specified Jest, Supertest and isolated local MongoDB. This is an excerpt and summary. The original resume transcript and pre-staging draft remain historical records.

The developer reported five successful full runs (7 suites, 27 tests). The first three took 18.186, 25.844 and 16.819 seconds. Flag forwarding was unclear on the third. Only the two direct Jest invocations, at 29.510 and 17.188 seconds, confirm explicit handle diagnostics. Both exited normally without unexpected handles. The native ESM warning was non-blocking. Reported transitive glob warnings remain for the Stage 10 dependency audit.

The continuation with Claude reported independent counts of zero users and applications in both local databases and completion of staged checks. The next verified checkout was 1b53e43. No new Stage 6 run was made for this addendum.
