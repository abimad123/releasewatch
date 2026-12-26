# ReleaseWatch API: Dashboard and Activity

All endpoints below require `Authorization: Bearer <JWT>` and return the standard `{ success, data, meta? }` envelope.

## Dashboard summary

`GET /api/v1/dashboard/summary` returns counts and recent records for the authenticated user's services, deployments, and incidents. Recent lists are limited to five records.

Example `data`:

```json
{
  "totalServices": 4,
  "servicesByHealth": { "healthy": 1, "degraded": 1, "down": 1, "maintenance": 1, "unknown": 0 },
  "totalDeployments": 3,
  "deploymentsByStatus": { "planned": 0, "approved": 1, "rejected": 0, "deployed": 1, "failed": 1, "rolled_back": 0 },
  "deploymentRisk": { "LOW": 1, "MEDIUM": 1, "HIGH": 1 },
  "totalActiveIncidents": 2,
  "incidentsBySeverity": { "critical": 1, "high": 1, "medium": 0, "low": 0 },
  "recentDeployments": [],
  "recentIncidents": []
}
```

Active incidents are those with `open` or `investigating` status. Missing groups are returned as zero.

## Activity feed

`GET /api/v1/activity?page=1&limit=20` returns the authenticated user's activity records, newest first.

- `page`: positive integer, defaults to `1`.
- `limit`: integer from `1` through `100`, defaults to `20`.

Example response:

```json
{
  "success": true,
  "data": [{
    "actor": { "_id": "...", "name": "Demo User", "email": "demo@example.com" },
    "action": "deployment.created",
    "entityType": "Deployment",
    "entityId": "...",
    "serviceId": "...",
    "metadata": {},
    "createdAt": "2026-01-01T12:00:00.000Z"
  }],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

## Safe demo seed

From `server/`, set `MONGODB_URI`, `SEED_EMAIL`, and `SEED_PASSWORD`, then run `npm run seed`. The script hashes the password, adds demo records only when absent, and never removes existing records. It refuses `NODE_ENV=production` unless `ALLOW_PRODUCTION_SEED=true` is explicitly set. Use a dedicated development database; do not point the seed command at production.
