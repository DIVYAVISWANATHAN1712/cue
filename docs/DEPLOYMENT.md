# Cue on Render

**Production deployment verified on 14 December 2026.** The free Render web service is [live at https://cue-epc6.onrender.com](https://cue-epc6.onrender.com), backed by MongoDB Atlas in AWS Mumbai. The Linux production build completed on Node 22.24.0, MongoDB connected and indexes initialized. Informal owner browser review reported the application working; formal browser automation, reverse-proxy client identity and complete HTTPS-header verification remain outstanding. Results of local checks appear in [Local verification status](#local-verification-status).

## Single Web Service

Connect [the repository](https://github.com/DIVYAVISWANATHAN1712/cue) on main, select the Node runtime and leave the root directory at the repository root. Keep auto-deploy disabled until acceptance. Render terminates HTTPS. Express serves both the Vite build and /api from one origin.

### Build command and shell compatibility

```sh
npm ci --prefix server --omit=dev && npm ci --prefix client --include=dev && npm run build --prefix client
```

Enter this in Render's build command field. Render runs it in a Linux shell, where `&&` stops the chain at the first failing step. It is not a Windows PowerShell command: Windows PowerShell 5.1 rejects the `&&` separators before running any step. That happened when the command was entered locally by accident. It was a shell compatibility issue, not a build failure, and the command is unchanged.

Do not run it in the local working directories. `npm ci` deletes and reinstalls `node_modules`, and `--omit=dev` on the server would remove Jest. To check the client build locally, run `npm.cmd run build --prefix client` from the repository root in PowerShell. To run the whole sequence, use a POSIX shell in a fresh clone. The complete sequence subsequently passed on the actual Render Linux build on 14 December 2026; the PowerShell warning still applies to local Windows execution.

Start command

```sh
npm start --prefix server
```

The client install explicitly includes Vite, Tailwind and the React plugin under production npm defaults. Both directories contain lockfiles. The server start script runs src/server.js. Install commands were reviewed against the manifests without running a clean install over the local working directories.

The root .node-version pins [Node 22.24.0](https://nodejs.org/en/download/archive/v22.24.0) from the [22 LTS line](https://nodejs.org/en/about/previous-releases). Local checks used 22.16.0. Verify the selected runtime in the build log, removing conflicting [Render version overrides](https://render.com/docs/node-version). The deployed Render build log confirmed Node 22.24.0 from `.node-version`. No separate static site, CORS proxy or rewrite is required.

## Environment checklist

| Name | Configuration |
|---|---|
| NODE_ENV | production |
| PORT | Provided by Render. Listen on 0.0.0.0. |
| CLIENT_URL | <exact public HTTPS origin without path or trailing slash> |
| MONGODB_URI | <Atlas SRV URI including a dedicated database name> |
| JWT_SECRET | <independent random signing key> |
| CSRF_SECRET | <different independent random signing key> |

Set secrets only in the service environment. Generate each key independently with a cryptographic generator using at least 32 bytes encoded as hex or unpadded base64url. Never put secrets into Vite variables. Keep local environment files out of Git. Rotating signing keys invalidates affected sessions or CSRF state. Rotate compromised keys immediately and require fresh authentication.

Use a dedicated Atlas database user with read/write and index creation privileges scoped to Cue only. The database name must not end in _test. Use TLS with certificate validation and encode URI credentials. Rotate by provisioning a replacement, updating the secret, verifying startup, then revoking the old credential. Limit the [Atlas access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/) to the service's [outbound addresses](https://render.com/docs/outbound-ip-addresses). Review shared egress ranges and remove stale entries. Avoid unrestricted network access.

## Release gates

- Verify clean builds on the pinned runtime and review all dependency audits (the local audit results are under Local verification status). Confirm the bundle contains both JS and CSS before startup. GET /api/health is the liveness path. It does not query Atlas. Startup validates configuration, connects and creates indexes before listening.
- Check HTTPS redirects, HSTS, CSP console, real cookie attributes, origin rejection, authentication, CRUD and logout on the final origin with an authorized test account. Verify deep links, asset cache headers, API 404 JSON and missing asset responses.
- Express keeps proxy trust off. The limiter uses the socket peer, so users behind Render may share registration and login limits. Verify the proxy rewrites forwarded headers and that all paths have the same trusted chain before changing this. Confirm independent clients receive separate limits and client-supplied forwarding headers cannot change identity. Do not enable blanket trust. See [Express proxy guidance](https://expressjs.com/en/guide/behind-proxies.html).
- Verify graceful shutdown and restart on Render. Rate counters are per-process and reset on restart. Revert to the previous known-good build if health or browser checks fail. No schema migration is required.

## Local verification status

Executed by the owner on 14 December 2026 with local Node 22.16.0, local MongoDB and the `cue_test` database. Details and sources are in the [test report](TEST_REPORT.md#stages-9-and-10).

| Check | Result |
|---|---|
| Backend Jest suite | 7/7 suites, 27/27 tests (16.217 s) |
| Backend Jest coverage run | 27/27 tests (15.682 s). Statements 80.88 %, branches 75.30 %, functions 91.95 %, lines 80.88 % |
| Fresh client production build | Vite 8.4.2, 4,650 modules, 1.58 s. JavaScript 379.14 KB (gzip 120.85 KB), CSS 22.67 KB (gzip 6.13 KB) |
| Production smoke harness, two consecutive runs on the fresh bundle | 116 checks passed in each run, synthetic cleanup independently verified |
| Dependency audits | Backend production only: 0. Frontend full and production only: 0. Backend full: 18 moderate, all in the Jest development chain (`glob`, `minimatch`) |

The Jest coverage figures and the smoke checks are separate evidence: the smoke harness runs the production configuration outside Jest and produces no coverage percentage.

**Known maintenance limitation.** The 18 backend findings are in development tooling, which the build command above omits (`--omit=dev`). The forced remediation changes the Jest version, so the tested versions were kept and no forced upgrade was run. The advisories are GHSA-3g3m-2fjr-6pw4, GHSA-qxr8-q827-836c, GHSA-c6wh-w8c3-cv3g, GHSA-g3hv-75wg-m249 and GHSA-c859-jr93-m5j4. Re-audit on the pinned runtime before release.

**Production update (14 December 2026):** Render deploy `dep-dcfnkdvf3r2c739gi3c0` from commit `b3aecb180c6f0fdaac1d7bf4dc0f724400fdace6` reached **live**. The complete documented Linux build command succeeded, using Node 22.24.0; runtime logs reported `MongoDB connected.`, `MongoDB indexes ready.` and `Cue API running on http://localhost:10000`. That confirms production Atlas connectivity, user credentials and index bootstrap at startup. Render serves the app at `https://cue-epc6.onrender.com`; TLS and individual HTTP response headers have not been independently audited. The owner subsequently reported the live application working in a browser, without a recorded formal test matrix. Reverse-proxy rate-limit identity, HTTPS cookie behavior, end-to-end automated browser coverage and graceful shutdown under traffic remain outstanding.

**Atlas network access:** project Cue permits only its two pre-existing hotspot /32 entries plus the Render Singapore outbound ranges `74.220.52.0/24` and `74.220.60.0/24`; `0.0.0.0/0` was not added. A separate `cue_render` database account was provisioned for deployment with `readWrite` on the `cue` database only. Credentials live in Render environment variables and are not committed. The older `cue_app` account remains, but is not required by this deployment.

**Operational limits:** Auto-deploy is disabled deliberately; future GitHub pushes (including documentation-only commits) do not automatically redeploy. The free instance may spin down when idle. Render’s HTTP health-check path is not configured via the connected service management interface; application `GET /api/health` remains available. Do not confuse Render’s public inbound `0.0.0.0/0` service allowlist (normal for a public website) with the restricted **Atlas database** IP access list.

See [reviewer submission](SUBMISSION.md), [screenshot guide](SCREENSHOTS.md) and [CodeZero usage](CODE0_USAGE.md).
