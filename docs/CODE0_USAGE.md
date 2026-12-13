# CodeZero — AI-Assisted Development Log

## Project Overview

- Project: Cue
- Tagline: Know your next move.
- Application: Placement and Internship Application Tracker
- Developer: Divya Sree V
- Assessment: Software Developer Intern
- Technology Stack: MERN

## 1. AI Development Environment

- Primary assessment AI tool: CodeZero
- IDE: Visual Studio Code
- Extension version observed during setup: 2.3.2
- AI provider: Claude
- Model displayed: Sonnet 5.5
- Permission mode: Asks first
- Additional development assistance: ChatGPT

CodeZero is used for architecture analysis, security reviews, controlled implementation, debugging and verification.

ChatGPT is used for development planning, technical explanations, implementation guidance and independent evaluation of AI recommendations.

## 2. Responsible AI Workflow

The following workflow is followed throughout development:

1. Define the problem and implementation requirements.
2. Provide a focused prompt to CodeZero.
3. Review its recommendations and proposed changes.
4. Accept, modify or defer recommendations based on project requirements.
5. Authorize only necessary file modifications.
6. Inspect the resulting source code.
7. Independently verify functionality.
8. Document results and limitations.
9. Commit verified changes.

AI-generated suggestions are not automatically accepted.

## 3. Activity 01 — Architecture and Security Review

### Objective

Evaluate the initial React and Express foundation before implementing database integration and authentication.

### CodeZero Contribution

CodeZero performed a read-only review covering:

- Project structure.
- Express middleware.
- Error handling.
- Environment configuration.
- Git secret protection.
- Authentication architecture.
- Database ownership enforcement.
- Testing strategy.
- Deployment considerations.

### Reported Activity Metrics

- Duration: 4 minutes 21 seconds.
- Tool operations: 29.
- File modifications: None reported.

### Key Findings and Decisions

| Finding | Engineering Decision |
|---|---|
| Missing centralized error handling | Accepted and implemented |
| Silent environment configuration fallbacks | Accepted and corrected |
| Missing startup lifecycle management | Partially implemented; database sequencing deferred |
| Missing documentation | Addressed during Stage 1 |
| Missing cache protection | Accepted and implemented |
| Split-origin cookie and deployment risks | Same-origin API proxy strategy retained |
| Authentication security | Scheduled for Stage 3 |
| Database ownership enforcement | Scheduled for Stage 4 |
| Automated testing | Jest and Supertest retained |

### Independent Problem-Solving

The developer independently reproduced the missing centralized error-handling issue using malformed JSON.

The original response returned an HTML error page containing internal stack information.

Centralized error handling was subsequently implemented with ChatGPT guidance.

Manual regression testing confirmed structured JSON responses for HTTP 200, 400, 404 and 413.

### Architecture Decisions

- Retain the MERN architecture.
- Retain a minimal services layer where business logic requires it.
- CodeZero suggested deferring services until controllers grow, rather than removing the services layer entirely.
- Retain the five approved recruitment stages.
- Withdrawn was mentioned as an example of a terminal stage, not a required feature.
- Retain Jest and Supertest.
- Use a same-origin API proxy strategy.
- Avoid unnecessary architectural complexity.

Evidence: [Activity 01 — Initial Review](ai-evidence/activity-01-review.md)

## 4. Activity 02 — Follow-up Review

### Objective

Verify the corrective implementation and identify genuine blockers before MongoDB integration.

### Reported Activity Metrics

- Duration: 6 minutes 12 seconds.
- Tool operations: 25.
- File modifications: None reported.

### Findings

| ID | Finding | Current Status |
|---|---|---|
| N1 | Misleading startup success message | Corrected |
| N2 | Insufficient diagnostic logging | Corrected with controlled metadata |
| N3 | Missing AppError defaults | Corrected |
| N4 | Documentation inaccuracies | Addressed in this revision |
| N5 | Test environment isolation | Planned for Stages 2 and 6 |
| N6 | Environment template ignore rules | Deferred until required |
| N7 | Sensitive custom 5xx responses | Corrected |
| N8 | Production environment requirements | Documented |

### Developer Evaluation

The recommendation to log raw error stacks and request paths was modified because such information could expose sensitive data.

The approved approach uses controlled diagnostic metadata and generic public server-error responses.

Evidence: [Activity 02 — Follow-up Review](ai-evidence/activity-02-followup-review.md)

## 5. Activity 03 — Controlled Implementation

### Objective

Implement the approved reliability and security corrections.

### Authorized Files

- server/src/server.js
- server/src/utils/AppError.js
- server/src/middleware/errorHandler.js

### CodeZero Contribution

CodeZero directly implemented:

- Reliable server startup event handling.
- HTTP error status validation.
- AppError constructor defaults.
- Defensive error status validation.
- Generic public 5xx responses.
- Controlled diagnostic logging.
- Safe route identification.
- Allowlisted error classifications and diagnostic codes.

### Developer Refinements

The initial implementation proposal was modified to:

- Reject heuristic masking of arbitrary request paths.
- Use registered route patterns instead.
- Validate error statuses again inside the error handler.
- Prevent custom 5xx codes and messages from reaching clients.
- Use diagnostic allowlists rather than unrestricted error values.

### Reported Activity Metrics

- Implementation duration: 14 minutes 37 seconds.
- Tool operations: 15.
- Authorized files modified: 3.
- New dependencies: None reported.

### CodeZero Verification

| Verification Group | Passed | Failed |
|---|---:|---:|
| Server startup and application behaviour | 18 | 0 |
| Simulated startup errors | 5 | 0 |
| AppError and error middleware checks | 54 | 0 |
| Total | 77 | 0 |

These were reported ad-hoc verification checks, not persistent automated Jest tests.

Two shell execution attempts failed before tests ran. CodeZero subsequently used smaller scripts and PowerShell to complete verification.

Evidence: [Activity 03 — Implementation](ai-evidence/activity-03-implementation.md)

## 6. Independent Developer Verification

The developer inspected the three modified source files and executed JavaScript syntax checks.

### API Regression Results

| Verification | Result |
|---|---|
| Health endpoint — HTTP 200 | Passed |
| Unknown route — HTTP 404 | Passed |
| Malformed JSON — HTTP 400 | Passed |
| Oversized request — HTTP 413 | Passed |
| Unsupported encoding — HTTP 415 | Passed |
| Structured JSON responses | Passed |
| Cache-Control: no-store | Passed |
| Helmet security headers | Passed |
| No internal stack disclosure in tested responses | Passed |
| Invalid port configuration | Passed |
| Invalid client URL configuration | Developer-confirmed |
| Port conflict detection | Passed |
| Successful backend restart | Passed |
| Git secret exclusion | Passed |

### Environment Verification

Invalid port configuration was rejected with exit code 1.

Invalid client URL configuration was verified by the developer.

The updated startup implementation correctly reported an occupied port without printing a misleading success message.

After resolving the conflict, the backend started successfully and the five API regression requests passed.

## 7. Security Decisions

The project foundation includes:

- Centralized JSON error handling.
- Generic public 5xx error responses.
- Controlled server-side diagnostic logging.
- Explicit environment configuration validation.
- Restricted CORS configuration.
- Helmet security headers.
- API cache protection.
- Git exclusion of secret environment files.

Authentication, CSRF protection, database ownership enforcement and rate limiting are planned for their respective implementation stages.

These planned controls are not represented as completed features.

## 8. Known Limitations

- Persistent automated tests have not yet been implemented.
- Jest and Supertest have not yet been executed.
- Some startup error checks were simulated.
- Real application-generated 5xx cache behaviour was not directly tested.
- Database integration and authentication remain pending.
- Developer-supplied 4xx messages and codes must never contain upstream sensitive information.
- Restricted diagnostic logging requires maintenance as the application grows.
- The current verification does not establish that the application is free from all security vulnerabilities.

## 9. Upcoming CodeZero Activities

| Activity | Planned Scope |
|---|---|
| Database integration | Schema validation, connection management and indexes |
| Authentication | Security implementation and verification |
| Application management | CRUD, ownership and business logic |
| Frontend | Reusable components and accessibility |
| Testing | Regression coverage and focused refactoring |

Future activities will be recorded only after they are actually performed.

## 10. Evidence Index

- [Activity 01 — Initial Architecture Review](ai-evidence/activity-01-review.md)
- [Activity 02 — Follow-up Review](ai-evidence/activity-02-followup-review.md)
- [Activity 03 — Controlled Implementation](ai-evidence/activity-03-implementation.md)

The evidence documents contain actual review material and structured summaries of AI-assisted activities.

## 11. Developer Accountability

AI tools assist the development process but do not replace engineering responsibility.

The developer remains responsible for understanding the implementation, reviewing changes, verifying functionality, protecting sensitive information and accurately documenting results.

This log will be updated throughout the project lifecycle.