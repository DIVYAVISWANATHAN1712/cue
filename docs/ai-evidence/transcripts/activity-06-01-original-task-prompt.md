# Developer request — verbatim excerpt

The handoff preserved only the opening of the original request. The following excerpt ends before the data model section.

```text
# Engineering Task — Cue Stages 4 & 5: Application Management, Workflow and Dashboard

## 1. Repository context

Project: Cue — Know your next move.

A MERN-based placement and internship application tracker.

Current baseline:
- Branch: main.
- Commit: f67fd97.
- Working tree: clean, confirmed by the developer.
- Stage 1: project foundation complete.
- Stage 2: MongoDB integration and data models complete.
- Stage 3: authentication and security complete.
- Stage 3 verification: 278 reported temporary assertions passed twice, followed by 18 passing live acceptance checks.
- Node.js 22.16.0, Express 5, Mongoose, Zod, JavaScript ES modules.
- Local development database: cue.
- Isolated test database: cue_test.
- MongoDB Atlas reserved for production.
- Backend port: 5000.
- Frontend port: 5173.

Existing authentication includes HTTP-only JWT cookies, signed double-submit CSRF protection, Origin/Referer validation, rate limiting, centralized error handling and strict environment validation.

Read the relevant existing source files, README.md, docs/AUTHENTICATION.md and docs/CODE0_USAGE.md before implementation.

Preserve the existing architecture and conventions.

## 2. Objective

Implement Stages 4 and 5 together:

- User-specific application CRUD.
- Application stage history.
- Round notes.
- Search, filtering, sorting and pagination.
- Deadline classification.
- Dashboard statistics.
- Security and concurrency protection.
- Focused verification.
- Engineering documentation and AI interaction evidence.

Deliver a functional backend suitable for frontend integration.

Do not recreate the existing authentication or database foundation.
```
