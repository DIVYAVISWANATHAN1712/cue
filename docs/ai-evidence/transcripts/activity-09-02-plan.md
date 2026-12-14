# Cue Stages 9–10 — Integration and production readiness

Branch: main

Clean baseline b54e317. Preserve the approved UI, development behavior and real data. No deployment, Atlas access, extra infrastructure, commit or push.

## Ordered checkpoints

1. **Audit integration and reproduce defects.** Trace client/src/api, auth, hooks, pages and components against server controllers, middleware, validators and services. Check identity changes during CSRF rotation, expiry, duplicate submissions, stale results, list and board paging, edits, notes, history corrections, dates and UI states. Reproduce before changing any affected module. Keep the design, routes and API intact.

2. **Run integration and targeted regressions.** Start with failing cases for confirmed defects in client/verification/contracts.test.mjs, integration.mjs or relevant server/tests suites. Reuse existing guarded fixtures. Run Jest, coverage, lint, contracts, Vite proxy integration and build. Check ownership, invalid requests, session and CSRF errors, transitions and deadline boundaries. Use browser automation if available or provide a manual checklist.

3. **Serve the production client from Express.** Add server/src/middleware/frontend.js and mount in server/src/app.js after API routing with an explicit API 404 boundary. Resolve client/dist from import.meta.url. Validate index and referenced assets at startup. Serve fingerprinted assets with immutable caching and revalidate HTML. Allow only known React GET/HEAD paths with valid IDs via Express 5 compatible routes. Missing assets and API misses must never receive HTML. Bind production server/src/server.js to 0.0.0.0 using PORT. Preserve startup checks, shutdown and development proxy.

4. **Verify security and dependency exposure.** Check Helmet against emitted HTML, local fonts and dynamic styles, exact origins, Secure cookies, JWT claims, validation, ownership, redaction and no-store. Default to no forwarded-header trust until the actual proxy chain is verified. Test spoof handling and document shared rate-limit risk. Run full and omit-dev audits per package. Review runtime relevance and limit manifest/lock changes to supported advisory-specific fixes. No forced upgrades. Document any unresolved or inaccessible audit.

5. **Prepare Render settings and runtime pin.** Pin Node 22.24.0 in root .node-version after compatibility checks. Verify lockfiles, scripts and build-time dev tools. Document one GitHub-backed Node Web Service from main at repo root in docs/DEPLOYMENT.md. Check the proposed npm ci sequence against lockfiles and scripts without replacing installed modules. Ensure client dev tools are installed even with NODE_ENV=production. No blueprint needed.

6. **Smoke test the built application safely.** Add server/verification/production-smoke.mjs. Use synthetic production config in an isolated process with dotenv prevented from reading real files. Exercise the production Express app without starting the normal database bootstrap. Validate a separate fixed loopback cue_test connection before all writes, with unique users, owner-only cleanup in finally and independent leftover checks. Keep production validation and Secure cookies intact. Simulate HTTPS origin and explicit cookie transport using ephemeral loopback listeners. Check root, deep links, assets, cache and security headers, missing assets, JSON API 404, health, login, CSRF and CRUD. Report TLS, proxy and Atlas limitations.

7. **Document results and Activity 09.** Update README.md, docs/CODE0_USAGE.md, TEST_REPORT.md, AUTHENTICATION.md, API.md and DEPLOYMENT.md. Cover Atlas least privilege, TLS, restricted egress allowlist, rotation, required variables, proxy verification, exact commands, results and limitations. Add docs/ai-evidence/activity-09-production-readiness.md and transcripts/activity-09-01-prompt.md, activity-09-02-plan.md and activity-09-03-report.md. Redact paths and credentials, distinguish provider work, previous owner feedback and current checks.

8. **Run acceptance and repository hygiene.** Rerun affected checks on final code. Verify all 28 colors, unchanged layout and proxy, inspect changed and staged paths, scan candidate files for credentials and generated output without reading secrets. Report exact results, blockers and suggested commit. Leave work unstaged and uncommitted.

## Deployment contract

Proposed Render build: `npm ci --prefix server && npm ci --prefix client && npm run build --prefix client`. Explicitly include dev dependencies where production npm defaults would omit the build tools. Start: `npm start --prefix server`. Health: `/api/health`. Validate NODE_ENV, PORT, CLIENT_URL, MONGODB_URI, JWT_SECRET and CSRF_SECRET. Render supplies PORT. Use placeholders only. Live HTTPS, proxy addressing and Atlas connectivity remain deployment gates.

## Verification

Run from the repo root using the existing installations. The Render install and start commands are for configuration review only. Never run a normal start against local credentials. If Windows blocks a command, record the exact manual step and continue independent work.

```powershell
git status --short --untracked-files=all
git log -1 --oneline
node --version
npm.cmd --version
npm.cmd --prefix server ls --depth=0
npm.cmd --prefix server audit
npm.cmd --prefix server audit --omit=dev
npm.cmd --prefix client ls --depth=0
npm.cmd --prefix client audit
npm.cmd --prefix client audit --omit=dev
npm.cmd --prefix server test
npm.cmd --prefix server run test:coverage
npm.cmd --prefix client run lint
node --test client/verification/contracts.test.mjs
node client/verification/integration.mjs
npm.cmd run build --prefix client
node server/verification/production-smoke.mjs
node server/verification/production-smoke.mjs --hygiene
git diff --check
git diff --stat
git diff --cached --check
git diff --cached --name-only
git diff -- client/src/index.css client/src/App.css client/vite.config.js
git check-ignore server/.env client/dist server/node_modules client/node_modules
git ls-files server/.env client/.env
```

## Undo

Revert only the tracked hunks introduced here and remove only new Stage 9–10 files. Preserve unrelated work. No migrations or real data changes.
