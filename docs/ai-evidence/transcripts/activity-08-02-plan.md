# Cue Stages 7 and 8 — Quiet Premium frontend

Branch: main

## Context

Clean baseline 1b53e43. Extend the existing JavaScript client against the inspected Express contracts. Preserve backend behavior, tests and verification scripts. No deployment, staging, commit or push.

## Checkpoints

1. **Set up the client and visual system.** Create directories first. In client/package.json and package-lock.json retain React 19 and Vite 8, add React Router DOM, Axios, Phosphor React and local Fontsource packages for variable Inter and Instrument Serif 400 (both OFL-1.1, retain notices). Add Tailwind CSS and its Vite plugin as dev dependencies. Configure vite.config.js for same-origin /api to localhost:5000, preserving Origin. Replace starter branding in index.html and public/favicon.svg. Use src/index.css and App.css for the approved palette, spacing, type fallbacks, focus, contrast, motion and responsive rules.

2. **Connect sessions and protected navigation.** Under client/src, api/client.js and api/cue.js unwrap success/data and normalize error.code safely. Bootstrap /auth/me and /auth/csrf, keep X-CSRF-Token in memory, coalesce refreshes, use rotated auth tokens, clear on logout. Replay once only for 403 CSRF_TOKEN_INVALID in the same session. Never replay origin, timeout, network or server failures. Distinguish invalid credentials from expired sessions. auth/AuthProvider.jsx, hooks/useAuth.js, hooks/useResource.js and auth/ProtectedRoute.jsx isolate sessions and cancel stale requests. main.jsx and App.jsx wire public /login and /register, protected /dashboard, /applications, /applications/new, /applications/:id and /applications/:id/edit, root redirect and missing-route recovery.

3. **Build authentication screens and workspace shell.** Use pages/AuthPage.jsx, components/PathwayArt.jsx (replaceable local SVG sage ribbon and sphere), Shell.jsx, Fields.jsx, Feedback.jsx and ConfirmDialog.jsx. Split editorial desktop layout, form-first mobile, accessible password controls, byte-aware validation, cue. branding and Know your next move. Include focus restoration, live feedback and keyboard navigation. Check registration, login, reload, expired sessions and logout.

4. **Build the dashboard and searchable applications list.** pages/Dashboard.jsx, Applications.jsx and components/DeadlinePanel.jsx, StageDistribution.jsx, ApplicationRow.jsx, Filters.jsx, StageBadge.jsx. Pair the next real deadline on midnight with compact statistics and a stage breakdown. Show dated greeting, both bounded alert lists with full counts, quick add and recent records. Use URL-backed search, stage, employment type, supported deadline filters, sorting and pagination. Show initials, textual statuses and mobile rows. Handle missing, empty, loading and failed data without invented numbers.

5. **Complete application editing and workflow.** pages/ApplicationForm.jsx, ApplicationDetail.jsx, components/StageHistory.jsx, Notes.jsx, lib/dates.js and lib/applications.js. Mirror strict fields and limits, send changed fields only, keep application dates stable and convert local deadline instants to UTC. Preserve unchanged overdue deadlines. Support confirmed deletion, editing, safe links, stage changes, chronological transitions, note creation/removal and conflict recovery. Summary rows show current position only. Detail progress uses actual history for corrections and skips. Refresh relevant data after writes.

6. **Add the accessible pipeline board.** components/PipelineBoard.jsx uses /applications?view=board, independent pagination per visible stage, shared filters and keyboard-operable stage controls. Reconcile counts and moves after successful PATCH. No drag dependency. If core checks pass and time permits, add components/DeadlineCalendar.jsx as a clearly scoped view of real dated applications with pagination. Omit it if completeness cannot be communicated.

7. **Verify contracts, integration and responsive behavior.** Use client/verification/contracts.test.mjs with Node built-ins for token retry limits, dates and workflow mapping. client/verification/integration.mjs exercises the real Express app through a temporary Vite proxy with synthetic secrets set before imports, local cue_test guards and exact run-owned cleanup in finally. Exercise auth, cookie persistence, logout, mutations, CRUD, filters, ordering, paging, notes, stage changes and dashboard counts. Keep server code and tests untouched. Run lint and build. Check desktop, tablet and mobile, keyboard focus, dialogs, reduced motion, contrast, overflow and state transitions in an available browser. Record unperformed checks explicitly.

8. **Document delivery and acceptance.** Update README.md, docs/DESIGN.md and docs/CODE0_USAGE.md. Add docs/ai-evidence/activity-08-frontend.md and transcripts/activity-08-01-prompt.md, activity-08-02-plan.md and activity-08-03-report.md under docs/ai-evidence. Identify providers and separate automated checks, user evidence, browser observations and limitations. Review the diff and leave changes uncommitted.

## Risks and rollback

Dashboard alerts are capped at ten per category. Use list queries for broader views. Respect inactive terminal deadlines and 409 limits. Never log tokens, passwords or raw Axios errors. Stop for a demonstrated backend defect. On a Windows helper failure preserve progress and give the exact remaining PowerShell commands. To undo, revert only this work’s tracked hunks and remove only its newly created files, preserving unrelated edits.

## Verification and setup commands

Editorial note — local paths have been made relative to the repository root for privacy.

Use the development server command only for interactive checks with a safe local backend. The isolated integration runner owns and closes its temporary listeners. A clean backend diff, lint, build, contract and integration results and an honest browser checklist form the acceptance record.

```powershell
git status --short
New-Item -ItemType Directory -Force -Path '.\client\src\api', '.\client\src\auth', '.\client\src\components', '.\client\src\hooks', '.\client\src\pages', '.\client\src\lib', '.\client\verification'
npm.cmd --prefix '.\client' install react-router-dom axios @phosphor-icons/react @fontsource-variable/inter @fontsource/instrument-serif --no-audit --no-fund
npm.cmd --prefix '.\client' install -D tailwindcss @tailwindcss/vite --no-audit --no-fund
npm.cmd --prefix '.\client' ls --depth=0
npm.cmd --prefix '.\client' run lint
npm.cmd --prefix '.\client' run build
npm.cmd --prefix '.\client' run dev -- --host localhost --port 5173 --strictPort
node --test '.\client\verification\contracts.test.mjs'
node '.\client\verification\integration.mjs'
git diff --check
git diff --stat
git diff --exit-code -- server
```
