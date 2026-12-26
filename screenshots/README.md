# Assessment screenshots

This directory currently has no application screenshots. Capture genuine browser screenshots from the locally running ReleaseWatch app after signing in with a development/demo account. Do not edit screenshots to imply unavailable data or functionality.

Capture these six views:

1. `01-login.png` — login page before signing in.
2. `02-dashboard.png` — dashboard with demo services, deployment risk, and incidents.
3. `03-services.png` — service catalog with multiple health states.
4. `04-deployment-readiness-risk.png` — deployment card showing checklist progress, score, classification, and factor breakdown.
5. `05-incidents.png` — incident list showing severity and status.
6. `06-activity.png` — read-only activity feed with timestamps and pagination.

## Capture locally

1. Start MongoDB and configure `server/.env` using the placeholder template in `server/.env.example`.
2. Set a local `SEED_EMAIL` and `SEED_PASSWORD` in that ignored `.env`, then run `npm run seed` from `server/` against the development database.
3. Start the backend (`npm run dev` from `server/`) and frontend (`npm run dev` from `client/`).
4. Open the Vite URL, capture the login page, then sign in and capture the five authenticated pages at a consistent browser size. Save the six files here with the names above.

## 2–3 minute walkthrough

Start at the dashboard and summarize service status, risk distribution, and active incidents. Open Services to show that health is manually recorded. Open a planned deployment, explain the backend-generated weighted risk and mandatory readiness checks, then show its approval/lifecycle controls. Open Incidents to show severity and status transitions. Finish at Activity to show the read-only audit history. Clarify that deployment records are not automatic cloud deployments.
