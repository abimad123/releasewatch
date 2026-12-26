import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setupDb, teardownDb } from './setup.js';
import { runSeed, seedDemoData } from '../src/seed/seed.js';
import User from '../src/models/User.js';
import Service from '../src/models/Service.js';
import Deployment from '../src/models/Deployment.js';
import Incident from '../src/models/Incident.js';
import ActivityLog from '../src/models/ActivityLog.js';

let uri;
before(async () => { uri = await setupDb(); });
after(async () => teardownDb());
beforeEach(async () => { await Promise.all([User.deleteMany({}), Service.deleteMany({}), Deployment.deleteMany({}), Incident.deleteMany({}), ActivityLog.deleteMany({})]); });

describe('Demo seed', () => {
  it('requires explicit credentials and blocks production by default', async () => {
    await assert.rejects(() => seedDemoData({ email: '', password: '' }), /required/);
    await assert.rejects(() => runSeed({ NODE_ENV: 'production', MONGODB_URI: uri, SEED_EMAIL: 'demo@example.com', SEED_PASSWORD: 'password123' }), /disabled in production/);
  });
  it('creates valid owned data and is idempotent', async () => {
    const env = { NODE_ENV: 'test', MONGODB_URI: uri, SEED_EMAIL: 'demo@example.com', SEED_PASSWORD: 'safe-password-123' };
    await seedDemoData({ email: env.SEED_EMAIL, password: env.SEED_PASSWORD });
    await seedDemoData({ email: env.SEED_EMAIL, password: env.SEED_PASSWORD });
    const user = await User.findOne({ email: env.SEED_EMAIL });
    assert.ok(user); assert.notEqual(user.passwordHash, env.SEED_PASSWORD);
    assert.equal(await Service.countDocuments({ owner: user._id }), 4);
    assert.equal(await Deployment.countDocuments({ owner: user._id }), 4);
    assert.equal(await Incident.countDocuments({ owner: user._id }), 3);
    assert.equal(await ActivityLog.countDocuments({ actor: user._id }), 11);
    assert.equal(await Deployment.countDocuments({ owner: { $ne: user._id } }), 0);
    const deployments = await Deployment.find({ owner: user._id });
    for (const deployment of deployments) {
      assert.ok(await Service.exists({ _id: deployment.serviceId, owner: user._id }));
      if (['planned', 'approved', 'deployed', 'failed'].includes(deployment.status)) assert.ok(['LOW', 'MEDIUM', 'HIGH'].includes(deployment.risk.level));
    }
    const incidents = await Incident.find({ owner: user._id });
    for (const incident of incidents) assert.ok(await Service.exists({ _id: incident.serviceId, owner: user._id }));
  });
});
