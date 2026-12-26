# Testing and local verification

## Prerequisites

- Node.js 20 or newer and npm.
- Backend test dependencies installed with `npm install` in `server/`.
- Frontend dependencies installed with `npm install` in `client/`.
- Backend tests use `mongodb-memory-server`; the first test run may need to obtain a MongoDB binary.

## Automated checks

From the repository root, run the backend suite:

```powershell
cd server
npm test
```

Run frontend tests and build:

```powershell
cd client
npm test
npm run build
```

Automated frontend tests run in jsdom with mocked API responses and do not require a live backend. Backend integration tests use a temporary MongoDB instance.

## Seed command

Set `MONGODB_URI`, `SEED_EMAIL`, and `SEED_PASSWORD` in `server/.env`, pointing to a dedicated development database, then run:

```powershell
cd server
npm run seed
```

The script hashes the supplied password, upserts demo records by stable identifiers, and closes its database connection. It refuses production by default. Do not use production credentials or production database URIs.

## Manual smoke checklist

These checks require a running backend and MongoDB. They are manual verification and are not represented as automated test coverage.

1. Configure `server/.env`, start the API with `npm run dev`, and confirm `GET http://localhost:5000/api/v1/health` returns `{ "success": true, "data": { "ok": true } }`.
2. Configure `client/.env`, start Vite with `npm run dev`, open the displayed URL, register a local account, log out, and sign in again.
3. Create a service, edit its metadata, and manually change its health status.
4. Create a deployment, inspect its persisted checklist/risk, complete all mandatory checks, approve it, then advance its status.
5. Create an incident for an owned service; verify list/detail, update, and a valid status transition. Verify deployment risk refresh after incident or service-health changes.
6. Visit the dashboard and activity feed, check owner-only data and pagination, then sign in as a separate account and confirm it sees only its own records.

Do not interpret manually recorded service health as live monitoring or deployment status as actual software execution.
