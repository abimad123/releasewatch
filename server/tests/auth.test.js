// Auth integration tests using supertest + in-memory MongoDB.
import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/app.js';

let base;

before(async () => {
  process.env.JWT_SECRET = 'test-secret';
  const { setupDb, teardownDb } = await import('./setup.js');
  await setupDb();
  base = request(app);
});

after(async () => {
  const { teardownDb } = await import('./setup.js');
  await teardownDb();
});

beforeEach(async () => {
  const User = (await import('../src/models/User.js')).default;
  await User.deleteMany({});
});

describe('POST /api/v1/auth/register', () => {
  it('creates a user and returns a token', async () => {
    const res = await base.post('/api/v1/auth/register')
      .send({ name: 'Test User', email: 'test@example.com', password: 'password123' });
    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.token);
    assert.ok(!res.body.data.user.passwordHash);
  });

  it('rejects invalid input', async () => {
    const res = await base.post('/api/v1/auth/register')
      .send({ name: 'x', email: 'not-an-email', password: '123' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  });

  it('rejects duplicate email', async () => {
    await base.post('/api/v1/auth/register')
      .send({ name: 'Test User', email: 'test@example.com', password: 'password123' });
    const res = await base.post('/api/v1/auth/register')
      .send({ name: 'Other', email: 'test@example.com', password: 'password123' });
    assert.equal(res.status, 409);
  });
});

describe('POST /api/v1/auth/login', () => {
  it('logs in with correct credentials', async () => {
    await base.post('/api/v1/auth/register')
      .send({ name: 'Test User', email: 'test@example.com', password: 'password123' });
    const res = await base.post('/api/v1/auth/login')
      .send({ email: 'test@example.com', password: 'password123' });
    assert.equal(res.status, 200);
    assert.ok(res.body.data.token);
  });

  it('rejects wrong password', async () => {
    await base.post('/api/v1/auth/register')
      .send({ name: 'Test User', email: 'test@example.com', password: 'password123' });
    const res = await base.post('/api/v1/auth/login')
      .send({ email: 'test@example.com', password: 'wrongpassword' });
    assert.equal(res.status, 401);
  });
});

describe('GET /api/v1/auth/me', () => {
  it('requires authentication', async () => {
    const res = await base.get('/api/v1/auth/me');
    assert.equal(res.status, 401);
  });

  it('returns the user for a valid token', async () => {
    const reg = await base.post('/api/v1/auth/register')
      .send({ name: 'Test User', email: 'test@example.com', password: 'password123' });
    const token = reg.body.data.token;
    const res = await base.get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.user.email, 'test@example.com');
  });
});
