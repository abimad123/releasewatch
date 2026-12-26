import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/app.js';
import { setupDb, teardownDb } from './setup.js';

let base; let User; let Deployment; let credentials; let serviceIds;
before(async () => {
  process.env.JWT_SECRET = 'test-secret'; await setupDb(); base = request(app);
  User = (await import('../src/models/User.js')).default;
  Deployment = (await import('../src/models/Deployment.js')).default;
});
after(async () => teardownDb());
beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Deployment.deleteMany({})]);
  credentials = await Promise.all([
    base.post('/api/v1/auth/register').send({ name: 'Owner One', email: 'one@example.com', password: 'password123' }),
    base.post('/api/v1/auth/register').send({ name: 'Owner Two', email: 'two@example.com', password: 'password123' }),
  ]);
  serviceIds = [];
  for (let i = 0; i < 2; i++) {
    const res = await base.post('/api/v1/services').set(auth(i)).send({ name: `API ${i}`, description: 'Service', environment: 'production' });
    serviceIds.push(res.body.data.id);
  }
});
const token = (i = 0) => credentials[i].body.data.token;
const auth = (i = 0) => ({ Authorization: `Bearer ${token(i)}` });
const createIncident = (i = 0, extra = {}) => base.post('/api/v1/incidents').set(auth(i)).send({ serviceId: serviceIds[i], title: 'Elevated latency', severity: 'high', description: 'Latency increased', ...extra });
async function createDeployment() {
  const response = await base.post('/api/v1/deployments').set(auth()).send({ serviceId: serviceIds[0], version: '1.0.0', changeType: 'minor', environment: 'production' });
  return response.body.data;
}

describe('Incidents API and deployment risk integration', () => {
  it('requires authentication for all incident routes', async () => {
    const id = '507f1f77bcf86cd799439011';
    const responses = await Promise.all([base.get('/api/v1/incidents'), base.post('/api/v1/incidents').send({}), base.get(`/api/v1/incidents/${id}`), base.patch(`/api/v1/incidents/${id}`).send({ title: 'New title' }), base.patch(`/api/v1/incidents/${id}/status`).send({ status: 'resolved' })]);
    assert.ok(responses.every((response) => response.status === 401));
  });
  it('creates, retrieves, and lists only the owner incidents', async () => {
    const own = await createIncident(); assert.equal(own.status, 201);
    await createIncident(1, { title: 'Other incident' });
    assert.equal((await base.get(`/api/v1/incidents/${own.body.data._id}`).set(auth())).status, 200);
    assert.equal((await base.get('/api/v1/incidents').set(auth())).body.data.length, 1);
  });
  it('prevents cross-user access, updates, and foreign service/deployment associations', async () => {
    const own = await createIncident(); const id = own.body.data._id;
    assert.equal((await base.get(`/api/v1/incidents/${id}`).set(auth(1))).status, 404);
    assert.equal((await base.patch(`/api/v1/incidents/${id}`).set(auth(1)).send({ title: 'Hacked title' })).status, 404);
    assert.equal((await createIncident(0, { serviceId: serviceIds[1] })).status, 404);
    const foreignDeployment = await base.post('/api/v1/deployments').set(auth(1)).send({ serviceId: serviceIds[1], version: '1.0.0', changeType: 'patch', environment: 'staging' });
    assert.equal((await createIncident(0, { deploymentId: foreignDeployment.body.data._id })).status, 404);
  });
  it('validates IDs, required fields, severity and supported fields', async () => {
    assert.equal((await base.get('/api/v1/incidents/not-an-id').set(auth())).status, 400);
    assert.equal((await base.post('/api/v1/incidents').set(auth()).send({ serviceId: serviceIds[0], title: 'x', severity: 'urgent' })).status, 400);
    assert.equal((await createIncident(0, { owner: credentials[1].body.data.user.id })).status, 400);
    const own = await createIncident();
    assert.equal((await base.patch(`/api/v1/incidents/${own.body.data._id}`).set(auth()).send({})).status, 400);
  });
  it('enforces explicit status transitions and records resolution', async () => {
    const created = await createIncident(); const id = created.body.data._id;
    assert.equal((await base.patch(`/api/v1/incidents/${id}/status`).set(auth()).send({ status: 'open' })).status, 409);
    assert.equal((await base.patch(`/api/v1/incidents/${id}/status`).set(auth()).send({ status: 'investigating' })).status, 200);
    assert.equal((await base.patch(`/api/v1/incidents/${id}/status`).set(auth()).send({ status: 'resolved' })).body.data.status, 'resolved');
    assert.ok((await base.get(`/api/v1/incidents/${id}`).set(auth())).body.data.resolvedAt);
    assert.equal((await base.patch(`/api/v1/incidents/${id}/status`).set(auth()).send({ status: 'open' })).status, 409);
  });
  it('recalculates risk on incident open/resolution and service health change', async () => {
    const deployment = await createDeployment(); const id = deployment._id;
    const baseScore = deployment.risk.score;
    const incident = await createIncident();
    const afterOpen = await base.get(`/api/v1/deployments/${id}`).set(auth());
    assert.ok(afterOpen.body.data.risk.score > baseScore);
    assert.equal(afterOpen.body.data.risk.factors.find((factor) => factor.key === 'openIncidents').normalized, 0.2);
    await base.patch(`/api/v1/incidents/${incident.body.data._id}/status`).set(auth()).send({ status: 'resolved' });
    const afterResolve = await base.get(`/api/v1/deployments/${id}`).set(auth());
    assert.equal(afterResolve.body.data.risk.factors.find((factor) => factor.key === 'openIncidents').normalized, 0);
    const beforeHealth = afterResolve.body.data.risk.score;
    await base.patch(`/api/v1/services/${serviceIds[0]}/health`).set(auth()).send({ status: 'down', healthNote: 'Outage' });
    const afterHealth = await base.get(`/api/v1/deployments/${id}`).set(auth());
    assert.ok(afterHealth.body.data.risk.score > beforeHealth);
    assert.equal(afterHealth.body.data.risk.factors.find((factor) => factor.key === 'serviceHealth').normalized, 1);
  });
  it('recalculates only active deployment statuses', async () => {
    const deployment = await createDeployment();
    await Deployment.findByIdAndUpdate(deployment._id, { status: 'rejected' });
    const before = (await Deployment.findById(deployment._id)).risk.score;
    await createIncident();
    const afterRisk = (await Deployment.findById(deployment._id)).risk.score;
    assert.equal(afterRisk, before);
  });
});
