# Cue

**Know your next move.**

A full-stack placement and internship application tracker designed to help students organize opportunities, monitor recruitment progress and manage important deadlines.

## Problem Statement

Students frequently apply to multiple companies while managing assessments, interviews and academic commitments. Tracking these applications across spreadsheets, emails and different platforms can become difficult.

Cue aims to provide a centralized workspace for managing the recruitment journey.

## Project Status

Under active development — **Stage 2 (database foundation) complete.**

The React and Express foundations, centralized error handling, environment validation, MongoDB connection management, the User and Application data models and the server startup lifecycle are implemented and verified as described below.

Authentication, application management, deadline tracking, the dashboard and automated tests are planned and **not yet implemented**.

## Planned Features

- Secure user registration and authentication.
- Personalized application management.
- Recruitment stage tracking.
- Upcoming and overdue deadline identification.
- Application search, filtering and sorting.
- Recruitment round notes.
- Application stage history.
- Responsive and accessible dashboard.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, JavaScript |
| Styling | Tailwind CSS (planned) |
| Backend | Node.js, Express |
| Database | MongoDB — local Community Server for development, MongoDB Atlas for production |
| ODM | Mongoose |
| Authentication | JWT, bcrypt (planned) |
| Validation | Zod (installed; request validation begins in Stage 3) |
| Testing | Jest, Supertest (planned) |
| Version Control | Git, GitHub |
| AI Development Tools | CodeZero, ChatGPT |

## Project Structure

    CUE/
    ├── client/
    │   ├── public/
    │   ├── src/
    │   └── package.json
    ├── server/
    │   ├── src/
    │   │   ├── config/
    │   │   ├── middleware/
    │   │   ├── models/
    │   │   ├── utils/
    │   │   ├── app.js
    │   │   └── server.js
    │   ├── .env.example
    │   └── package.json
    ├── docs/
    │   ├── ai-evidence/
    │   └── CODE0_USAGE.md
    ├── .gitignore
    └── README.md

## Local Development

### Prerequisites

- Node.js
- npm
- Git
- MongoDB Community Server, installed locally

The current foundation has been verified using Node.js v22.16.0 and MongoDB Community Server 8.0.40 on Windows.

### Local MongoDB

Development uses a local MongoDB Community Server.

- The MongoDB service must be running on 127.0.0.1:27017.
- The development database is named `cue`. MongoDB creates it automatically on first use.
- Keep the service bound to the loopback address. It is intended for local development only.

On Windows, the service state can be checked with:

    Get-Service MongoDB

The backend connects to MongoDB and builds the model indexes before it starts accepting HTTP requests. If the database is unreachable, it prints a fixed error message and exits with code 1.

### Backend Setup

From the project root:

    cd server
    npm ci
    if (-not (Test-Path .env)) { Copy-Item .env.example .env }

The `if` check prevents an existing `.env` file from being overwritten.

`.env.example` contains a MongoDB Atlas placeholder, which is rejected at startup if left unchanged. For local development, set the following values in `.env`:

    PORT=5000
    NODE_ENV=development
    CLIENT_URL=http://localhost:5173
    MONGODB_URI=mongodb://127.0.0.1:27017/cue

Start the backend:

    npm run dev

Backend URL: http://localhost:5000

### Frontend Setup

Open a separate terminal from the project root:

    cd client
    npm ci
    npm run dev

Frontend URL: http://localhost:5173

The frontend currently contains the initial React and Vite scaffold.

## Environment Configuration

- NODE_ENV must be development, test or production.
- PORT must be an integer between 1 and 65535.
- CLIENT_URL must be a valid HTTP or HTTPS origin without a trailing slash or path.
- Production requires an HTTPS client origin.
- MONGODB_URI must be a `mongodb://` or `mongodb+srv://` connection string with an explicit database name.
- Repeated or conflicting security options, `tls=false` and the insecure TLS options are rejected.
- Connection strings are never included in error messages or logs.
- Never commit secret environment files.

### Production

Production is intended to use MongoDB Atlas. Credentials must be supplied securely through environment variables. A production `mongodb://` string must enable TLS, and `mongodb+srv://` implies TLS.

### Automated Tests

Automated tests will use a separate, explicitly configured `cue_test` database.

- In test mode (`NODE_ENV=test`) the `.env` file is never read, so development credentials cannot be used by accident.
- The test database name must end with `_test`.
- A database name ending with `_test` is rejected in every other mode.

## Database

### Models

| Model | Fields |
|---|---|
| User | name, email (trimmed, lowercase), passwordHash, createdAt, updatedAt |
| Application | userId, company, role, employmentType, compensation, applicationUrl, applicationDate, deadline, stage, notes, stageHistory, createdAt, updatedAt |

- `passwordHash` is excluded from normal queries and from serialized users. It must look like a bcrypt hash. Password hashing is not yet implemented.
- Recruitment stages: Applied, Assessment, Interview, Offer and Rejected.
- Employment types: Internship and Full-time.
- Notes and stage history are embedded arrays limited to 100 entries each.

### Indexes

| Collection | Index | Purpose |
|---|---|---|
| users | email (unique) | Login lookup and one account per email address |
| applications | userId, createdAt (descending) | A user's applications, newest first |
| applications | userId, stage | Stage filtering and counts |
| applications | userId, deadline | Upcoming and overdue deadline queries |

## Current API

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/health | API health verification |

The health endpoint reports that the API is running. It does not query the database.

### Successful Response

    {
      "success": true,
      "data": {
        "service": "Cue API",
        "status": "healthy"
      }
    }

### Error Response

    {
      "success": false,
      "error": {
        "code": "NOT_FOUND",
        "message": "The requested resource was not found."
      }
    }

## Implemented Security Controls

- Helmet security headers.
- Restricted CORS configuration.
- Centralized JSON error handling.
- Generic public server-error responses.
- Controlled diagnostic logging.
- Defensive HTTP status validation.
- Request body size limits.
- Explicit environment validation.
- MongoDB URI validation without exposing the connection string.
- Production transport security requirements for the database connection.
- Test database isolation.
- Password hash exclusion from queries and serialization.
- API cache protection.
- Graceful shutdown with a bounded timeout.
- Git exclusion of secret environment files.

Authentication and database authorization controls will be implemented in subsequent stages.

## Testing and Verification

The frontend ESLint checks and production build have passed.

From the client directory:

    npm run lint
    npm run build

The backend foundation has been manually verified for:

| Test | Result |
|---|---|
| Health endpoint — HTTP 200 | Passed |
| Invalid JSON — HTTP 400 | Passed |
| Unknown route — HTTP 404 | Passed |
| Oversized request — HTTP 413 | Passed |
| Unsupported encoding — HTTP 415 | Passed |
| Invalid environment configuration | Passed |
| Port conflict handling | Passed |
| JavaScript syntax verification | Passed |

### Stage 2 Verification

Stage 2 was verified with temporary scripts kept outside the repository, not with a persistent automated test suite.

| Verification | Result |
|---|---|
| Implementation checks, initial run | 184 passed, 4 failed |
| Implementation checks, final run | 187 passed, 0 failed |
| Live local database checks | 22 passed, 0 failed |

The initial failures were two implementation defects, which were corrected, and two incorrect script expectations. One further incorrect expectation was converted to an informational observation.

The live checks were run against local MongoDB Community Server 8.0.40 and covered the collections and indexes, the unique email index, persistence of notes and stage history, password hash exclusion, owner-scoped queries, query planner index usage and removal of the synthetic test records.

Persistent automated backend tests using Jest and Supertest are planned.

## Current Limitations

- MongoDB Atlas production connectivity and the TLS handshake have not been verified.
- Signal delivery to a live backend has not been tested. Graceful shutdown was verified against a stubbed database module.
- The health endpoint does not check database readiness.
- Array size limits for notes and stage history are enforced on save only. Atomic updates must be limited in the service layer, which has not been implemented.
- The backend listens on all network interfaces. Its binding should be reviewed before production deployment.
- The local MongoDB service is for loopback-only development.
- Zod is installed, but request validation begins in Stage 3.
- No persistent automated tests exist yet.

The project has not been assessed as fully secure or production-ready.

## AI-Assisted Development

Cue follows a controlled AI-assisted engineering workflow involving architecture analysis, security reviews, scoped implementation, developer approval and independent verification.

CodeZero contributes to implementation and technical reviews. ChatGPT assists with planning, technical guidance and evaluation.

Detailed activity records, decisions and limitations are available in the [CodeZero Usage Documentation](docs/CODE0_USAGE.md).

## Development Roadmap

- [x] Project planning
- [x] React and Express foundation
- [x] Centralized error handling
- [x] Environment configuration validation
- [x] Initial security review and corrections
- [x] MongoDB integration and data models (Stage 2)
- [ ] Secure authentication
- [ ] Application management
- [ ] Deadline tracking and stage history
- [ ] Automated backend testing
- [ ] Dashboard and responsive interface
- [ ] Full-stack integration
- [ ] Deployment and final documentation

## Developer

**Divya Sree V**

Computer Science and Engineering — Artificial Intelligence and Machine Learning

KPR Institute of Engineering and Technology

Developed as a Software Developer Intern assessment project, emphasizing functionality, maintainability, security, responsible AI usage and independent verification.
