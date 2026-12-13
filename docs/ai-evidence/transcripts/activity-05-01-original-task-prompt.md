<!--
VERBATIM TRANSCRIPT: developer prompt, not a summary.
Source: the Stage 3 task message sent to CodeZero, reproduced from the conversation as it was
available to CodeZero when this file was written (13 December 2026). The content between the
two horizontal rules below is the message as received. Only this comment and the rules were added.
-->

---

# Cue — Stage 3: Authentication and Security Implementation

Act as a senior MERN backend engineer and security-conscious developer.

Continue working on the existing Cue repository. Do not recreate the project.

## Current verified state

- Stage 1 commit: 8c1583b.
- Stage 2 commit: 87b8898.
- Working tree is clean.
- Node.js 22.16.0.
- Express 5, ES modules, Mongoose 9.13.4 and Zod 4.6.7.
- Local MongoDB Community Server running on 127.0.0.1:27017.
- Development database: cue.
- Production database: MongoDB Atlas.
- Existing User and Application models.
- Existing centralized JSON error handling.
- Existing environment validation.
- Existing Helmet, restricted CORS and Cache-Control protection.
- Database connection and index initialization before HTTP startup.
- Graceful server shutdown.
- Stage 2 implementation verification: 187 passing assertions.
- Live database verification: 22 passing checks.

Preserve all existing working functionality.

## Objective

Implement a complete, secure, maintainable authentication module with minimal necessary dependencies and professional engineering practices.

Avoid overengineering.

## 1. Dependencies

Install only the necessary dependencies:

- bcrypt
- jsonwebtoken
- cookie-parser
- express-rate-limit

Use Node's built-in crypto module for CSRF token generation and signing.

Reuse Zod, Mongoose and existing middleware.

Verify compatibility with the installed Node.js and Express versions.

Do not introduce deprecated CSRF middleware, unnecessary authentication frameworks or unrelated packages.

## 2. Environment configuration

Extend the existing environment validation to support:

- JWT_SECRET
- CSRF_SECRET

Require independent, cryptographically random secrets of at least 32 bytes.

Reject missing, weak, placeholder or identical secrets.

Preserve existing MongoDB URI validation and test database isolation.

Keep secrets non-enumerable where appropriate and never log them.

Use a fixed, documented session lifetime of 24 hours.

Update server/.env.example with clearly identified placeholders and secure configuration instructions.

Do not open, print, overwrite or modify the real server/.env file.

Provide the exact PowerShell command I should run to generate and append the required secrets safely without printing them.

Use temporary synthetic secrets for verification.

## 3. Authentication endpoints

Implement:

- GET /api/auth/csrf
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me

Preserve the existing API response contract.

Success:

{ "success": true, "data": {} }

Failure:

{ "success": false, "error": { "code": "...", "message": "..." } }

Never expose password hashes, JWT values, signing secrets, database errors or internal stack traces.

## 4. Registration

Accept only name, email and password.

Use strict Zod validation and reject unexpected properties.

Requirements:

- Name: trimmed, 2–80 characters.
- Email: normalized consistently with the existing User model.
- Password: minimum 12 characters, maximum 72 UTF-8 bytes.
- Do not trim or silently truncate passwords.
- Do not impose arbitrary uppercase or symbol composition rules.
- Reject invalid field types.

Hash passwords using bcrypt with a documented work factor of 12, subject to reasonable performance verification.

Handle duplicate email conflicts safely, including concurrent registration and MongoDB error 11000.

Return HTTP 201 with a sanitized user object and establish the authenticated session.

## 5. Login

Validate and normalize input.

Explicitly select passwordHash only where required for authentication.

Use bcrypt.compare.

Return the same generic HTTP 401 response for an unknown email and an incorrect password.

Use a valid dummy bcrypt hash for nonexistent accounts to reduce timing differences.

Apply rate limiting before expensive password operations.

Do not reveal account existence through login responses.

Return only safe user information and establish the session cookie.

## 6. JWT authentication

Use HS256 with an explicit algorithm allowlist during verification.

Include:

- sub containing the user ID.
- iat.
- exp.
- Fixed issuer and audience.
- Unique session identifier using jti.

Verify signature, expiration, issuer, audience and subject format.

Reject malformed, expired, tampered or otherwise invalid tokens.

Do not put passwords, hashes or unnecessary personal information inside JWT payloads.

Store JWTs only in HTTP-only cookies.

Cookie requirements:

- httpOnly: true.
- secure: true in production.
- sameSite: lax or stricter.
- No Domain attribute.
- Explicit path.
- Lifetime aligned with JWT expiration.

Do not return JWTs in response bodies or use browser localStorage.

Create reusable authentication middleware that verifies the token, checks that the user still exists and attaches only necessary authenticated identity information.

## 7. CSRF protection

Implement signed double-submit CSRF protection using Node crypto.

Follow established OWASP principles rather than inventing an unreviewed token format.

Requirements:

- Cryptographically random nonce.
- HMAC signing with a separate CSRF secret.
- Bind authenticated CSRF tokens to the JWT session identifier.
- Use a signed pre-authentication context for registration and login.
- Validate tokens using constant-time comparison with appropriate length checks.
- Issue tokens through GET /api/auth/csrf.
- Require a matching X-CSRF-Token header for state-changing requests.
- Validate the allowed request Origin, with a carefully defined Referer fallback where appropriate.
- Reject missing or invalid CSRF tokens with HTTP 403.
- Protect registration, login, logout and future mutation endpoints.
- Rotate CSRF context when authentication state changes.
- Keep authentication cookies HTTP-only.
- Do not put CSRF tokens in URLs or logs.

Ensure the implementation works with the planned same-origin frontend API proxy.

Document the frontend token acquisition and refresh contract for Stage 7.

Do not weaken CSRF protection merely to simplify verification.

## 8. Logout

Clear the authentication and CSRF cookies using matching cookie attributes.

Require CSRF protection.

Return a consistent success response.

Ensure the browser session is cleared.

Document that stateless JWT logout does not revoke an already stolen token before its expiration.

Do not claim server-side token revocation unless it is actually implemented.

Avoid introducing a session database or token blacklist at this stage.

## 9. Rate limiting

Implement focused rate limiting for authentication endpoints.

Use sensible, documented limits for registration and login.

Return HTTP 429 with the existing JSON error contract.

Use standard rate-limit headers.

Do not blindly trust X-Forwarded-For or enable unrestricted trust proxy.

Preserve current local development behavior.

Document production proxy configuration as a deployment requirement.

A single-process in-memory limiter is acceptable for this assessment; document its limitations.

## 10. File organization

Follow the existing project architecture.

Suggested files:

server/src/controllers/authController.js
server/src/services/authService.js
server/src/routes/authRoutes.js
server/src/validators/authValidators.js
server/src/middleware/authenticate.js
server/src/middleware/validate.js
server/src/middleware/csrf.js
server/src/middleware/rateLimiter.js
server/src/utils/tokens.js
server/src/utils/cookies.js

Adjust filenames or combine small related utilities where justified.

Keep controllers thin and business logic in services.

Avoid unnecessary abstraction layers.

Update app.js middleware ordering carefully.

Preserve the existing health endpoint, error handler, database models and startup lifecycle.

Modify existing files only when necessary.

## 11. Verification

Run focused implementation and security checks using an explicitly configured isolated local database named cue_test.

Never use the development cue database for authentication test writes.

Never connect to Atlas.

Never read the real server/.env.

Use temporary synthetic secrets and test credentials.

Verify:

- Successful registration.
- Successful login.
- Authenticated current-user retrieval.
- Successful logout and cleared cookies.
- Invalid email and password validation.
- Password UTF-8 byte limit.
- Unexpected fields rejected.
- Duplicate email conflict.
- Concurrent duplicate registration.
- Unknown email and incorrect password return equivalent public responses.
- Password hashes are never exposed.
- Missing JWT rejected.
- Tampered JWT rejected.
- Expired JWT rejected.
- Incorrect JWT algorithm, issuer or audience rejected.
- Invalid JWT subject rejected.
- Deleted user session rejected.
- Missing CSRF token rejected.
- Invalid CSRF signature rejected.
- Mismatched cookie and header rejected.
- Cross-session CSRF token rejected.
- Disallowed Origin rejected.
- Valid authentication and CSRF flow succeeds.
- Rate limiting returns HTTP 429.
- Correct development and production cookie attributes.
- Existing health and 404 endpoints remain functional.
- Malformed JSON retains the existing error contract.
- No secret exposure in responses or logs.

Clean up only synthetic records created during verification, including on failure.

Do not drop databases or collections.

Clearly distinguish executed checks, simulated checks and untested scenarios.

Do not claim temporary assertions are a permanent automated test suite. The comprehensive Jest and Supertest suite remains Stage 6.

## 12. Scope restrictions

Do not:

- Implement application CRUD yet.
- Modify the frontend.
- Change Atlas settings.
- Read or modify the real .env.
- Introduce Redis, Docker or microservices.
- Install unrelated dependencies.
- Change existing database schema unnecessarily.
- Create Git commits.
- Fabricate evidence or test results.
- Conduct another broad architecture review.

## Execution instructions

Inspect the existing source files, prepare a short implementation plan and proceed directly with the authorized changes.

No separate approval cycle is necessary for work within this scope.

If a critical architectural conflict, destructive action or new permission requirement arises, stop and explain that specific issue.

Perform implementation and verification in one coordinated task.

## Final report

Provide:

1. Files created and modified.
2. Dependencies installed.
3. Authentication endpoint contracts.
4. Important security decisions.
5. Actual verification results.
6. Bugs discovered and corrected.
7. Remaining limitations.
8. Exact manual environment setup command.
9. Any blockers.

Keep the report concise, accurate and evidence-based.

Our priority is a reliable, secure, understandable MERN application suitable for the Frigga Cloud Software Developer Intern assessment.

---
