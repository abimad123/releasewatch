import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/app.js';
import { setupDb, teardownDb } from './setup.js';
import { calculateRisk, RISK_WEIGHTS } from '../src/services/riskAssessment.js';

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
const make = (i = 0) => base.post('/api/v1/deployments').set(auth(i)).send({ serviceId: serviceIds[i], version: '1.2.3', changeType: 'minor', environment: 'production' });
const completeItems = ['tests_passed', 'code_reviewed', 'rollback_prepared', 'monitoring_ready'].map((key) => ({ key, completed: true }));

describe('Deployment API and risk assessment', () => {
  it('creates and retrieves an owned deployment with initial risk and checklist', async () => {
    const created = await make(); assert.equal(created.status, 201); assert.equal(created.body.data.checklist.length, 4); assert.ok(created.body.data.risk.score >= 0);
    assert.equal((await base.get(`/api/v1/deployments/${created.body.data._id}`).set(auth())).status, 200);
    assert.equal((await base.get('/api/v1/deployments').set(auth())).body.data.length, 1);
  });
  it('isolates deployment access and prevents creation against another user service', async () => {
    const created = await make();
    assert.equal((await base.get(`/api/v1/deployments/${created.body.data._id}`).set(auth(1))).status, 404);
    assert.equal((await base.post('/api/v1/deployments').set(auth()).send({ serviceId: serviceIds[1], version: '1.0.0', changeType: 'patch', environment: 'production' })).status, 404);
  });
  it('persists checklist updates and blocks approval until all mandatory checks pass', async () => {
    const created = await make(); const id = created.body.data._id;
    const blocked = await base.post(`/api/v1/deployments/${id}/approve`).set(auth());
    assert.equal(blocked.status, 409); assert.equal(blocked.body.error.code, 'READINESS_INCOMPLETE');
    const changed = await base.patch(`/api/v1/deployments/${id}/checklist`).set(auth()).send({ checklist: completeItems });
    assert.equal(changed.status, 200); assert.ok(changed.body.data.checklist.every((item) => item.completed));
    assert.equal((await base.post(`/api/v1/deployments/${id}/approve`).set(auth())).status, 200);
  });
  it('rejects invalid checklist values and cross-user checklist updates', async () => {
    const created = await make(); const id = created.body.data._id;
    assert.equal((await base.patch(`/api/v1/deployments/${id}/checklist`).set(auth()).send({ checklist: [{ key: 'bad', completed: true }] })).status, 400);
    assert.equal((await base.patch(`/api/v1/deployments/${id}/checklist`).set(auth(1)).send({ checklist: completeItems })).status, 404);
  });
  it('rejects with a reason and prevents invalid or repeated transitions', async () => {
    const created = await make(); const id = created.body.data._id;
    const rejected = await base.post(`/api/v1/deployments/${id}/reject`).set(auth()).send({ reason: 'Release needs more review' });
    assert.equal(rejected.status, 200); assert.equal(rejected.body.data.rejectedReason, 'Release needs more review');
    const repeated = await base.post(`/api/v1/deployments/${id}/reject`).set(auth()).send({ reason: 'Again' });
    assert.equal(repeated.status, 409); assert.equal(repeated.body.error.code, 'INVALID_TRANSITION');
    assert.equal((await base.patch(`/api/v1/deployments/${id}/status`).set(auth()).send({ status: 'deployed' })).status, 409);
  });
  it('allows valid status progression and rollback', async () => {
    const created = await make(); const id = created.body.data._id;
    await base.patch(`/api/v1/deployments/${id}/checklist`).set(auth()).send({ checklist: completeItems });
    assert.equal((await base.post(`/api/v1/deployments/${id}/approve`).set(auth())).status, 200);
    assert.equal((await base.patch(`/api/v1/deployments/${id}/status`).set(auth()).send({ status: 'deployed' })).status, 200);
    const rollback = await base.patch(`/api/v1/deployments/${id}/status`).set(auth()).send({ status: 'rolled_back' });
    assert.equal(rollback.status, 200); assert.equal(rollback.body.data.status, 'rolled_back');
  });
  it('uses weights totaling one, deterministic scores, ordered classifications, and risk factors', async () => {
    assert.equal(Object.values(RISK_WEIGHTS).reduce((a, b) => a + b, 0), 1);
    const lowInput = { environment: 'development', changeType: 'patch', serviceHealth: 'healthy', openIncidents: 0, incompleteChecklist: 0, rollbackHistory: 0 };
    const mediumInput = { environment: 'staging', changeType: 'minor', serviceHealth: 'degraded', openIncidents: 2, incompleteChecklist: 2, rollbackHistory: 1 };
    const highInput = { environment: 'production', changeType: 'hotfix', serviceHealth: 'down', openIncidents: 5, incompleteChecklist: 4, rollbackHistory: 3 };
    const low = calculateRisk(lowInput); const medium = calculateRisk(mediumInput); const high = calculateRisk(highInput);
    assert.deepEqual(calculateRisk(lowInput).factors.map(({ key, normalized, contribution }) => ({ key, normalized, contribution })), low.factors.map(({ key, normalized, contribution }) => ({ key, normalized, contribution })));
    assert.equal(low.level, 'LOW'); assert.equal(medium.level, 'MEDIUM'); assert.equal(high.level, 'HIGH');
    assert.ok(low.score < medium.score && medium.score < high.score);
    assert.ok(calculateRisk({ ...lowInput, rollbackHistory: 2 }).score > low.score);
    assert.ok(calculateRisk({ ...lowInput, openIncidents: 2 }).score > low.score);
  });
});
