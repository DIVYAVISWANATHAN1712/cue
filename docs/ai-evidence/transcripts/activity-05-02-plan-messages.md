<!--
VERBATIM TRANSCRIPT: CodeZero chat messages, not a summary.
Source: the two messages CodeZero wrote to the developer after submitting the Stage 3 plan
(first the original submission, then the resubmission that incorporated the developer's five
refinements), reproduced from the conversation as it was available to CodeZero when this file was
written (13 December 2026). The content of each block between the horizontal rules is the message
as written. Only this comment, the labels and the rules were added.

The plan document itself is preserved byte-for-byte in activity-05-04-approved-plan.md.
-->

## Message 1 — after the first plan submission

---

The Stage 3 plan is submitted and waiting for your approval in the code0 panel. I haven't changed any repository file, installed anything or run any check.

You asked for no separate approval cycle. This is a multi-file security feature with new dependencies and secrets, so the harness requires one plan approval before I can write to the repo. That is the only gate. Once you approve, I'll build, verify and report in one pass.

**What the plan builds** (all in `server/`):
- **Dependencies:** `bcrypt`, `jsonwebtoken`, `cookie-parser` and `express-rate-limit`, and nothing else. CSRF uses Node's built-in `crypto`.
- **Secrets:** `JWT_SECRET` and `CSRF_SECRET` must be independent, at least 32 random bytes, not placeholders, and different from each other. Both are hidden from logs and printing, and the session lifetime is fixed at 24 hours.
- **Sessions:** HS256 JWT with `sub`, `jti`, `iat`, `exp`, issuer and audience, stored only in an HTTP-only cookie. The cookie has `SameSite=Strict`, `Path=/api`, no `Domain`, and `Secure` in production. The token is never in a response body.
- **Passwords:** bcrypt cost 12, minimum 12 characters, maximum 72 bytes, never trimmed. An unknown email is compared against a dummy hash, so both login failures return the same 401. Duplicate email, including a concurrent race and error 11000, returns 409.
- **CSRF:** a signed double-submit token bound to the JWT `jti`, with a signed pre-login context. It requires a matching `X-CSRF-Token` header and an allowed `Origin`, falling back to `Referer`. It applies to every unsafe method under `/api`, so future routes are protected by default.
- **Rate limits:** registration 10 per hour per IP. Login 10 failed attempts per 15 minutes per IP and email, plus 50 failed per 15 minutes per IP. There is no `trust proxy`.

**Behaviour changes to be aware of:**
- An unsafe request such as `POST /api/anything` now returns 403 until it carries a valid token, then 404.
- Requests with neither `Origin` nor `Referer` are rejected, so curl needs an `Origin` header.
- `SameSite=Strict` relies on your same-origin proxy plan.

**Verification:** the four approved commands include a script I staged outside the repo. It runs the real app and real bcrypt against `cue_test` only, with synthetic secrets and credentials. It covers every item on your list and runs the PowerShell secret command against a temporary `.env`. The final report will separate executed, simulated and untested checks. Production cookie attributes will be simulated over plain HTTP, and no browser or real HTTPS test is possible.

**Documented limits:** logout won't revoke a stolen token. The limiter is single-process, and production behind a proxy needs `trust proxy` set. Registration reveals whether an email exists.

---

## Message 2 — after the resubmission with the five refinements

---

The revised Stage 3 plan is submitted and waiting for your approval in the code0 panel. I haven't changed any repository file, installed anything or run any check.

The panel still showed the earlier version as unapproved when I checked, so this resubmission replaces it. It keeps the same eight tasks, and one approval now covers your five refinements.

**How each refinement is covered:**
1. **Rate-limit keys.** All custom keys go through express-rate-limit's `ipKeyGenerator`, so IPv6 is masked to a /56 subnet and IPv4 stays exact. The login account key is exported so I can unit-test it.
2. **Secret validation by decoded bytes.**
   - Each secret must be strict hex or canonical unpadded base64url, decoding to at least 32 bytes.
   - Padded, non-canonical, odd-length or standard-base64 forms are rejected.
   - Two secrets are rejected when their decoded bytes match, or share the same leading 32 bytes, even if one is hex and the other base64url.
   - The docs will say format checks cannot prove randomness, so the generation command is the supported method.
3. **CSRF recovery.**
   - `GET /api/auth/csrf` ignores an expired, tampered or malformed session cookie, clears it, and issues a fresh pre-login token.
   - It also replaces a stale or mismatched CSRF cookie.
   - Logout with a stale session recovers the same way.
4. **Retry rule, documented.** The frontend retries once, after refreshing the token, only on `403 CSRF_TOKEN_INVALID`. It never automatically retries other 403s, `CSRF_ORIGIN_INVALID`, timeouts, network errors or 5xx responses. The docs will also state that this rule applies only to requests rejected before business logic runs.
5. **Failure classes stay distinct.** Only "no such user", "wrong password" and invalid sessions are 401s. Database and other unexpected errors are never caught in the service or middleware, so they become generic 500s through the existing handler.

**Verification additions.** All of these live in the existing script and run against `cue_test` or in unit-level probes:
- **Secrets:** byte-level and identical-bytes cases.
- **Rate-limit keys:** a source check that raw `req.ip` is never concatenated, and unit tests of the IPv6 keys.
- **Recovery:** five cases, including expired, tampered and malformed sessions, plus a deleted-user session.
- **Documentation:** a content check for the retry rule.
- **Database failures:** simulated failures in four places, which must return a generic 500 with no leaked fake credentials.

**Limits:** IPv6 is only unit-tested, with no real IPv6 socket. I trimmed the concurrent-registration test from 4 to 3 requests to stay under the 10-per-hour registration limit.

Once you approve, I'll implement, verify and report in one pass, including the exact PowerShell secret-generation command.

---
