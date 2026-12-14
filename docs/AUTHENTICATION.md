# Authentication and Security (Stage 3)

This document describes how Cue authenticates users and protects state-changing requests. It covers the API contract, the cookie and CSRF design, the contract the Stage 7 frontend must follow, and the known limitations.

## 1. Overview

- Accounts are created with an email and password. Passwords are hashed with bcrypt (work factor 12).
- A successful registration or login sets an **HTTP-only session cookie** holding a signed JWT. The JWT is never returned in a response body and is never stored in browser storage.
- Every state-changing request (`POST`, `PUT`, `PATCH`, `DELETE`) under `/api` must pass **CSRF protection**: an allowed `Origin` and a matching, signed `X-CSRF-Token`.
- Sessions last a fixed **24 hours**. The lifetime is not configurable.
- Authentication endpoints are rate limited.

## 2. Endpoints

All responses use the existing contract.

Success: `{ "success": true, "data": { ... } }`

Failure: `{ "success": false, "error": { "code": "...", "message": "..." } }`

| Method | Path | Auth | CSRF | Purpose |
|---|---|---|---|---|
| GET | `/api/auth/csrf` | No | No | Issue (or recover) a CSRF token |
| POST | `/api/auth/register` | No | Yes | Create an account and start a session |
| POST | `/api/auth/login` | No | Yes | Start a session |
| POST | `/api/auth/logout` | No | Yes | Clear the browser's cookies |
| GET | `/api/auth/me` | Yes | No | Current user |

### `GET /api/auth/csrf`

`200`: `{ "success": true, "data": { "csrfToken": "..." } }`. The same token is set in the HTTP-only `cue_csrf` cookie. See section 5 for what the token is bound to and how this endpoint recovers from an expired session.

### `POST /api/auth/register`

Body (exactly these three properties; anything else is rejected):

```json
{ "name": "Asha Rao", "email": "asha@example.com", "password": "at least 12 characters" }
```

- `name`: trimmed, 2 to 80 characters.
- `email`: trimmed and lowercased exactly like the User model, at most 254 characters.
- `password`: at least 12 characters (an emoji counts as one) and at most 72 bytes in UTF-8. It is never trimmed, truncated or otherwise altered. No uppercase or symbol rules are imposed. A NUL character is rejected.

`201`:

```json
{ "success": true, "data": { "user": { "id": "...", "name": "...", "email": "...", "createdAt": "..." }, "csrfToken": "..." } }
```

The session cookie is set. `csrfToken` is a **new** token bound to the new session (see section 5).

### `POST /api/auth/login`

Body: `{ "email": "...", "password": "..." }`. Response `200` has the same shape as registration. A new session is issued every time.

### `POST /api/auth/logout`

No body. `200`: `{ "success": true, "data": {} }`. Both cookies are cleared with the attributes they were set with. A valid session is not required, so a user with an expired session can still clear their browser (after refreshing the CSRF token, see section 6).

### `GET /api/auth/me`

`200`: `{ "success": true, "data": { "user": { "id", "name", "email", "createdAt" } } }`.

### Error codes

| HTTP | `error.code` | Meaning |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Invalid or unexpected input. The message uses fixed wording and never repeats the input. |
| 400 / 413 / 415 | `INVALID_JSON` / `PAYLOAD_TOO_LARGE` / `UNSUPPORTED_MEDIA_TYPE` | Existing request-parsing errors, unchanged. |
| 401 | `INVALID_CREDENTIALS` | Unknown email **or** wrong password. The two are indistinguishable. |
| 401 | `UNAUTHENTICATED` | No session, or an invalid, expired, tampered or orphaned session. |
| 403 | `CSRF_TOKEN_INVALID` | The CSRF token is missing, mismatched, forged, expired or bound to a different session. |
| 403 | `CSRF_ORIGIN_INVALID` | The `Origin` (or fallback `Referer`) is not the configured client origin. |
| 409 | `EMAIL_ALREADY_REGISTERED` | The email is already in use. |
| 429 | `RATE_LIMITED` | Too many requests. See section 8. |
| 500 | `INTERNAL_SERVER_ERROR` | Unexpected failure, including database errors. The message is always generic. |

Database and other unexpected failures are **never** reported as `401` or `409`. They reach the central error handler and return a generic `500`, so an outage cannot be mistaken for wrong credentials.

## 3. Sessions and JWT

- Algorithm: HS256 only. Verification pins the algorithm, so `none` and other algorithms are rejected.
- Claims: `sub` (user id), `jti` (unique session id), `iat`, `exp` (exactly 24 hours), fixed issuer `cue-api` and audience `cue-web`. Nothing else, and nothing personal.
- Verification also requires a 24-hex `sub`, a UUID `jti` and the exact lifetime. Every failure looks the same to the client.
- `authenticate` middleware also confirms the user still exists, so deleting an account ends its sessions immediately. It attaches only `req.auth = { userId, sessionId, user }`.

## 4. Cookies

| Cookie | Content | Lifetime |
|---|---|---|
| `cue_session` | JWT | 24 hours |
| `cue_csrf` | CSRF token | 24 hours with a session, 1 hour before login |

Both cookies are `HttpOnly`, `SameSite=Strict`, `Path=/api`, have no `Domain` attribute (host-only), and are `Secure` in production. Because the cookies are sent only to `/api` and only from the same site, the frontend must reach the API **same-origin** through the planned proxy (the Vite proxy in development, a reverse proxy or rewrite in production).

## 5. CSRF protection

State-changing requests are protected by two independent checks.

**Origin check.** The `Origin` header must equal `CLIENT_URL` exactly. Only when a request has no `Origin` is the `Referer` consulted, and only its origin is compared. A request with neither header is rejected, so non-browser tools such as curl must send an `Origin` header. Failures return `CSRF_ORIGIN_INVALID`.

**Signed double-submit token** (OWASP signed double-submit cookie, bound to the session):

```
token = context . issuedAt . nonce . mac
mac   = HMAC-SHA256(CSRF_SECRET, length-prefixed context, issuedAt, nonce)
```

- `context` is `S<jti>` for an authenticated session or `P<random id>` for a signed pre-authentication context.
- The `X-CSRF-Token` header must equal the `cue_csrf` cookie (constant-time comparison after a length check), the signature must verify, the token must be unexpired, and its context must match the current state. A pre-authentication token is never accepted for a signed-in session, a session-bound token is never accepted for another session or for no session, and a forged request from another site can supply neither the cookie nor the header.
- The CSRF context **rotates when authentication state changes**: registration and login return a new session-bound `csrfToken`; logout clears both cookies.
- The protection applies to every method other than `GET`, `HEAD` and `OPTIONS` under `/api`, so future endpoints are protected by default. An unsafe request to an unknown path therefore returns `403` until it carries a valid token.
- Tokens never appear in URLs and are never logged.

### Recovery from an expired or invalid session

A stale session must never leave the browser unable to sign in. When the session cookie is expired, malformed or tampered with, the server treats the request as signed out, which means only a **pre-authentication** token is accepted. The browser may still hold an old session-bound token, so a request made with it is rejected with `CSRF_TOKEN_INVALID`. To recover, call `GET /api/auth/csrf`. It clears the bad session cookie, discards the stale token and issues a fresh pre-authentication token. The user can then sign in, or log out, normally. If the session is valid but the CSRF cookie is missing or garbled, the same call issues a new token bound to that session. While a valid token exists, the endpoint returns it unchanged, so several tabs do not invalidate each other.

## 6. Frontend contract (Stage 7)

1. **Same-origin API.** Call `/api/...` through the proxy. Send cookies with every request (the default for same-origin `fetch`; with Axios set `withCredentials: true` if the API is ever cross-origin).
2. **On application start**, call `GET /api/auth/me`.
   - `200`: the user is signed in. Call `GET /api/auth/csrf` once to obtain the token for later mutations.
   - `401 UNAUTHENTICATED`: the user is signed out. Call `GET /api/auth/csrf` to obtain a pre-authentication token for the login and registration forms.
3. **Hold the token in memory only** (not in `localStorage`; it is not a secret from the page, but there is no need to persist it). Send it as `X-CSRF-Token` on every `POST`, `PUT`, `PATCH` and `DELETE`.
4. **After register or login**, replace the held token with `data.csrfToken` from the response. **After logout**, discard it and call `GET /api/auth/csrf` again.
5. **Retry rule.** Retry only when the response is HTTP 403 with `error.code` equal to `CSRF_TOKEN_INVALID`, and retry **once**: call `GET /api/auth/csrf`, replace the held token, and send the request again. This is safe only because the server rejects these requests before any business logic runs, so nothing was executed.
6. **Do not automatically retry** any other 403 response, `CSRF_ORIGIN_INVALID` (a configuration problem a retry cannot fix), network errors, timeouts or 5xx responses. For a mutation, these outcomes are uncertain: the server may or may not have acted, and retrying could duplicate it. Show an error and let the user decide.
7. If a retried request is rejected again, stop and show an error. Never loop.
8. Treat `401 UNAUTHENTICATED` on any request as signed out: clear local user state and show the login screen. Then call `GET /api/auth/csrf` again, which also removes the stale cookie.

## 7. Logout and its limitation

Logout clears the `cue_session` and `cue_csrf` cookies in the browser. The JWT is stateless and **there is no server-side session store or token blacklist**, so logout does not revoke a token. A copy of the JWT taken earlier (for example, stolen from a compromised device) remains valid until it expires, at most 24 hours. Deleting the user account does end all of its sessions, because the user is checked on every request. If immediate revocation is required later, add a session store keyed by `jti`; this was deliberately left out to keep the stage simple.

## 8. Rate limiting

| Endpoint | Limit | Counted |
|---|---|---|
| `POST /api/auth/register` | 10 per hour per client address | every valid request |
| `POST /api/auth/login` | 50 per 15 minutes per client address | failed attempts only |
| `POST /api/auth/login` | 10 per 15 minutes per client address and email | failed attempts only |

A "failed" attempt is any response with status 400 or above, such as a wrong password. Successful logins are not counted. The per-address login limiter runs first, so it also counts requests rejected for invalid input; the per-account limiter only sees requests that passed validation. Limits are applied before password hashing. Exceeding one returns `429 RATE_LIMITED` in the usual error format, with the standard `RateLimit` and `Retry-After` headers. IPv6 addresses are grouped by /56 subnet using express-rate-limit's `ipKeyGenerator`, so rotating addresses inside one network does not bypass a limit.

**Limitations.** The counters are in-memory: they are per process, are lost on restart and are not shared between instances. That is acceptable for this single-process assessment project but not for a scaled deployment, which would need a shared store.

**Production proxy requirement.** Express keeps trust proxy false. The socket peer determines each IP bucket. Behind Render, separate users may share a bucket. Verify all network paths and forwarded header sanitization before configuring a bounded trust policy. Never trust arbitrary forwarded headers. See [deployment gates](DEPLOYMENT.md).

After a CSRF refusal the client discards the stale token and coalesces refreshes. For an authenticated session it verifies the user before publishing the replacement token. A failed account check leaves subsequent writes without a usable token until verification succeeds. Only the explicit 403 CSRF_TOKEN_INVALID refusal allows one replay.

## 9. Passwords

- bcrypt with a work factor of 12 (about a quarter of a second per hash on a typical machine). Raise it as hardware improves; existing hashes keep working.
- bcrypt only uses the first 72 bytes, so longer passwords are rejected rather than silently truncated.
- Login for an unknown email compares against a valid dummy hash with the same cost, to keep response times similar. This reduces timing differences but is not proven to remove them: a limited local measurement gave median times of about 251 ms for a wrong password and 249 ms for an unknown email, which does not establish resistance to timing analysis. Both failure cases return the identical `INVALID_CREDENTIALS` response.
- Registration necessarily reveals whether an email is already registered (`409`). Preventing that would need an email verification flow, which is outside this stage.

## 10. Secrets

Two independent secrets are required and are checked at startup. Values are never printed or logged.

- `JWT_SECRET` signs session tokens.
- `CSRF_SECRET` signs CSRF tokens.

Each must be written as hex (an even number of characters) or canonical unpadded base64url, and decode to **at least 32 bytes**. The two must be different: they are rejected if their decoded bytes are the same, or share the same leading 32 bytes, even when written in different encodings. Short, malformed, placeholder and obviously patterned values are rejected: a secret must also be at most 512 characters, show at least 16 distinct byte values and not be a repeating byte pattern.

**These checks cannot prove cryptographic randomness.** A value can pass every format check and still be weak if a person chose it. Always create the secrets with the generation command below, which uses the operating system's cryptographic random number generator.

### Generate and append both secrets without printing them

Run this single line in PowerShell **from the `server` folder**. It does nothing if either secret already exists in `.env`, never prints the values, and does not touch any other line:

```powershell
if (Select-String -Path .env -Pattern '^\s*(JWT_SECRET|CSRF_SECRET)\s*=' -Quiet) { Write-Host 'JWT_SECRET or CSRF_SECRET already exists in .env. Nothing was changed.' } else { $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create(); $new = { $b = New-Object byte[] 32; $rng.GetBytes($b); ([System.BitConverter]::ToString($b) -replace '-', '').ToLower() }; Add-Content -Path .env -Encoding ascii -Value @('', '# Authentication secrets (generated locally; never commit)', ('JWT_SECRET=' + (& $new)), ('CSRF_SECRET=' + (& $new))); $rng.Dispose(); Write-Host 'JWT_SECRET and CSRF_SECRET were appended to .env. Values are not displayed.' }
```

Restart the backend afterwards. Never commit `.env`. Rotating `JWT_SECRET` signs every user out; rotating `CSRF_SECRET` invalidates outstanding CSRF tokens until they are refreshed.

Test mode (`NODE_ENV=test`) never reads `.env`; tests must supply their own synthetic secrets.

## 11. Known limitations

- No server-side revocation: a stolen JWT works until it expires (section 7).
- The rate limiter is in-memory and single-process. Confirm client attribution on the live proxy chain before public release.
- Registration reveals whether an email is registered (section 9).
- `SameSite=Strict` cookies require the same-origin proxy described in section 4.
- Requests with neither `Origin` nor `Referer` are rejected; non-browser clients must send `Origin`.
- There is no email verification, password reset, account lockout beyond rate limiting, or multi-factor authentication.
- Passing the automated checks run during Stage 3 does not establish that the application is free of vulnerabilities.
