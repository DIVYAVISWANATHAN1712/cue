# Cue

**Know your next move.**

A full-stack placement and internship application tracker designed to help students organize opportunities, monitor recruitment progress and manage important deadlines.

## Problem Statement

Students frequently apply to multiple companies while managing assessments, interviews and academic commitments. Tracking these applications across spreadsheets, emails and different platforms can become difficult.

Cue aims to provide a centralized workspace for managing the recruitment journey.

## Project Status

Under active development — Project Foundation.

The React and Express foundations are implemented and verified. Database integration, authentication and application management are upcoming milestones.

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
| Database | MongoDB Atlas (planned) |
| ODM | Mongoose (planned) |
| Authentication | JWT, bcrypt (planned) |
| Validation | Zod (planned) |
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

The current foundation has been verified using Node.js v22.16.0 on Windows.

### Backend Setup

From the project root:

    cd server
    npm ci
    Copy-Item .env.example .env

Configure the local environment:

    PORT=5000
    NODE_ENV=development
    CLIENT_URL=http://localhost:5173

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
- Never commit secret environment files.

## Current API

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/health | API health verification |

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
- API cache protection.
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

Persistent automated backend tests using Jest and Supertest are planned.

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
- [ ] MongoDB integration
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