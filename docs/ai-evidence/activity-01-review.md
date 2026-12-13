'll start by mapping the repository structure and git state. I won't open any .env file.


Listed files in
cue

Checked the working tree

Read the overview of
cue
Thought
The index has nothing for this repo, and there are no commits yet, so I'll work from the working tree. Next I'll list the folders.


Listed 3 directories

Read
.gitignore

Read
README.md
Thought
The root README.md is empty. Next I'll read the server files, skipping .env.


Found files matching
**/*

Read 4 files
Thought
Next I'll go through the client.


Checking
ignore rules and tracked files (read-only)

Found files matching
**/*

Read 5 files
Thought
Git ignores server/.env, and server/.env.example is correctly not ignored. Next I'll read the client sources, the public folder and the lockfile resolved versions.


Read
main.jsx

Read
App.jsx

Listed files in
public

Searched for
"node_modules/(express|helmet|cors|dotenv|react…

Searched for
"engines"|"node":
Thought for 1s

Ran
Dry-run git add, check Node version and file si…

Ran
In-memory smoke test of app.js headers, CORS, e…
Thought
One more read-only check: which Node versions the client toolchain requires, so I can recommend an engines value.


Searched for
"node_modules/(vite|eslint|@vitejs/plugin-react…
Thought

Made a note for later
Cue: architecture and security review
I changed no files and installed nothing. I haven't run npm audit, so I haven't checked the dependencies for known vulnerabilities. I didn't open server/.env. I only confirmed that Git ignores it.

What I actually checked
Check	Result
git check-ignore on server/.env, client/.env, both node_modules, client/dist	All ignored. server/.env.example is correctly not ignored.
git add -n . (dry run)	23 files would be added. No .env, node_modules or dist; only server/.env.example.
Smoke test of app.js in memory on a random port (it doesn't import server.js, so it never reads .env), with NODE_ENV unset and with production	Results are cited in the findings below.
Jest/ESM friction, csurf, express-mongo-sanitize and Tailwind–Vite compatibility	Not tested. These come from my own knowledge, and I mark them below.
Strengths (confirmed)
app.js / server.js split. server/src/app.js exports the app without listening, so Supertest can import it.
x-powered-by. It is absent.
Helmet. CSP, HSTS and nosniff headers are present.
CORS. It is pinned to one origin. A request from http://evil.example gets back http://localhost:5173, not its own origin, and a preflight is answered with the same pinned origin.
Dependencies. All 4 server dependencies are used, and the resolved lockfile versions match package.json.
Git. Nothing sensitive is stageable.
Findings in the current repository
Critical: none.

High

H1. No error handler. server/src/app.js:36-45 ends at the 404 handler.
Malformed JSON returns 400 as HTML and an oversized body returns 413 as HTML. Both break the {success, error:{code,message}} format the 404 handler sets.
With NODE_ENV unset, the response body contains the full stack trace with absolute file paths and the request body. .env.example sets NODE_ENV=development, so this is the default.
With NODE_ENV=production the body is just "Bad Request", but the stack is still written to stderr.
I rate it High because it is a security leak outside production and because every Zod and Mongoose error will flow through this path.
Medium

M1. Configuration is read at import time with silent fallbacks.
app.js:17 reads process.env.CLIENT_URL when the module loads. This only works because server.js:2 imports dotenv/config first.
Tests that import app.js skip dotenv and silently get the fallback.
In production, a missing CLIENT_URL quietly pins CORS to localhost.
cors echoes the configured string verbatim, so a trailing slash in CLIENT_URL would never match the browser's Origin.
.env.example lists only 3 variables.
M2. server.js has no startup or shutdown lifecycle. There is no place for await connectDB() before listen. There is also no SIGTERM shutdown, which hosts send on every deploy.
M3. The root README.md is 0 bytes. docs/ is empty and client/README.md is the untouched Vite template. For an assessment this is a deliverable.
Low

L1. The API sends a weak ETag and no Cache-Control. Per-user data should be no-store, and students often use shared machines.
L2. The 100 KB JSON limit is generous for text notes, and express.json runs before any rate limiter. Consider 16–32 KB.
L3. @types/react and @types/react-dom (client/package.json:18-19) are unused in a JavaScript project.
L4. server/package.json has an empty author, empty keywords and no engines field. Vite 8 needs Node ^20.19.0 || >=22.12.0. You have 22.16.0, so there's no current problem. Add engines and an .nvmrc.
L5. Vite template leftovers remain:
client/src/App.jsx, client/src/App.css, client/src/assets/* and client/public/icons.svg.
<title>client</title> in client/index.html.
client/vite.config.js has no /api proxy.
L6. client/.gitignore duplicates the root file, and its !.vscode/extensions.json can't take effect because the root ignores .vscode/. The root .env.* rule would also ignore a committed client/.env.production. Add a .gitattributes with * text=auto eol=lf to avoid CRLF noise on Windows.
L7. There are zero commits. The first few commits will be what reviewers read, so make them clean.
L8. app.js, server.js and .gitignore start with a stray blank line.
Problems with the planned architecture (not yet in code)
High

P1. Cookie auth plus separate client and API hosts.
It works on localhost, where both are same-site. On typical split hosting (for example Vercel and Render) the cookie becomes cross-site. It then needs SameSite=None; Secure, and Safari, and increasingly Chrome, block such cookies. Login would work in development and fail in production.
Decide the topology now. My recommendation is to proxy /api through Vite in development and through a rewrite or reverse proxy in production, so the browser sees one origin. Serving the built client from Express also works.
This also lets you use SameSite=Lax or Strict.
Medium

P2. CSRF.
I believe csurf is deprecated, so I'd avoid it.
With SameSite cookies, a single pinned CORS origin and a JSON-only API, an Origin check on POST, PUT, PATCH and DELETE covers most of the risk. It should also require Content-Type: application/json.
A double-submit token (for example csrf-csrf) is more code. It also needs Axios plumbing on the client.
You listed CSRF explicitly, so this is your call.
P3. Mongo sanitisation. I believe express-mongo-sanitize breaks on Express 5, because req.query is a getter there. This is unverified. Instead:
Use strict Zod types so {"email":{"$ne":null}} is rejected.
Add Mongoose sanitizeFilter.
Escape regex input in search.
Whitelist sort fields and cap limit.
P4. Jest with "type":"module". Jest's ESM support needs --experimental-vm-modules, and the jest.mock workaround is awkward. This is unverified. Supertest tests without mocking should work, but Vitest, which your client already depends on, has less friction.
P5. Rate limiting behind a proxy. Without trust proxy, every client appears to have the proxy's IP. Key the login limiter on IP plus normalised email.
P6. Auth details to build in from the start:
JWT: jwt.verify with algorithms:['HS256'], a secret of at least 32 bytes, and only sub in the payload.
Cookie: httpOnly, Secure in production, maxAge matching the JWT expiry, and the same options when clearing it on logout.
bcrypt: cost 12, with Zod max(72) on passwords because bcrypt silently truncates beyond 72 bytes.
Login: normalise emails and add a unique index. Return one identical error for an unknown email and a wrong password, and compare against a dummy hash when the user is not found.
The frontend can't read an HttpOnly cookie. It needs a GET /api/auth/me call on load and a loading state before ProtectedRoute decides.
P7. Data model decisions:
Always query by {_id, user: req.user.id} and return 404 for other users' documents.
Validate ObjectIds so a bad one gives 400 rather than a 500 CastError.
Never spread req.body into Mongoose, because users must not be able to set user or stageHistory.
Embed stage history in the application document, with timestamps set by the server.
Update the current stage and push the history entry in one atomic findOneAndUpdate, so the two can't drift.
Store deadlines as UTC Date. Define the terminal stages (Offer, Rejected, Withdrawn) up front so "overdue" excludes them.
Add indexes on {user, deadline} and {user, stage}.
Recommended backend structure
server/src/
  app.js                 # middleware order, routes, notFound, errorHandler
  server.js              # env → connectDB → listen → graceful shutdown
  config/    env.js (dotenv + Zod, fail fast), db.js
  models/    User.js, Application.js
  routes/    index.js, auth.routes.js, applications.routes.js, dashboard.routes.js
  controllers/           # thin: validate → query → respond
  validators/            # Zod schemas
  middleware/ auth.js, validate.js, rateLimit.js, originCheck.js, notFound.js, errorHandler.js
  utils/     AppError.js, cookies.js, deadlines.js   # deadlines.js is pure, easy to unit-test
server/tests/
Middleware order: helmet → cors → rateLimit → json → cookieParser → originCheck → routes → notFound → errorHandler.

I'd skip a services layer until the controllers actually get large.

Most important automated tests, in priority order
Error contract. Malformed JSON gives a JSON 400, an oversized body gives a JSON 413, an unknown error gives a generic 500, and none of them leak a stack trace. Today this would fail, which I confirmed above.
Auth.
Register rejects a duplicate email.
A wrong password and an unknown email return the same 401.
The cookie carries HttpOnly and SameSite attributes.
Logout clears the cookie.
A missing, tampered, expired or alg:none token gets 401.
Cross-user isolation. User B gets 404 for user A's application on read, update and delete, and the list returns only their own.
Injection and validation. A login body of {email:{$ne:null}} returns 400, a bad ObjectId returns 400 rather than 500, and extra fields such as user are ignored.
Stage history. Creating an application seeds the first entry, a stage change appends one with a server timestamp, and an invalid stage returns 400.
Deadlines. Test exactly 72h, 72h+1ms and just overdue, and check that terminal stages are excluded. Use an injected clock or fake timers.
Search, sort and pagination. Regex characters like .* and ( don't throw, sort fields are whitelisted and limit is capped.
CSRF and CORS. A foreign Origin on a mutating request gets 403, and only the allowed origin gets CORS headers.
Rate limit. The N+1th login attempt gets 429.
Env validation. Startup throws on a missing JWT_SECRET/MONGODB_URI or a malformed CLIENT_URL.
Run the tests against mongodb-memory-server or a dedicated test database, never against dev data. mongodb-memory-server downloads a MongoDB binary on its first run, so it needs network access then.

Proposed improvement plan (nothing started)
Phase 1, before any auth or DB:
Add config/env.js and expand .env.example.
Add the error handler and AppError, and move the 404 handler into middleware.
Add Cache-Control: no-store on /api, trust proxy via an env variable, and a lower body limit.
Set up the test harness with tests for health, 404, the error contract and CORS.
Add the Vite /api proxy and clean up the template.
Write the README, add .gitattributes, and make the first commits.
Phase 2: Mongoose connection with startup order and graceful shutdown, then the User model and auth (register, login, logout, me).
Phase 3: Application CRUD, stage history, deadlines, and the isolation tests.
Phase 4: Search, filter, sort, pagination and dashboard stats.
Phase 5: Frontend: Tailwind, Router, Axios, auth bootstrap, forms, accessibility and responsive layout, then deployment.
What I need from you
Approval: may I start Phase 1? It is a few small changes. Phases 2–5 are larger, so I'd write a formal plan for you to approve before building any of them.
Topology: do you want one origin via a proxy or rewrite (my recommendation), or two separate hosts?
Test runner: Jest with the ESM flag as planned, or Vitest?
CSRF: Origin check plus SameSite (my recommendation), or a double-submit token?
4m 21s · 30k tokens · 29 tools