# Cue Stage 3: Authentication and security

## Context

Stage 2 (commit 87b8898) left a database-backed API with User and Application models but no accounts. Stage 3 adds registration, login, logout, current-user lookup and CSRF issuance, using HTTP-only cookie sessions, so later stages can scope data to a user. Out of scope: application CRUD, frontend, Atlas, commits.

## Revision after review (this document replaces the first version; same eight tasks)

1. **Rate-limit keys** use express-rate-limit's `ipKeyGenerator`, never raw `req.ip` (IPv6 addresses are masked to a /56 subnet; IPv4 stays exact). The login account key is exported so it can be unit-tested.
2. **Secrets are validated by decoded bytes.** Each must be strict hex (even length) or canonical unpadded base64url, decoding to at least 32 bytes. Malformed or non-canonical encodings are rejected. Two secrets are rejected when their decoded bytes are identical, or share the same leading 32 bytes, even if one is hex and the other base64url. The docs state plainly that format checks cannot prove randomness and that the generation command must be used.
3. **No unusable CSRF state.** `GET /api/auth/csrf` ignores an expired, malformed or tampered session cookie, clears it, discards a stale or mismatched CSRF cookie and issues a fresh pre-authentication context, so the user can always log in again (also for logout with a stale session).
4. **Frontend retry rule (documented):** retry once, after refreshing the token, only when the response is `403 CSRF_TOKEN_INVALID` (rejected before any business logic ran). Never retry other 403s, `CSRF_ORIGIN_INVALID`, timeouts, network errors or 5xx responses automatically.
5. **Credential and missing-user failures stay distinct from infrastructure failures.** Only "no such user", "wrong password" and invalid sessions are 401s. A database or other unexpected error is never caught in the service or middleware, so it reaches the existing centralized handler and becomes a safe generic 500 (verified by simulating database failures).

## Approach

All work is in `server/`. Order: dependencies, config, utilities, validation and service, middleware, routes and wiring, docs, verification.

**1. Dependencies** - `npm --prefix server install bcrypt jsonwebtoken cookie-parser express-rate-limit`. No other packages. CSRF uses Node `crypto`. Compatibility with Node 22.16 and Express 5 is checked from each package's declared engines/peers and by actually loading and using them (bcrypt is a native module; if its prebuilt binary does not load on this machine that is reported as a blocker, not silently replaced).

**2. `config/env.js`, `.env.example`** - add `JWT_SECRET` and `CSRF_SECRET`:
- Each must decode to at least 32 bytes: strict hex (even length) or canonical unpadded base64url (decode and re-encode must round-trip). It must also show at least 16 distinct byte values, no repeating byte pattern and no placeholder words, and the two secrets must not share the same decoded bytes (full or leading 32 bytes) whatever encoding is used. Fixed error messages, values never echoed. Formatting cannot prove cryptographic randomness, so the generation command is the supported way to create them.
- Exposed as non-enumerable `jwtSecret` and `csrfSecret`. `sessionLifetimeSeconds` is a fixed public constant of 86400 (24 h), not configurable.
- `.env.example` gets clearly marked placeholders (rejected if copied unchanged) and the instructions. `server/.env` is never read or modified. Test mode still never reads `.env`.
- The exact PowerShell command to generate and append both secrets without printing them (checks `.env` first, never duplicates, uses a cryptographic RNG, terminates a dangling last line) is documented in `.env.example`, `docs/AUTHENTICATION.md` and the final report, and is itself executed against a temporary `.env` during verification.

**3. Utilities**
- `utils/tokens.js`: JWT with HS256, `sub` = user id, `jti` = random UUID, `iat`, `exp` (24 h), fixed issuer `cue-api` and audience `cue-web`. Verification pins `algorithms: ["HS256"]`, checks issuer and audience, then enforces that `sub` is a 24-hex ObjectId, `jti` is a UUID and `exp - iat` equals the fixed lifetime; any failure returns `null` with no reason. CSRF token = `context.issuedAt.nonce.mac` where `mac = HMAC-SHA256(CSRF_SECRET, length-prefixed context, issuedAt, nonce)` (OWASP signed double-submit with a session-bound value). Context is `S<jti>` for an authenticated session or `P<random id>` for a signed pre-authentication context. Verification checks format and lengths, expiry (pre-auth 1 h, session-bound 24 h) and compares MACs and cookie/header with `timingSafeEqual` after length checks.
- `utils/cookies.js`: `cue_session` (JWT) and `cue_csrf`, both `HttpOnly`, `SameSite=Strict`, `Path=/api`, no `Domain`, `Secure` in production, `maxAge` aligned with the token lifetime. Clearing uses the same attributes.

**4. Validation and service**
- `models/User.js`: one-line change, `EMAIL_PATTERN` is exported so Zod normalizes email exactly as the model does.
- `validators/authValidators.js` (Zod strict objects) and `middleware/validate.js`: unexpected properties rejected; name trimmed 2-80; email trimmed, lowercased, <=254, model pattern; registration password >=12 Unicode code points, <=72 UTF-8 bytes, no NUL, never trimmed or truncated; login password 1..72 bytes. Failures are `400 VALIDATION_ERROR`; the message names the failing fields and uses our own wording, and never echoes input (including unexpected key names).
- `services/authService.js`: `registerUser` (existence pre-check to avoid hashing for known duplicates, bcrypt cost 12, `User.create`, MongoDB error 11000 mapped to `409 EMAIL_ALREADY_REGISTERED`), `authenticateUser` (explicit `+passwordHash`, `bcrypt.compare`; for an unknown email it compares against a valid cost-12 dummy hash created at startup; both failures give the same `401 INVALID_CREDENTIALS`), `toPublicUser` (id, name, email, createdAt only).

**5. Middleware**
- `middleware/csrf.js`: applies to every method other than GET/HEAD/OPTIONS under `/api`, so future mutations are protected by default. Order of checks: Origin must equal `CLIENT_URL` exactly; if Origin is absent, the Referer's origin must equal it; if both are absent the request is rejected (`403 CSRF_ORIGIN_INVALID`; non-browser clients must send Origin). Then the `X-CSRF-Token` header must equal the `cue_csrf` cookie, be correctly signed, unexpired and bound to the current session (`403 CSRF_TOKEN_INVALID`). A pre-authentication token is never accepted for an authenticated session or vice versa.
- `middleware/authenticate.js`: verifies the session cookie, loads the user, rejects deleted users, attaches `req.auth = { userId, sessionId, user }`. Every failure is the same `401 UNAUTHENTICATED`.
- `middleware/rateLimiter.js` (express-rate-limit, in-memory): registration 10 per hour per IP; login 50 failed attempts per 15 minutes per IP and 10 failed attempts per 15 minutes per IP and email (successful logins are not counted); `429 RATE_LIMITED` through the existing error handler; standard `RateLimit*` headers only. `trust proxy` stays off, so `X-Forwarded-For` is never trusted.

**6. Controller, routes, `app.js`**
- `controllers/authController.js` (thin) and `routes/authRoutes.js`: `GET /api/auth/csrf`, `POST /register`, `/login`, `/logout`, `GET /me`. Register and login return the sanitized user plus a fresh session-bound `csrfToken` (CSRF context rotates when authentication state changes) and set the cookies; the JWT is never in a response body. Logout needs CSRF but not a valid session, clears both cookies and returns `{ success: true, data: {} }`. `GET /csrf` reuses a still-valid cookie token (avoids multi-tab races) and otherwise issues a new one; with an invalid session cookie it clears that cookie and issues a pre-authentication token.
- `app.js`: after the existing `no-store` middleware add `cookieParser()`, keep `express.json`, then `csrfProtection` on `/api`, then `/api/health` and `/api/auth`. Health, 404, error handler, models and the startup lifecycle are unchanged. Note: an unsafe request to an unknown API route now returns 403 until it carries a valid token (then 404).

**7. `docs/AUTHENTICATION.md`** (new) - endpoint contracts, cookie and CSRF design, the Stage 7 frontend contract (when to fetch the token, how to refresh after a 403, rotation on login/register/logout, same-origin proxy requirements), stateless-logout limitation (no revocation), rate-limit limits and the single-process limitation, the production proxy requirement, secret setup.

## Risks

- A stolen JWT stays valid until it expires; logout only clears browser cookies. No revocation is implemented.
- The in-memory limiter is per process and resets on restart; production behind a reverse proxy needs `trust proxy` set to the exact hop count (deployment requirement, not implemented now).
- Registration reveals whether an email exists (409), which is inherent without email verification.
- SameSite=Strict needs the planned same-origin API proxy (or same-site hosting).
- The browser Origin/Referer rule rejects requests carrying neither header (curl and similar tools must send `Origin`).
- `bcrypt` is a native module.

## Undo

`git restore server/package.json server/package-lock.json server/.env.example server/src/config/env.js server/src/app.js server/src/models/User.js`; delete the new `controllers/`, `services/`, `routes/`, `validators/` folders, the new middleware and utils files, and `docs/AUTHENTICATION.md`; run `npm --prefix server install`. Nothing is committed.

## Verification

From the repository root:
1. `npm --prefix server install bcrypt jsonwebtoken cookie-parser express-rate-limit`
2. `npm --prefix server ls bcrypt jsonwebtoken cookie-parser express-rate-limit --depth=0`
3. `node "C:\Users\DIVYA V\.code0\plans\cue-stage3-verify.mjs"` - temporary script and helpers kept outside the repository. Child processes run the real `app.js` against the isolated local database `cue_test` with freshly generated synthetic secrets and test credentials, from a temp directory so `server/.env` is never read; Atlas and the `cue` database are never touched. Every synthetic user is tracked and deleted by exact email in a `finally` block, and a final query confirms none remain. No database or collection is dropped.
4. `git status --short`

It also covers the five refinements above (IPv6-safe key unit tests and a static check that raw `req.ip` is never concatenated; byte-level secret rules and identical-bytes cases; recovery from expired, tampered and malformed sessions; the documented retry rule; simulated database failures returning generic 500s instead of 401/409). It covers every item in the request: endpoint behaviour; validation and the password byte limit; duplicate and concurrent registration; equivalent login failures; JWT tampering, expiry, algorithm, issuer, audience, subject and deleted-user cases; the full CSRF and Origin/Referer matrix; rate limiting including a spoofed `X-Forwarded-For`; cookie attributes in test, development and production configuration; unchanged health/404/malformed-JSON behaviour; secret-validation rules; the PowerShell setup command; and scans of every response and process output for secrets. The report separates executed, simulated and untested checks.
