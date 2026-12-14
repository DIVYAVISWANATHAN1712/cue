# Cue — Submission and Evidence Guide

**Project:** Cue — placement and internship application tracker  
**Tagline:** Know your next move.  
**Repository:** https://github.com/DIVYAVISWANATHAN1712/cue  
**Live application:** https://cue-epc6.onrender.com  
**Deployment date:** 14 December 2026  
**Target role:** Software Developer Intern

This page is an index for a reviewer. **Seven developer-captured screenshots are committed to the [product and CodeZero gallery](screenshots/README.md)**, including the live login, dashboard, list, board and detail pages and two genuine VS Code/CodeZero views.

## What the application solves

Students apply to many companies while managing assessments, interviews, application links and deadlines. Cue centralizes these records in a per-user workspace so the next action is easier to identify.

## Features delivered

- Registration, login, logout and restored browser sessions.
- Create, view, edit and delete internship and full-time applications.
- Five recruitment stages: Applied, Assessment, Interview, Offer and Rejected.
- Stage-transition history based on recorded changes; corrections and skipped stages are supported.
- Notes for recruitment rounds; real upcoming and overdue deadline alerts.
- Dashboard with aggregate counts, searchable and filterable application list, paginated views and a pipeline board.
- Responsive interface with an original muted forest/sage design, editorial headings, keyboard-oriented controls and reduced-motion support.

The application deliberately does **not** claim automatic email ingestion, resume parsing, calendar integration, company application submissions or AI-generated hiring predictions.

## Architecture

```text
Browser (React 19 + Vite 8, Tailwind 4)
          |
       HTTPS
          |
Render free Node web service (Singapore)
          |
   Express 5, same-origin /api
          |
 Mongoose 9 / MongoDB Atlas 8
      AWS Mumbai
```

Production serves the compiled React client and the API on the same origin. This avoids cross-site authentication cookies and an unnecessary separate frontend host. The database is a free Atlas cluster with a dedicated deployment account scoped to `readWrite` on the `cue` database.

### Technical choices

- **Authentication:** bcrypt password hashes, signed HS256 JWT in HTTP-only, Secure, SameSite=Strict cookies, 24-hour session, origin validation and signed double-submit CSRF protection.
- **Authorization:** server-derived owner IDs on all application and note operations; another account's record returns the same 404 as a missing record.
- **Data integrity:** Zod request validation, MongoDB indexes, atomic note updates, and compare-and-set stage transitions with matching recorded history.
- **Robustness:** centralized API errors, bounded inputs, rate limiting, startup configuration checks and graceful shutdown.
- **Deployment:** Node 22.24.0 pin, reproducible lockfiles, Linux build command, private Render environment variables, restricted Atlas outbound network allowlist.

## Verification record

| Evidence | Observed outcome | Scope |
|---|---|---|
| Backend Jest + Supertest | 7 suites; 27 tests passed | Local Node, isolated real `cue_test` database |
| Jest coverage | 80.88% statements/lines; 75.30% branches; 91.95% functions | Backend, including untested production-only startup paths |
| Client contract checks | 6 passed | Static/client API contracts |
| Client integration checks | 18 passed | Local Vite proxy, Express and isolated `cue_test` |
| Production smoke harness | 116 checks passed in each of two runs | Locally hosted compiled build using synthetic configuration |
| Render Linux build | Passed on 14 December 2026 | Node 22.24.0 and both client/server install commands |
| Atlas deployment connection | Connected; indexes initialized | Actual Render Singapore service with Atlas Mumbai |
| Render deployment | `dep-dcfnkdvf3r2c739gi3c0` became **live** | GitHub commit `b3aecb180c6f0fdaac1d7bf4dc0f724400fdace6` |
| Owner browser review | Owner reported the live application working | Informal hands-on check; not exhaustive browser automation |

**Testing limitation:** Full cross-browser, device-matrix, HTTPS-header, reverse-proxy rate-limit isolation and keyboard-accessibility audits have not been formally recorded. Backend production-only dependencies had zero reported npm audit findings in the recorded run; the full backend dependency tree showed 18 moderate findings within the Jest development-tool chain. See [TEST_REPORT.md](TEST_REPORT.md).

## Code0 / CodeZero usage

CodeZero (the VS Code AI extension) was used during actual development for architecture and security review, controlled implementation, debugging, frontend work, test planning and regression verification. The developer reviewed its proposals, rejected or refined some decisions, independently executed key tests and recorded evidence. The AI tools do not replace ownership of engineering decisions.

- [Ten specific Code0 development contributions, outcomes and human verification](CODE0_CONTRIBUTIONS.md)
- [Full CodeZero activity log](CODE0_USAGE.md)
- [Activity evidence and transcripts](ai-evidence/)
- [Screenshot capture and upload instructions](SCREENSHOTS.md)
- [Testing report](TEST_REPORT.md)
- [Design system](DESIGN.md)
- [API reference](API.md)
- [Deployment and operations](DEPLOYMENT.md)

**Attribution:** ChatGPT also assisted planning, review and cloud configuration. The deployment was configured with connected cloud integrations; it was **not** performed by the CodeZero VS Code extension. Do not relabel screenshots or claim a CodeZero action that the actual log does not support.

## Reviewer walkthrough

1. Open the live application and register a temporary review account (or use an account supplied securely by the developer).
2. Create an Internship or Full-time application with an application date and future deadline.
3. Visit the dashboard, application list and pipeline board.
4. Progress the record from Applied to Assessment or Interview and inspect the actual history.
5. Add a note, change a filter, edit a record and confirm the deadline alert.
6. Logout and verify the authenticated area is protected.

The deployed free Render service may cold-start after inactivity; allow it to wake before reporting an availability issue.

## Submission checks

- [x] Source pushed to GitHub.
- [x] Render service deployed on the free plan.
- [x] Atlas production database connected.
- [x] Deployment and CodeZero documentation linked.
- [x] Capture and commit genuine screenshots following [SCREENSHOTS.md](SCREENSHOTS.md).
- [x] Confirm reviewer can access the GitHub repository (verified public on 14 December 2026).
- [ ] Verify the final submission email address against the assessment instructions.
- [ ] Send the GitHub and live links before the assessment deadline.

**Never upload** database passwords, secret keys, session cookies, private account information, production connection strings or screenshots exposing them.
