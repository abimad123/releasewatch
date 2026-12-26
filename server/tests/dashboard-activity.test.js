import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/app.js';
import { setupDb, teardownDb } from './setup.js';

let base; let User; let Service; let Deployment; let Incident; let ActivityLog; let credentials;
before(async () => {
  process.env.JWT_SECRET = 'test-secret'; await setupDb(); base = request(app);
  User = (await import('../src/models/User.js')).default; Service = (await import('../src/models/Service.js')).default;
  Deployment = (await import('../src/models/Deployment.js')).default; Incident = (await import('../src/models/Incident.js')).default;
  ActivityLog = (await import('../src/models/ActivityLog.js')).default;
});
after(async () => teardownDb());
beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Service.deleteMany({}), Deployment.deleteMany({}), Incident.deleteMany({}), ActivityLog.deleteMany({})]);
  credentials = await Promise.all([
    base.post('/api/v1/auth/register').send({ name: 'Owner One', email: 'one@example.com', password: 'password123' }),
    base.post('/api/v1/auth/register').send({ name: 'Owner Two', email: 'two@example.com', password: 'password123' }),
  ]);
});
const token = (n = 0) => credentials[n].body.data.token;
const auth = (n = 0) => ({ Authorization: `Bearer ${token(n)}` });
async function makeData(n, name) {
  const service = await Service.create({ name, description: 'Sample', environment: 'production', owner: credentials[n].body.data.user.id, status: 'healthy' });
  const deployment = await Deployment.create({ owner: service.owner, serviceId: service._id, requestedBy: service.owner, version: '1.0.0', changeType: 'patch', environment: 'production', status: 'approved', risk: { score: 30, level: 'LOW', factors: [] } });
  await Incident.create({ owner: service.owner, serviceId: service._id, deploymentId: deployment._id, title: 'Latency issue', severity: 'high', status: 'investigating' });
  await ActivityLog.create({ actor: service.owner, action: 'service.created', entityType: 'Service', entityId: service._id, serviceId: service._id });
  return { service, deployment };
}

describe('Dashboard and activity feed', () => {
  it('requires authentication', async () => {
    assert.equal((await base.get('/api/v1/dashboard/summary')).status, 401);
    assert.equal((await base.get('/api/v1/activity')).status, 401);
  });
  it('returns owner-scoped counts and groupings', async () => {
    await makeData(0, 'Own service'); await makeData(1, 'Other service');
    const res = await base.get('/api/v1/dashboard/summary').set(auth());
    assert.equal(res.status, 200); assert.equal(res.body.data.totalServices, 1); assert.equal(res.body.data.totalDeployments, 1);
    assert.equal(res.body.data.totalActiveIncidents, 1); assert.equal(res.body.data.servicesByHealth.healthy, 1);
    assert.equal(res.body.data.deploymentsByStatus.approved, 1); assert.equal(res.body.data.deploymentRisk.LOW, 1);
    assert.equal(res.body.data.incidentsBySeverity.high, 1);
    assert.equal(res.body.data.recentDeployments[0].owner, credentials[0].body.data.user.id);
  });
  it('returns complete zero counts and empty arrays for an empty account', async () => {
    const data = (await base.get('/api/v1/dashboard/summary').set(auth())).body.data;
    assert.equal(data.totalServices, 0); assert.equal(data.totalDeployments, 0); assert.equal(data.totalActiveIncidents, 0);
    assert.ok(Object.values(data.servicesByHealth).every((value) => value === 0));
    assert.ok(Object.values(data.deploymentsByStatus).every((value) => value === 0));
    assert.deepEqual(data.recentDeployments, []); assert.deepEqual(data.recentIncidents, []);
  });
  it('returns only actor records newest first with pagination and a maximum limit', async () => {
    const own = await makeData(0, 'Own'); await makeData(1, 'Other');
    for (let i = 0; i < 4; i++) await ActivityLog.create({ actor: credentials[0].body.data.user.id, action: `event.${i}`, entityType: 'Service', entityId: own.service._id, serviceId: own.service._id, createdAt: new Date(Date.now() + i * 1000) });
    const first = await base.get('/api/v1/activity?page=1&limit=2').set(auth());
    assert.equal(first.status, 200); assert.equal(first.body.data.length, 2); assert.equal(first.body.meta.total, 5); assert.equal(first.body.body, undefined);
    assert.ok(new Date(first.body.data[0].createdAt) >= new Date(first.body.data[1].createdAt));
    assert.ok(first.body.data.every((item) => item.actor._id === credentials[0].body.data.user.id));
    const capped = await base.get('/api/v1/activity?limit=101').set(auth()); assert.equal(capped.status, 400);
    const badPage = await base.get('/api/v1/activity?page=0').set(auth()); assert.equal(badPage.status, 400);
  });
  it('exposes no activity write routes', async () => {
    assert.equal((await base.post('/api/v1/activity').set(auth()).send({})).status, 404);
    assert.equal((await base.patch('/api/v1/activity/507f1f77bcf86cd799439011').set(auth()).send({ action: 'fake' })).status, 404);
    assert.equal((await base.delete('/api/v1/activity/507f1f77bcf86cd799439011').set(auth())).status, 404);
  });
});
