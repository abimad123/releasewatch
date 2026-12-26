# ReleaseWatch architecture

## Components and request flow

```mermaid
flowchart LR
  Browser[React + Vite client] -->|JSON + Bearer JWT| API[Express API /api/v1]
  API --> Auth[JWT authentication and validation]
  Auth --> Controllers[Owner-scoped controllers]
  Controllers --> Models[Mongoose models]
  Models --> Mongo[(MongoDB)]
  Controllers --> Risk[Risk assessment service]
  Risk --> Models
  Controllers --> Audit[ActivityLog append-only writer]
  Audit --> Mongo
  Browser -->|summary and list requests| API
```

The React frontend uses React Router for pages, Context API for the authenticated session, and a shared Fetch client for JSON requests and bearer-token handling. The client displays server-calculated risk and relies on the API for validation and authorization.

The Express API mounts versioned route modules for auth, services, deployments, incidents, dashboard, and activity. Validation middleware checks route parameters and bodies. Authentication verifies the JWT and loads the referenced user. Controllers use `req.user._id` in resource filters; cross-user resource access returns 404.

Mongoose persists `User`, `Service`, `Deployment`, `Incident`, and `ActivityLog` documents. A user owns services, deployments, and incidents. A deployment references its service; an incident references its service and may reference a deployment for that same service. Activity events identify an actor, entity, and optional service. The activity feed filters by actor because the current schema has no independent `owner` field.

## Risk assessment flow

The `riskAssessment` service normalizes factors, applies fixed weights, calculates a rounded 0–100 score, and assigns LOW, MEDIUM, or HIGH. Deployment creation and readiness/lifecycle changes calculate and persist risk. Incident changes and service health updates call `deploymentRiskUpdater`, which recalculates deployments in `planned`, `approved`, `deployed`, or `failed` states. Rejected and rolled-back deployments are terminal history and are not refreshed. Risk input validation rejects invalid or missing data instead of treating it as zero.

| Factor | Weight |
| --- | ---: |
| Environment | 0.30 |
| Change type | 0.20 |
| Service health | 0.20 |
| Open incidents | 0.15 |
| Incomplete mandatory checklist | 0.10 |
| Rollback history | 0.05 |

Score formula: `round(100 * sum(weight * normalizedFactor))`. LOW is below 40; MEDIUM is 40–69; HIGH is 70 or above. Normalization maps: development/staging/production = 0.1/0.5/1; patch/minor/major/hotfix = 0.2/0.4/0.8/1; healthy/unknown/maintenance/degraded/down = 0/0.5/0.6/0.8/1. Open incidents are `open` and `investigating`, capped at five for normalization; incomplete mandatory checks are capped at four; previous rollbacks are capped at three. These are application assessment mappings, not external telemetry.

## Activity and dashboard

Controllers append activity events for supported service, deployment, and incident actions through `ActivityLog.record`. There is no public activity write route. `GET /api/v1/activity` filters by the current actor and paginates newest-first.

`GET /api/v1/dashboard/summary` runs owner-filtered counts and group aggregations across services, deployments, and incidents, then retrieves up to five recent deployment and incident documents. Missing groups are returned as zero. The client also requests the user's services to resolve service names for recent deployment rows.

## Operational boundaries

Health is manually recorded. Deployment approval and lifecycle actions update records only. ReleaseWatch does not execute deployments, query cloud providers, or provide live monitoring.
