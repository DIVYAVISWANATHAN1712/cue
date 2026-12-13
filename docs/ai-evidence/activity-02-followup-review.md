# Activity 02 — Follow-up Architecture and Security Review

## Activity Information

- Project: Cue — Placement and Internship Application Tracker
- Date: 13 December 2026
- Development stage: Stage 1 — Project Foundation
- AI tool: CodeZero
- AI provider: Claude
- Model displayed: Sonnet 5.5
- Permission mode: Asks first
- Activity type: Read-only implementation review
- Reported duration: 6 minutes 12 seconds
- Reported token usage: 39k
- Reported tool operations: 25

## Objective

Review the corrective changes implemented following the initial architecture and security review, verify the existing API foundation, and identify genuine blockers before MongoDB integration.

## Prompt Summary

CodeZero was instructed to:

- Inspect the actual backend source files.
- Verify the resolution of previous security findings.
- Review centralized error handling and environment validation.
- Evaluate startup behaviour and middleware execution order.
- Identify information disclosure risks.
- Review the accuracy of AI usage documentation.
- Recommend essential corrections and regression tests.
- Determine readiness for Stage 2.

The review was explicitly restricted to read-only operations. Dependency installation, secret access, file modifications and Git commits were prohibited.

## Review Scope

- server/src/app.js
- server/src/server.js
- server/src/config/env.js
- server/src/utils/AppError.js
- server/src/middleware/errorHandler.js
- server/src/middleware/notFound.js
- server/.env.example
- server/package.json
- .gitignore
- docs/CODE0_USAGE.md

## Resolution of Previous Findings

| Finding | Reported Status |
|---|---|
| H1 — Missing centralized error handling | Resolved |
| M1 — Silent configuration fallbacks | Resolved |
| M2 — Startup lifecycle | Partially resolved |
| M3 — Missing setup documentation | Unresolved |
| L1 — Missing cache protection | Resolved |
| Body limit and frontend template improvements | Deferred |
| Same-origin API proxy | Deferred |
| Authentication and CRUD security controls | Deferred |
| Git and formatting improvements | Pending |

## New Findings

### N1 — Misleading Startup Success Message

Severity: Medium

File: server/src/server.js

CodeZero observed that Express 5 could invoke the supplied listen callback when startup failed. A busy port caused both a success message and an error message to appear.

Recommendation: Remove the listen callback and report success through the server's listening event.

### N2 — Insufficient Diagnostic Logging

Severity: Medium

File: server/src/middleware/errorHandler.js

Existing server-side error logs contained insufficient diagnostic information.

CodeZero recommended logging error stacks and request paths.

Developer decision: Accept with modifications. Raw error stacks, messages and arbitrary request paths may contain sensitive information. Use controlled diagnostic metadata instead.

### N3 — Missing AppError Constructor Defaults

Severity: Medium

File: server/src/utils/AppError.js

An AppError constructed without a status could cause the error handler itself to fail and return an Express HTML error page.

Developer decision: Add constructor defaults, validate HTTP error statuses and perform defensive validation inside the error handler.

### N4 — Documentation Inaccuracies

Severity: Medium

File: docs/CODE0_USAGE.md

The review identified inaccurate descriptions of earlier AI recommendations, outdated pending statuses and missing verification evidence.

Developer decision: Correct the documentation before publishing the repository.

### N5 — Test Environment Isolation

Severity: Low

The configuration could allow future tests to load development database settings.

Developer decision: Address database isolation during Stage 2 and automated test configuration during Stage 6.

### N6 — Environment Template Ignore Rules

Severity: Low

The existing Git ignore rules also exclude additional environment-specific example files.

Developer decision: Defer until such templates are required.

### N7 — Sensitive Information in Custom 5xx Responses

Severity: Low

Custom server errors could expose upstream error messages.

Developer decision: Fix immediately. All 5xx responses must contain generic public messages and error codes.

### N8 — Production Configuration Requirements

Severity: Low

Production configuration requires an HTTPS client origin and explicit environment settings.

Developer decision: Document these requirements in the README.

## Verification Reported by CodeZero

CodeZero reported executing:

- Valid server startup.
- Port conflict detection.
- Five invalid configuration cases.
- Ten requests against the actual Express application.
- Error middleware checks using a temporary Express application.
- Git ignore verification.
- Git staging dry run.

The review confirmed that the existing 200, 400, 404, 413 and 415 responses used structured JSON without internal stack traces or file paths.

## Developer Decisions

Accepted:

- Correct startup event handling.
- Add defensive HTTP status validation.
- Harden AppError defaults.
- Improve controlled diagnostic logging.
- Prevent sensitive information disclosure in 5xx responses.
- Correct AI usage documentation.

Modified:

- Reject unrestricted raw stack and message logging.
- Reject arbitrary request-path logging.
- Require generic public 5xx error codes as well as messages.

Deferred:

- MongoDB connection sequencing and graceful shutdown.
- Authentication and CSRF protection.
- Database error mapping.
- Automated test environment isolation.
- Frontend API proxy.
- Nonessential formatting improvements.

## Limitations

- Jest was not installed or executed.
- Database integration was not tested.
- npm audit was not executed during this activity.
- No files were modified.
- CodeZero reported that it did not read secret environment values.

## Outcome

CodeZero classified the project as conditionally ready for Stage 2.

The developer approved a narrowly scoped implementation task addressing N1, N2, N3 and N7.

The actual implementation and verification are recorded in activity-03-implementation.md.

## Evidence Note

This document is a structured summary of the actual CodeZero follow-up review and subsequent developer decisions. It is not a verbatim transcript.