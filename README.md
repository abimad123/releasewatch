# ReleaseWatch

ReleaseWatch is a service health and release-readiness workspace built for Frigga Cloud Labs' Software Developer Intern technical assessment. It helps an engineering team keep service context, deployment readiness, weighted risk, incidents, and change history together.

## Problem and goals

Release changes are easier to review when service health, readiness checks, related incidents, and history are visible in one place. ReleaseWatch provides an authenticated, user-owned record of those signals, with a dashboard for a concise operational view.

## Features

- JWT registration, login, and authenticated profile retrieval; passwords are stored as bcrypt hashes.
- Owner-scoped services, manual health updates, deployments, and incidents.
- Persistent deployment readiness checklist and explicit deployment and incident lifecycle transitions.
- Deterministic deployment risk assessment using service health, environment, change type, open incidents, readiness, and rollback history.
- Owner-scoped dashboard summary and paginated read-only activity feed.
- Idempotent demo data seeding for a dedicated development database.
- Responsive React interface and automated backend/frontend tests.

Service health is manually updated; the app does not monitor cloud infrastructure. Deployment records are tracked, but software is not deployed automatically. Deployment risk is calculated by the backend using a weighted assessment; it is not a cloud-provider prediction.

## Technology

- Frontend: React, Vite, React Router, Tailwind CSS v4, Context API, Fetch API.
- Backend: Node.js, Express, Mongoose, MongoDB, JWT, bcryptjs.
- Tests: Node test runner, Supertest, mongodb-memory-server; Vitest, React Testing Library, jsdom.

## Architecture

The browser app calls the Express API at `/api/v1`. JWT bearer authentication resolves the account, and each resource query is scoped to that account. Mongoose models store users, services, deployments, incidents, and append-only activity events. The backend calculates and persists deployment risk. See [Architecture](docs/ARCHITECTURE.md), [API](docs/API.md), and [Testing](docs/TESTING.md).

## Repository layout

```text
client/                 React + Vite frontend and Vitest tests
  src/api/              Shared HTTP client
  src/context/          Authentication state
  src/components/       Shared UI and protected route
  src/layouts/          Application shell
  src/pages/            Auth, dashboard, services, deployments, incidents, activity
  src/test/             Frontend tests and setup
server/                 Express API, Mongoose models, services and tests
  src/controllers/      API handlers
  src/middleware/       Authentication, validation and error handling
  src/models/           Mongoose schemas
  src/routes/           Versioned API routes
  src/services/         Risk calculation and risk refresh
  src/seed/             Safe demo seed command
docs/                   API, architecture, testing and AI-assistance notes
screenshots/            Genuine UI screenshots for assessment evidence
```

## Screenshots

| Filename | Screenshot |
| --- | --- |
| `01-login.png` | Login page |
| `02-dashboard.png` | Dashboard |
| `03-services.png` | Services |
| `04-deployments.png` | Deployment with 4/4 checklist |
| `05-incidents.png` | Incident management |
| `06-activity.png` | Activity feed |

### Login

![ReleaseWatch login page](screenshots/01-login.png)

### Dashboard

![ReleaseWatch dashboard](screenshots/02-dashboard.png)

### Services

![ReleaseWatch services page](screenshots/03-services.png)

### Deployment readiness and risk

![Deployment with completed readiness checklist and risk](screenshots/04-deployments.png)

### Incidents

![ReleaseWatch incident management](screenshots/05-incidents.png)

### Activity feed

![ReleaseWatch activity feed](screenshots/06-activity.png)

## Prerequisites

- Node.js 20 or newer and npm.
- A MongoDB instance or MongoDB Atlas database for local app use.
- The backend tests use `mongodb-memory-server` and download/use a temporary MongoDB binary.

## Configure and run locally

Use two terminals from the repository root.

### Backend

```powershell
cd server
Copy-Item .env.example .env
# Edit .env and set MONGODB_URI and a long random JWT_SECRET.
npm install
npm run dev
```

The API listens on port `5000` by default. `CLIENT_ORIGIN` defaults to `*`; for local use set it to `http://localhost:5173`.

### Frontend

```powershell
cd client
Copy-Item .env.example .env
# The default API URL is http://localhost:5000/api/v1.
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). Set `VITE_API_BASE_URL` in `client/.env` if the backend uses a different URL. Vite environment values are public client configuration; never put server secrets there.

### Environment variables

Backend `.env` (never commit this file):

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/releasewatch
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=2h
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
```

Frontend `client/.env`:

```dotenv
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

## MongoDB and demo data

Start MongoDB locally or create a development database, then place its connection string in `server/.env`. To add demo data, set `SEED_EMAIL` and `SEED_PASSWORD` in that environment and run:

```powershell
cd server
npm run seed
```

The script hashes the demo password and creates missing demo records without deleting existing user data. It refuses to run when `NODE_ENV=production` unless `ALLOW_PRODUCTION_SEED=true` is explicitly supplied. Use a dedicated development database and leave that override unset.

## Verification

```powershell
cd server
npm test

cd ../client
npm test
npm run build
```

Full prerequisites and a manual smoke checklist are in [docs/TESTING.md](docs/TESTING.md).

## API documentation

- [Dashboard and activity API](docs/API.md)
- Other route definitions and request constraints are in `server/src/routes/` and `server/src/validators/`.

## Known limitations

- Health state is manually entered, not live monitoring.
- Deployment lifecycle changes track records only; there is no deployment executor or cloud integration.
- Risk is a deterministic weighted assessment based on available application data, not a guarantee of release safety.
- Incident status transitions are explicit, and resolved incidents cannot be reopened through the current API.
