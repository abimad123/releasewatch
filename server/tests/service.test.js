import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/app.js';
import { setupDb, teardownDb } from './setup.js';

let base;
let User;
let Deployment;
let Incident;
let credentials;

before(async () => {
  process.env.JWT_SECRET = 'test-secret';
  await setupDb();
  base = request(app);
  User = (await import('../src/models/User.js')).default;
  Deployment = (await import('../src/models/Deployment.js')).default;
  Incident = (await import('../src/models/Incident.js')).default;
});

after(async () => teardownDb());

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Deployment.deleteMany({}), Incident.deleteMany({})]);
  credentials = await Promise.all([
    base.post('/api/v1/auth/register').send({ name: 'Owner One', email: 'one@example.com', password: 'password123' }),
    base.post('/api/v1/auth/register').send({ name: 'Owner Two', email: 'two@example.com', password: 'password123' }),
  ]);
});

const token = (n = 0) => credentials[n].body.data.token;
const auth = (n = 0) => ({ Authorization: `Bearer ${token(n)}` });
const createService = (n = 0, fields = {}) => base.post('/api/v1/services').set(auth(n)).send({ name: 'Billing API', description: 'Billing service', environment: 'staging', ...fields });

describe('Services API', () => {
  it('requires authentication for every endpoint', async () => {
    const id = '507f1f77bcf86cd799439011';
    const responses = await Promise.all([
      base.get('/api/v1/services'), base.get(`/api/v1/services/${id}`),
      base.post('/api/v1/services').send({}), base.patch(`/api/v1/services/${id}`).send({ name: 'x' }),
      base.delete(`/api/v1/services/${id}`), base.patch(`/api/v1/services/${id}/health`).send({ status: 'down' }),
    ]);
    assert.ok(responses.every((res) => res.status === 401));
  });

  it('creates and retrieves an owned service with supported fields', async () => {
    const created = await createService(0, { repositoryUrl: 'https://github.com/example/billing', tags: ['api'] });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.environment, 'staging');
    assert.equal(created.body.data.repositoryUrl, 'https://github.com/example/billing');
    const fetched = await base.get(`/api/v1/services/${created.body.data.id}`).set(auth());
    assert.equal(fetched.status, 200);
    assert.equal(fetched.body.data.owner, credentials[0].body.data.user.id);
  });

  it('lists only the authenticated user services', async () => {
    const own = await createService(0);
    await createService(1, { name: 'Other API' });
    const res = await base.get('/api/v1/services').set(auth());
    assert.deepEqual(res.body.data.map((s) => s._id), [own.body.data.id]);
  });

  it('updates supported fields only for the owner', async () => {
    const own = await createService();
    const updated = await base.patch(`/api/v1/services/${own.body.data.id}`).set(auth()).send({ environment: 'production', repositoryUrl: 'https://github.com/example/new', tags: ['prod'] });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.environment, 'production');
    assert.deepEqual(updated.body.data.tags, ['prod']);
    const denied = await base.patch(`/api/v1/services/${own.body.data.id}`).set(auth(1)).send({ name: 'Hijack' });
    assert.equal(denied.status, 404);
    assert.equal((await base.get(`/api/v1/services/${own.body.data.id}`).set(auth())).body.data.name, 'Billing API');
  });

  it('prevents cross-user deletion and health changes', async () => {
    const own = await createService();
    const health = await base.patch(`/api/v1/services/${own.body.data.id}/health`).set(auth(1)).send({ status: 'down' });
    const deleted = await base.delete(`/api/v1/services/${own.body.data.id}`).set(auth(1));
    assert.equal(health.status, 404);
    assert.equal(deleted.status, 404);
    assert.equal((await base.get(`/api/v1/services/${own.body.data.id}`).set(auth())).status, 200);
  });

  it('rejects invalid ids, bodies, unsupported fields, and empty updates', async () => {
    assert.equal((await base.get('/api/v1/services/nope').set(auth())).status, 400);
    assert.equal((await base.delete('/api/v1/services/nope').set(auth())).status, 400);
    assert.equal((await createService(0, { environment: 'qa' })).status, 400);
    const own = await createService();
    assert.equal((await base.patch(`/api/v1/services/${own.body.data.id}`).set(auth()).send({})).status, 400);
    assert.equal((await base.patch(`/api/v1/services/${own.body.data.id}`).set(auth()).send({ owner: credentials[1].body.data.user.id })).status, 400);
    assert.equal((await base.patch(`/api/v1/services/${own.body.data.id}/health`).set(auth()).send({ status: 'broken' })).status, 400);
  });

  it('blocks deletion while owned deployments or incidents reference the service', async () => {
    const own = await createService();
    const ownerId = credentials[0].body.data.user.id;
    await Deployment.create({ serviceId: own.body.data.id, owner: ownerId, version: '1.0.0', changeType: 'patch', environment: 'staging', requestedBy: ownerId });
    const res = await base.delete(`/api/v1/services/${own.body.data.id}`).set(auth());
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'CONFLICT');
    await Deployment.deleteMany({});
    await Incident.create({ serviceId: own.body.data.id, owner: ownerId, title: 'Incident', severity: 'low' });
    assert.equal((await base.delete(`/api/v1/services/${own.body.data.id}`).set(auth())).status, 409);
  });
});
