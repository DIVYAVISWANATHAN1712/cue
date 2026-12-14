# Cue Stage 6 — Permanent backend tests

Branch: main

## Context

Clean d9c8b49, Node 22.16.0 and npm 10.9.2. Give maintainers repeatable HTTP and MongoDB tests. Preserve both Stage 4–5 scripts. No frontend, features, deployment, Atlas, commits or pushes.

## Approach

1. Update server/package.json and package-lock.json for Jest 30 and Supertest 7 as development dependencies only. Verify Node compatibility. Use test and test:coverage scripts with Node VM modules, serial Jest, server/jest.config.js, Node environment, no transforms and V8 coverage.
2. In server/tests, environment.js sets test mode and fresh synthetic secrets before app imports. database.js validates the exact loopback cue_test URI and connected database before writes, disables automatic creation/indexing and initializes required indexes explicitly after checks. fixtures.js provides unique run-scoped identities, application factories and Supertest cookie/CSRF clients. Write isolation.test.js first. Adapt Stage 4–5 finally cleanup by exact owner IDs, independently verify zero leftovers, compare read-only local cue counts and close all resources on failures. Use isolated fixtures per test and no fixed listener.
3. auth.test.js covers registration, normalization, validation, duplicates, password privacy, login, generic errors, me, logout and cookie clearing. http.test.js covers cookie flags, invalid and expired synthetic sessions, CSRF, Origin/Referer, authenticated writes, malformed and oversized JSON and controlled generic 500 responses. limits.test.js exercises real limiter middleware in isolated Express fixtures with synthetic outcomes, forwarded headers and 429 headers, without waits or repeated bcrypt. Label simulations separately.
4. applications.test.js ports CRUD, authorization, uniform 404s, strict inputs, protected fields, literal search, filters, ordering, paging and empty results. workflow.test.js exercises notes, initial history, skips, corrections, repeats, concurrent transitions and both 100-entry caps against MongoDB. Check successful histories without assuming every writer succeeds. Simulate five guard misses separately. deadlines.test.js covers overdue edits, rejection, clearing, terminal and inactive states, dashboard totals and bounded lists. Compare classification and MongoDB filters at fixed instants around now and 72 hours.
5. Collect statements, branches, functions and lines across server/src including uncovered modules. Review important gaps and add meaningful cases without thresholds.
6. Run full tests, coverage and repeat with open-handle diagnostics. Check dependency and fixture isolation. Correct only demonstrated defects with regression coverage. Document any necessary source correction separately before staging outside the list.
7. Update README.md with setup and commands, docs/CODE0_USAGE.md with Activity 07, docs/TEST_REPORT.md with actual results, safeguards, defects and limitations. Add the evidence summary and three transcripts listed below for prompt, approved plan and report. Attribute Code-Zero powered by Codex accurately and label missing or summarized text.
8. Review and stage only the explicit paths below. server/tests/staging.mjs verifies the index allowlist, credential patterns, ignored/untracked environment files, generated exclusions and dependency changes without reading secrets. If blocked, supply the explicit PowerShell command.

## Risks and undo

Independent run IDs and serial execution avoid fixture collisions. External development writes may invalidate the count comparison. Restore mocks after each test. Simulated errors and retry exhaustion cannot prove database atomicity. Local checks do not establish production security. Undo by unstaging only Stage 6 paths, restoring tracked changes specific to this work and removing only its new files. Preserve unrelated edits and data.

## Verification

Run tests again after fixes. Require accurate counts and coverage, clean resource shutdown, independent cleanup, unchanged development counts, no unexpected dependencies and a clean scoped index check. Report any failed or skipped step. Use PowerShell commands below, repeating status after staging.

```powershell
git -C 'C:\Users\DIVYA V\Downloads\cue' status --short
npm.cmd --prefix 'C:\Users\DIVYA V\Downloads\cue\server' install --save-dev jest@30 supertest@7 --no-audit --no-fund
npm.cmd --prefix 'C:\Users\DIVYA V\Downloads\cue\server' ls --depth=0
npm.cmd --prefix 'C:\Users\DIVYA V\Downloads\cue\server' test
npm.cmd --prefix 'C:\Users\DIVYA V\Downloads\cue\server' run test:coverage
npm.cmd --prefix 'C:\Users\DIVYA V\Downloads\cue\server' test -- --detectOpenHandles
git -C 'C:\Users\DIVYA V\Downloads\cue' diff --check
git -C 'C:\Users\DIVYA V\Downloads\cue' diff --stat
git -C 'C:\Users\DIVYA V\Downloads\cue' diff -- server/package.json
git -C 'C:\Users\DIVYA V\Downloads\cue' add -- server/package.json server/package-lock.json server/jest.config.js server/tests/environment.js server/tests/database.js server/tests/fixtures.js server/tests/isolation.test.js server/tests/auth.test.js server/tests/http.test.js server/tests/limits.test.js server/tests/applications.test.js server/tests/workflow.test.js server/tests/deadlines.test.js server/tests/staging.mjs README.md docs/CODE0_USAGE.md docs/TEST_REPORT.md docs/ai-evidence/activity-07-automated-testing.md docs/ai-evidence/transcripts/activity-07-01-prompt.md docs/ai-evidence/transcripts/activity-07-02-plan.md docs/ai-evidence/transcripts/activity-07-03-report.md
git -C 'C:\Users\DIVYA V\Downloads\cue' diff --cached --check
git -C 'C:\Users\DIVYA V\Downloads\cue' diff --cached --stat
git -C 'C:\Users\DIVYA V\Downloads\cue' diff --cached --name-only
git -C 'C:\Users\DIVYA V\Downloads\cue' check-ignore server/.env
git -C 'C:\Users\DIVYA V\Downloads\cue' ls-files server/.env
node 'C:\Users\DIVYA V\Downloads\cue\server\tests\staging.mjs'
```
