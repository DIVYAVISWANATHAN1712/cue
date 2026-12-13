<!--
VERBATIM TRANSCRIPT: CodeZero's final Stage 3 implementation report, not a summary.
Source: the report CodeZero wrote to the developer when the eight plan tasks were complete,
reproduced from the conversation as it was available to CodeZero when this file was written
(13 December 2026). The content between the two horizontal rules below is the message as written.
Only this comment and the rules were added.

Note: this is CodeZero's own account at the time. Later live acceptance results are recorded in
../activity-05-authentication.md, not here.
-->

---

# Stage 3 report: authentication and security

All 8 tasks are complete and nothing is committed. The "not checked out" notice was wrong: `cue` is checked out locally.

**Your backend will not start until you add the two new secrets.** `env.js` now requires `JWT_SECRET` and `CSRF_SECRET`, and your real `.env` doesn't have them. Run the command in item 8 first. I never opened, read or modified `server/.env`.

## 1. Files
- **Created:**
  - `controllers/authController.js`, `services/authService.js`, `routes/authRoutes.js` and `validators/authValidators.js`.
  - `middleware/{authenticate,validate,csrf,rateLimiter}.js`.
  - `utils/{tokens,cookies}.js` (all under `server/src/`).
  - `docs/AUTHENTICATION.md`.
- **Modified:** `server/src/app.js`, `server/src/config/env.js`, `server/src/models/User.js` (one line, exports `EMAIL_PATTERN`), `server/.env.example`, `package.json` and `package-lock.json`.

## 2. Dependencies
`bcrypt` 6.0.0, `jsonwebtoken` 9.0.3, `cookie-parser` 1.4.7 and `express-rate-limit` 8.7.6. No other dependencies, and `npm install` reported 0 vulnerabilities.

## 3. Endpoint contracts
All responses use the existing JSON contract. Every `/api/auth` response carries `Cache-Control: no-store`.

| Endpoint | Success | Notable failures |
|---|---|---|
| `GET /api/auth/csrf` | 200 `{csrfToken}` | none |
| `POST /api/auth/register` | 201 `{user, csrfToken}` plus session cookie | 400 validation, 409 duplicate email |
| `POST /api/auth/login` | 200 `{user, csrfToken}` plus session cookie | 401 `INVALID_CREDENTIALS` for an unknown email or wrong password |
| `POST /api/auth/logout` | 200 `{}` and both cookies cleared | 403 without CSRF |
| `GET /api/auth/me` | 200 `{user}` | 401 `UNAUTHENTICATED` |

- **User object:** `user` is only `id`, `name`, `email` and `createdAt`.
- **CSRF failures:** 403 `CSRF_TOKEN_INVALID` or `CSRF_ORIGIN_INVALID`.
- **Rate limits:** 429 `RATE_LIMITED`.

## 4. Security decisions
- **Passwords:** bcrypt cost 12, at least 12 characters, at most 72 bytes, never trimmed or truncated. An unknown email is compared against a dummy hash. Database errors become a generic 500, never a 401 or 409.
- **Sessions:** HS256 JWT with `sub`, `jti`, `iat`, `exp`, fixed issuer and audience. The cookies are HttpOnly, `SameSite=Strict`, `Path=/api` and have no Domain. `Secure` is set in production.
- **CSRF:**
  - A signed double-submit token is bound to the JWT session id, with a signed pre-login context before sign-in.
  - It is checked on every unsafe method under `/api`, together with an `Origin` or `Referer` check.
  - An expired or tampered session recovers through `GET /api/auth/csrf`.
  - The docs tell the frontend to retry once, and only on `CSRF_TOKEN_INVALID`.
- **Rate limits:**
  - Registration is 10 per hour per IP, and login is 10 failed per 15 minutes per IP and email, plus 50 per IP.
  - Keys use `ipKeyGenerator`, and `trust proxy` stays off.
- **Secrets:** validated by decoded bytes and non-enumerable. A shared secret written in two encodings is rejected.

## 5. Verification actually run
The final run of `cue-stage3-verify.mjs` was **278 passed, 0 failed**, repeated twice. It ran the real `app.js`, real bcrypt and real HTTP against `cue_test`.

It covered every item on your list and all five refinements, including the PowerShell command run against a temporary `.env`. Specific results:
- **Rate limiting:** a spoofed `X-Forwarded-For` did not bypass any limit.
- **Timing:** median login time was 251 ms for a wrong password and 249 ms for an unknown email.
- **Cleanup:** every probe removed its synthetic users, and a re-query found 0 left. The development `cue` database was untouched.

- **Simulated:**
  - The duplicate-key (11000) race branch, because the existence pre-check was bypassed in-process.
  - Production cookie attributes, checked over plain HTTP.
- **Not tested:**
  - Real HTTPS or a browser.
  - A reverse proxy and `trust proxy`.
  - A real IPv6 socket.
  - Multi-process rate limiting.
  - Atlas.
  - The PowerShell command in PowerShell 7 (I tested Windows PowerShell 5.1).

## 6. Bugs found and corrected
- The default import of `express-rate-limit` is deprecated and printed a warning. I switched to the named `rateLimit` export.
- A wrong-type email said "Email is required." It now says "must be text."
- One failed check was my own wrong expectation. A string with one `g` is valid base64url and is correctly accepted. I corrected the test.

## 7. Limitations
- A stolen JWT stays valid until it expires, and I confirmed that. Logout only clears the browser.
- The rate limiter is in-memory and single-process.
- Registration reveals whether an email exists.
- Format checks cannot prove randomness, so use the command below.
- An unsafe request to an unknown `/api` route now returns 403 until it carries a token.
- Malformed JSON without a token returns 400, because the JSON parser runs before the CSRF check.
- `SameSite=Strict` needs your same-origin proxy.

## 8. Secret command
Run from the `server` folder in PowerShell:

```powershell
if (Select-String -Path .env -Pattern '^\s*(JWT_SECRET|CSRF_SECRET)\s*=' -Quiet) { Write-Host 'JWT_SECRET or CSRF_SECRET already exists in .env. Nothing was changed.' } else { $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create(); $new = { $b = New-Object byte[] 32; $rng.GetBytes($b); ([System.BitConverter]::ToString($b) -replace '-', '').ToLower() }; Add-Content -Path .env -Encoding ascii -Value @('', '# Authentication secrets (generated locally; never commit)', ('JWT_SECRET=' + (& $new)), ('CSRF_SECRET=' + (& $new))); $rng.Dispose(); Write-Host 'JWT_SECRET and CSRF_SECRET were appended to .env. Values are not displayed.' }
```

## 9. Blockers
None.

---
