# Application and dashboard API

Use the /api prefix at http://localhost:5000 in development. Follow [authentication](AUTHENTICATION.md) for login and CSRF rotation. Send credentials on every request. For writes use the configured frontend origin and X-CSRF-Token with the current csrfToken returned by login or GET /api/auth/csrf. Send JSON bodies with Content-Type application/json. Never supply an owner. Responses use Cache-Control no-store.

| Method and path under /api | Status | data |
|---|---|---|
| POST /applications | 201 | Full application |
| GET /applications | 200 | Page of summaries |
| GET /applications/:id | 200 | Full application |
| PATCH /applications/:id | 200 | Updated application |
| DELETE /applications/:id | 200 | Object containing _id |
| POST /applications/:id/notes | 201 | Updated application |
| DELETE /applications/:id/notes/:noteId | 200 | Updated application |
| GET /dashboard | 200 | Counts and alert lists |

Success uses `{"success":true,"data":{...}}`. Both path identifiers are 24 hexadecimal characters. A missing record and a record owned by another account return the same 404.

## Create and edit

Example POST body

```json
{
  "company": "Northwind",
  "role": "Design intern",
  "employmentType": "Internship",
  "applicationDate": "2026-10-01",
  "stage": "Applied"
}
```

| Field | Rules |
|---|---|
| company, role | Required trimmed strings, 1–120 characters each |
| employmentType | Required, Internship or Full-time |
| applicationDate | Required ISO date |
| compensation | Optional trimmed text up to 100 characters |
| applicationUrl | Optional HTTP or HTTPS URL up to 2048 characters |
| deadline | Optional ISO date, null clears |
| stage | Applied (default), Assessment, Interview, Offer or Rejected |

Empty or null compensation and URL become empty strings. PATCH accepts a nonempty subset of these fields. Unknown fields, including owner, timestamps and embedded arrays, are rejected. POST a note with `{"content":"Technical round on Friday"}` (1–2000 characters after trimming).

Full records include the fields above, _id, createdAt, updatedAt, deadlineStatus, notes and stageHistory. Notes contain _id, content and createdAt. History entries contain previousStage, newStage and changedAt. Creation records a null previousStage. Skips and corrections are allowed. Sending the current stage leaves history unchanged. Each array holds up to 100 entries, including the initial history entry. Summaries replace the arrays with notesCount and stageHistoryCount.

## Deadlines

Use years 2000–2099. YYYY-MM-DD means midnight UTC. For local times send a full timestamp with seconds, optional three-digit milliseconds and Z or a numeric offset, for example 2027-03-12T23:59:00+05:30. Responses use UTC. New or changed deadlines cannot be in the past. An unchanged overdue date permits other edits.

| deadlineStatus | Rule at request time |
|---|---|
| none | No deadline, any stage |
| inactive | Offer or Rejected with a deadline |
| overdue | Active and before now |
| upcoming | Active and from now through 72 hours ahead, inclusive |
| later | Active and more than 72 hours ahead |

Applied, Assessment and Interview are active. Returning to an active stage restores alerts for the saved date.

## List and dashboard

Example GET /api/applications?search=design&deadlineStatus=upcoming&sortBy=deadline&sortOrder=asc&page=1&limit=20

Use each parameter once. Filters combine with AND. Unknown parameters are rejected.

- search matches literal text in company or role, case-insensitive, trimmed to test the 100-character limit.
- stage and employmentType accept the values above. deadlineStatus accepts only upcoming, overdue or none.
- sortBy accepts createdAt (default), applicationDate, deadline or company. sortOrder accepts desc (default) or asc. Company ignores case. Missing deadlines sort last in either direction. Ties use _id in the same direction.
- page is 1–10000 (default 1). limit is 1–100 (default 20). Both use decimal digits only.

Empty list data is `{"items":[],"pagination":{"page":1,"limit":20,"total":0,"totalPages":0}}`. Beyond the last page, items is empty and totals still reflect the filter. Page and count are separate queries and can differ during concurrent writes.

Dashboard data for an empty account

```json
{
  "total": 0,
  "stageCounts": {"Applied":0,"Assessment":0,"Interview":0,"Offer":0,"Rejected":0},
  "upcomingCount": 0,
  "overdueCount": 0,
  "upcoming": [],
  "overdue": []
}
```

Counts cover all matches. Each alert array holds up to ten summaries ordered by ascending deadline then _id, so the oldest overdue items appear first. Terminal stages remain in totals.

## Errors and consistency

Example error `{"success":false,"error":{"code":"NOT_FOUND","message":"Application or note not found."}}`

| HTTP | Handling |
|---|---|
| 400 | Correct VALIDATION_ERROR or DEADLINE_IN_PAST before submitting again |
| 401 | Sign in again |
| 403 | Check the origin and refresh the CSRF token |
| 404 NOT_FOUND | Refresh the list or record |
| 409 CONFLICT | Reload and reconcile edits after five unsuccessful conditional updates |
| 409 HISTORY_LIMIT_REACHED | No more transitions fit |
| 409 NOTES_LIMIT_REACHED | Remove a note before adding another |
| 500 | Unexpected server error. Reload to check state before retrying |

MongoDB commits a stage and its history entry together. Conditional updates check the observed stage and available capacity. Heavy contention can exhaust retries. Other fields can be overwritten by later edits. Note pushes enforce capacity in the update filter.

Search scans an owner's records. Projection removes embedded bodies before sorting. Sorting and dashboard aggregation can consume more memory as an account grows, even with page and alert limits. For larger accounts measure query plans and consider a compound userId, createdAt, _id index, disk use for eligible sorts or account limits. MongoDB facet memory limits still apply.

## Production routing

GET /api/health reports process liveness. Production serves the built UI from the same origin. API routes and their JSON 404 handler take precedence over the UI. API responses use no-store. HTML revalidates, and fingerprinted build assets under /assets can be cached for one year. Only known client routes receive the React shell. Missing assets receive a 404.
