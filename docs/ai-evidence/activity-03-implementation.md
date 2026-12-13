# Activity 03 — AI-Assisted Security Implementation

## 1. Activity Information

- Project: Cue — Placement and Internship Application Tracker
- Date: 13 December 2026
- Development Stage: Stage 1 — Project Foundation
- AI Tool: CodeZero
- AI Provider: Claude
- Model Displayed: Sonnet 5.5
- Permission Mode: Asks first
- Activity Type: Controlled implementation and verification
- Reported Duration: 14 minutes 37 seconds
- Reported Token Usage: 55k
- Reported Tool Operations: 15

## 2. Objective

Implement the essential security and reliability corrections identified during Activity 02 while preserving the existing project architecture, functionality and standardized API response contract.

## 3. Authorized Scope

CodeZero was authorized to modify only the following files:

1. server/src/server.js
2. server/src/utils/AppError.js
3. server/src/middleware/errorHandler.js

The following actions were prohibited:

- Installing new dependencies.
- Reading secret environment variables.
- Modifying unrelated files.
- Implementing database or authentication functionality.
- Creating Git commits.
- Expanding the approved project scope.

## 4. Initial Implementation Proposal

Before modifying any files, CodeZero proposed:

- Replacing the Express listen callback with a listening event handler.
- Adding AppError constructor defaults.
- Validating HTTP error status codes.
- Returning generic messages for 5xx errors.
- Improving server-side diagnostic logging.
- Masking potentially sensitive request-path segments.
- Executing isolated verification scripts.

CodeZero reported investigating Express 5 route behaviour before proposing its logging implementation.

The proposal was reviewed before implementation permission was granted.

## 5. Developer Review and Engineering Decisions

The developer reviewed the proposal with ChatGPT assistance and requested the following security refinements.

### Decision 1 — Safe Route Identification

The proposed heuristic masking of request paths was rejected because short alphabetic tokens and personal information could remain visible.

Approved alternative:

Use developer-registered route patterns or UNKNOWN_ROUTE instead of arbitrary request paths.

### Decision 2 — Defensive HTTP Status Validation

Constructor validation alone was considered insufficient because JavaScript object properties can be modified after construction.

Approved alternative:

Validate the HTTP status again inside the centralized error handler before generating the response.

Invalid statuses must fall back to HTTP 500.

### Decision 3 — Generic Server Error Responses

The initial proposal retained custom public 5xx error codes.

Approved alternative:

Every 5xx response must use:

- Error code: INTERNAL_SERVER_ERROR
- Message: An unexpected error occurred.

The appropriate validated HTTP status must still be preserved.

### Decision 4 — Controlled Diagnostic Logging

Regular-expression validation alone was considered insufficient to determine whether diagnostic values were safe.

Approved alternative:

Use known error classifications and allowlisted diagnostic codes.

Do not log:

- Raw error messages.
- Stack traces.
- Request bodies.
- Query parameters.
- Authorization headers.
- Cookies.
- Database connection strings.
- Environment variable values.
- Credentials.

### Decision 5 — Meaningful Default Error Codes

A valid 4xx error without an explicit code should default to BAD_REQUEST.

A 5xx error or invalid HTTP status should default to INTERNAL_SERVER_ERROR.

The revised implementation was approved only for the three authorized files.

## 6. Implementation Completed

### 6.1 server/src/server.js

Changes:

- Removed the callback supplied to app.listen().
- Registered a listening event handler.
- Preserved EADDRINUSE handling.
- Preserved process exit code 1 for startup failures.
- Added