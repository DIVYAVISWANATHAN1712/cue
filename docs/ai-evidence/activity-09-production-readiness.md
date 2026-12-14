# Activity 09 — Integration and production readiness

The developer approved one eight-task work item. Code-Zero powered by Codex used the local checkout at b54e317 to implement it. No user data or production infrastructure was needed. After the implementation, the developer ran the checks the Windows execution helper had blocked, and Code-Zero powered by Claude (Sonnet 5.5 displayed) recorded the results, updated the documentation and ran the repository hygiene checks.

- [Developer excerpts](transcripts/activity-09-01-prompt.md)
- [Submitted plan](transcripts/activity-09-02-plan.md)
- [Implementation summary](transcripts/activity-09-03-report.md)
- [Results and manual checklist](../TEST_REPORT.md#stages-9-and-10)
- [Deployment guide](../DEPLOYMENT.md)

## Owner-executed verification (14 December 2026)

Run by the developer in their own terminal, from the repository root in PowerShell, with local MongoDB. The outcomes were reported to CodeZero, which did not rerun them. The intended commands were:

```powershell
npm.cmd --prefix server test
npm.cmd --prefix server run test:coverage
npm.cmd run build --prefix client
node server/verification/production-smoke.mjs
npm.cmd --prefix server audit
npm.cmd --prefix server audit --omit=dev
npm.cmd --prefix client audit
npm.cmd --prefix client audit --omit=dev
```

The reported outcomes, rather than the exact command lines, are the record:

| Check | Result |
|---|---|
| Backend suite | 7/7 suites, 27/27 tests, 16.217 s |
| Backend suite with coverage | 7/7 suites, 27/27 tests, 15.682 s. Statements 80.88 %, branches 75.30 %, functions 91.95 %, lines 80.88 % |
| Fresh client production build | Vite 8.4.2, 4,650 modules, 1.58 s. JavaScript 379.14 KB (gzip 120.85 KB), CSS 22.67 KB (gzip 6.13 KB) |
| Production smoke harness | Two consecutive successful runs on the fresh bundle, 116 checks passed in each, independent synthetic cleanup verified in both |
| Backend audit, full | 18 moderate vulnerabilities in the Jest development dependency chain, involving `glob` and `minimatch` |
| Backend audit, production only | 0 vulnerabilities |
| Frontend audit, full | 0 vulnerabilities |
| Frontend audit, production only | 0 vulnerabilities |

Advisory identifiers reported with the backend findings: GHSA-3g3m-2fjr-6pw4, GHSA-qxr8-q827-836c, GHSA-c6wh-w8c3-cv3g, GHSA-g3hv-75wg-m249 and GHSA-c859-jr93-m5j4.

**What CodeZero checked itself.** The coverage totals in `server/coverage/coverage-summary.json` (1731 of 2140 lines and statements, 247 of 328 branches, 80 of 87 functions) match the reported percentages. The built bundles in `client/dist/assets` are 379,144 bytes (JavaScript) and 22,670 bytes (CSS), matching the reported sizes. Durations, gzip sizes and the smoke and audit results are the owner's reports and were not re-measured.

**Jest coverage and the smoke harness are different evidence.** Jest coverage measures what the 27 Jest tests execute with the application in test mode. The smoke harness is a stand-alone script that runs the production configuration against `cue_test` with synthetic credentials and reports passed checks, not a percentage. Jest coverage fell from the Stage 6 figures (81.98 % lines, 75.69 % branches, 94.11 % functions) because the production-only code added in this stage, chiefly `server/src/middleware/frontend.js`, is not exercised by Jest. It is checked by the smoke harness instead. The `0.0.0.0` binding in `server.js` is checked by neither.

## Decisions

- **Dependencies.** The forced `npm audit` remediation would change the Jest version. The developer instructed that the tested dependency versions be kept and the development-only findings documented as a known maintenance limitation. No forced upgrade, installation or lockfile change was made.
- **Render build command.** It was accidentally entered in Windows PowerShell, which rejected the `&&` separators before any step ran. That is a shell compatibility issue, not a build failure. The Linux command is preserved unchanged in the deployment guide, with a note that it must not be run over the local working directories.
- **Earlier history.** While the Codex session ran, the Windows execution helper failed before Jest, coverage and the build could start, and the registry was unreachable for audits. Those gaps are now closed by the owner's results above. The agent-executed lint, contract and integration results are unchanged and were not repeated.

## Not verified

Live Render HTTPS, reverse-proxy behaviour and MongoDB Atlas connectivity remain outstanding and are not claimed as verified. The full Render build command has not been run as a whole on Linux with Node 22.24.0, and no browser automation was performed. No push, deployment or Atlas access occurred.

## Human review boundaries

- The developer approved the plan, ran the verification above and decides whether to commit.
- CodeZero did not commit, push or deploy, and it did not read `server/.env`.
