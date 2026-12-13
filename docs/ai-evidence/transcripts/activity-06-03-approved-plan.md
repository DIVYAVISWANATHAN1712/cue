# Cue Stages 4 and 5: application management, workflow and dashboard

## Context

Baseline f67fd97. Stages 1-3 gave Cue a validated Express 5 API, MongoDB models (User, Application) and cookie authentication with CSRF protection. Stages 4 and 5 add the product's core: each signed-in user manages their own applications, tracks stage changes and notes, searches and filters them, and sees deadline alerts on a dashboard. Out of scope: frontend, new dependencies, caching, background jobs, Kanban, CSV export, commits.

## Revision after review (this document replaces the first version; same ten tasks)

1. **Concurrency.** The five-attempt compare-and-set strategy stays, but no promise is made that concurrent writers all succeed. What is verified instead: every successful transition produces accurate history, no history is lost, the array limits hold, and exhausted retries return the documented `409 CONFLICT`.
2. **Deadline classification.** The returned `deadlineStatus` is now explicitly `none | upcoming | overdue | later | inactive`. Offer and Rejected applications with a non-null deadline are `inactive` and can never be upcoming or overdue; list filters, the dashboard and the frontend contract share one definition.
3. **Performance.** Owner-scoped sorting and aggregation are acceptable at Cue's expected scale, but memory use is not described as strictly bounded; the actual trade-off and mitigations are documented.

## Approach

Everything is in `server/` plus docs. Existing conventions are reused: `authenticate`, global CSRF, `AppError`, the central error handler, the `{success, data}` / `{success, error}` envelope, controller-service-route-validator layering.

**1. Shared definitions**
- `models/Application.js`: export the field limits (company 120, role 120, compensation 100, URL 2048, note 2000), `MAX_EMBEDDED_ITEMS` (100) and `isHttpUrl`, and use them in the schema. Behaviour is unchanged; validators then reuse one source of truth.
- `utils/dates.js` (new): strict ISO 8601 parser. Accepted: `YYYY-MM-DD` (read as 00:00:00 UTC) or `YYYY-MM-DDTHH:mm:ss[.sss]` with a mandatory `Z` or `+/-HH:mm` offset. Calendar-validated (no Feb 30, hour 24, leap seconds), uppercase `T`/`Z` only, bounded to years 2000-2099, converted to a UTC instant. Anything else is rejected, never normalized.
- `utils/deadlines.js` (new): `TERMINAL_STAGES` (Offer, Rejected), `ACTIVE_STAGES`, the 72-hour window, MongoDB filter builders for upcoming and overdue, and `classifyDeadline`. The list endpoint and the dashboard both use these, so the definitions cannot drift. Definitions with one reference time `now`: upcoming = active stage and `now <= deadline <= now + 72h` (inclusive); overdue = active stage and `deadline < now`; none = null or missing deadline.
- `middleware/validate.js`: add an optional source argument (`body` default, `query`, `params`). Express 5 makes `req.query` read-only, so validated query and params are stored on `req.validated`. Body behaviour is unchanged.

**2. Validators** (`validators/applicationValidators.js`, Zod strict objects)
- Create: `company`, `role`, `employmentType` required; `compensation`, `applicationUrl` optional (`""` or `null` store `""`); `applicationDate` required; `deadline` optional or `null`; `stage` optional (default Applied).
- Patch: same fields, all optional, `deadline: null` clears, at least one field required. `userId`, `_id`, `notes`, `stageHistory`, `createdAt`, `updatedAt` and every other key are rejected as unexpected (names never echoed). MongoDB operator objects fail the type checks.
- Params: `id` and `noteId` must be 24-hex ObjectIds (400 otherwise; a well-formed id that does not exist or belongs to someone else is 404).
- List query (strings only, repeated or nested keys rejected, no number coercion beyond `^\d+$`): `search` (trimmed, max 100), `stage`, `employmentType`, `deadlineStatus` (upcoming|overdue|none), `sortBy` (createdAt|applicationDate|deadline|company), `sortOrder` (asc|desc), `page` (1..10000), `limit` (1..100, default 20).
- Note: `content` trimmed, 1-2000 characters, only that key.

**3. Services** (`services/applicationService.js`, `services/dashboardService.js`)

*Ownership.* The user id always comes from `req.auth.userId` and is a parameter of every service function. Every query has `userId` in its filter: reads, updates, deletes, note changes, counts, the dashboard. "Not found" and "belongs to someone else" are the same `404 NOT_FOUND`.

*Create.* Mongoose `create` with the owner id and, in the same insert, the initial history entry `{previousStage: null, newStage, changedAt: now}`. A non-null deadline in the past is rejected (`400 DEADLINE_IN_PAST`).

*Update (the concurrency strategy).* No read-modify-save. One atomic `findOneAndUpdate` per attempt, using compare-and-set guards inside the filter:
1. Read the owner's current `stage`, `deadline` and history length.
2. If the stage changes, the update is `$set stage` plus `$push stageHistory {previousStage: <observed stage>, newStage, changedAt}` in the same operation, with filter `{_id, userId, stage: <observed stage>, "stageHistory.99": {$exists: false}}`. The filter makes the write apply only if the stage is still what was observed (so `previousStage` is always correct) and the history still has room (so it can never exceed 100, enforced by the database, not the pre-read).
3. If the request repeats the current stage, no history entry is written; the `stage` guard still applies so the result stays consistent with what was observed.
4. A deadline equal to the stored value is "unchanged" and allowed even if overdue (the filter also pins `deadline` to the observed value); a new or changed non-null deadline in the past is `400`.
5. If nothing matched, re-read and retry. At most 5 attempts. A missing document is `404`; a full history is `409 HISTORY_LIMIT_REACHED`; exhausted attempts are `409 CONFLICT` (heavy contention can exhaust them; there is **no** guarantee that any number of concurrent writers all succeed).
Guarantees that hold under any contention: every successful stage transition writes exactly one history entry with the correct `previousStage` and `newStage`; no history entry is lost or duplicated; the history never exceeds 100 entries; a request that fails returns the documented status and changes nothing. Other fields are simple last-write-wins `$set`s.

*Notes.* Add: one `findOneAndUpdate` with filter `{_id, userId, "notes.99": {$exists: false}}` pushing `{_id: new ObjectId, content, createdAt: now}` (server-generated id and time). No match -> `409 NOTES_LIMIT_REACHED` if the application exists for this owner, else `404`. Remove: `$pull` by `_id` with filter `{_id, userId, "notes._id": noteId}`; no match -> `404`.

*Delete.* `findOneAndDelete({_id, userId})`.

*List.* Filter built only from validated fields; `search` is regex-escaped literal text matched case-insensitively against company or role. One aggregation per page: `$match` (owner and filters), an early `$project` to summary fields plus `notesCount` and `stageHistoryCount` (so notes and history bodies do not travel through the sort), `$sort`, `$skip`, `$limit`; a separate owner-scoped `countDocuments` gives the total. Sort is always followed by an `_id` tie-breaker in the same direction. Sorting by `deadline` places applications without a deadline last in both directions (a presence key); `company` sorts case-insensitively (collation). Response: `{items, pagination: {page, limit, total, totalPages}}`; empty results keep the same shape (`total: 0, totalPages: 0`); a page past the end returns empty `items`.

*Returned `deadlineStatus` (one definition for list items, the dashboard and the frontend contract).* Computed with the request's single reference time `now`:
- `none`: the deadline is null or absent (any stage).
- `inactive`: the application is in a terminal stage (Offer or Rejected) and has a non-null deadline. The deadline is kept and returned, but alerts never apply, so these applications are never `upcoming` or `overdue`.
- `overdue`: active stage and `deadline < now`.
- `upcoming`: active stage and `now <= deadline <= now + 72h`.
- `later`: active stage and `deadline > now + 72h`.
The list filter `deadlineStatus` accepts only `upcoming`, `overdue` and `none`, and uses the same filter builders as the dashboard, so `upcoming` and `overdue` can never return a terminal-stage application and `none` returns exactly the null-deadline applications. Terminal-stage applications with a deadline match no filter value and are shown as `inactive`. Correcting the stage back to an active one makes the same deadline alert again.

*Dashboard.* One reference time per request, one `$facet` aggregation scoped by `userId`: stage counts (all five stages always present, zero-filled), `total`, upcoming and overdue counts, and bounded item lists (10 each; upcoming soonest first, overdue most overdue first, `_id` tie-break). No caching or background work.

*Indexes and performance.* No new index. `{userId, createdAt}`, `{userId, stage}` and `{userId, deadline}` serve the owner-scoped match, stage counts and deadline ranges. The trade-off, stated plainly: sorting (including the `_id` tie-breaker, which no index covers) and the dashboard `$facet` work in memory over the documents that match one user's filter, so cost and memory grow with how many applications that user owns and how large each is (up to 100 notes of 2000 characters and 100 history entries per application). Memory use is therefore **not** strictly bounded. Two mitigations are built in: the list projects away notes and history before sorting, and each page is capped at 100 items. At the expected scale (tens to a few hundred applications per user) this is acceptable. If a user ever has thousands, the next steps are an index on `{userId, createdAt, _id}`, `allowDiskUse`, and a per-user application cap. The regex search is an owner-scoped scan, not an indexed lookup.

**4. HTTP layer**
`controllers/applicationController.js`, `controllers/dashboardController.js` (thin), `routes/applicationRoutes.js` (`router.use(authenticate)` then validate then controller), `routes/dashboardRoutes.js`, mounted in `app.js` at `/api/applications` and `/api/dashboard` before `notFound`. CSRF protection stays the existing global middleware. Status codes: 201 for creation and note creation; 200 for read, update and delete; 400, 401, 403, 404, 409 as specified; unexpected database errors are not caught in services, so they reach the central handler as generic 500s.

**5. Verification, documentation, staging**
- `server/verification/stage45-verify.mjs` and `stage45-helpers.mjs` (new, in the repository): a temporary verification script, secret-free (synthetic secrets are generated at run time, nothing is printed), path-independent, with documented prerequisites. It is **not** the Stage 6 test suite. It runs the real app against the isolated `cue_test` database and has a `--hygiene` mode for the staging checks.
- Docs: `docs/API.md` (new), `README.md`, `docs/CODE0_USAGE.md` (Activity 06), `docs/ai-evidence/activity-06-application-management.md`, and verbatim transcripts plus an exact copy of this plan under `docs/ai-evidence/transcripts/`.
- Staging by explicit path only, after checks pass. No commit, no push.

## Risks

- `date-only` values are 00:00:00 UTC. Clients that mean a local end-of-day should send a full timestamp with an offset.
- Searching by regex scans one user's applications. That is acceptable at this scale and not indexed.
- Under heavy contention on one application a stage update can exhaust its five attempts and receive `409 CONFLICT`; nothing is changed in that case and the client reloads and retries. No guarantee is made that concurrent writers all succeed, only that every successful transition is recorded accurately and the limits hold.
- HTTP-level time boundaries cannot be controlled from a test, so the exact 72-hour and "now" boundaries are verified at the service layer with an injected reference time against the real database; this is stated plainly in the report.
- The running development backend uses `node --watch`, so it restarts whenever files change; it is not stopped or touched otherwise.
- Verification writes synthetic users and applications only to `cue_test` and removes them by exact id; nothing is dropped.

## Undo

`git restore server/src/app.js server/src/models/Application.js server/src/middleware/validate.js README.md docs/CODE0_USAGE.md`; delete the new controllers, services, routes, validators, utils, `server/verification/` and the new docs files. Nothing is committed.

## Verification

Commands, from the repository root:
1. `node server/verification/stage45-verify.mjs` (real app, real MongoDB `cue_test`, synthetic users and secrets, cleanup in `finally` blocks, independent leftover check, development database counts compared before and after).
2. `git status --short`
3. `cp "C:/Users/DIVYA V/.code0/plans/cue-stage45-application-management.md" docs/ai-evidence/transcripts/activity-06-03-approved-plan.md`
4. `git add` with these 22 explicit paths, then `git diff --cached --check`, `git diff --cached --stat`, `git diff --cached --name-only` and `git status --short`:
   - Modified: `server/src/app.js`, `server/src/models/Application.js`, `server/src/middleware/validate.js`, `README.md`, `docs/CODE0_USAGE.md`.
   - New implementation: `server/src/controllers/applicationController.js`, `server/src/controllers/dashboardController.js`, `server/src/services/applicationService.js`, `server/src/services/dashboardService.js`, `server/src/routes/applicationRoutes.js`, `server/src/routes/dashboardRoutes.js`, `server/src/validators/applicationValidators.js`, `server/src/utils/dates.js`, `server/src/utils/deadlines.js`.
   - New verification: `server/verification/stage45-helpers.mjs`, `server/verification/stage45-verify.mjs`.
   - New documentation: `docs/API.md`, `docs/ai-evidence/activity-06-application-management.md`, `docs/ai-evidence/transcripts/activity-06-01-original-task-prompt.md`, `docs/ai-evidence/transcripts/activity-06-02-plan-messages.md`, `docs/ai-evidence/transcripts/activity-06-03-approved-plan.md`, `docs/ai-evidence/transcripts/activity-06-04-implementation-report.md`.
5. `node server/verification/stage45-verify.mjs --hygiene` (secret scan of the staged files, `.env` ignored and untracked, no forbidden paths).
