import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Service from '../models/Service.js';
import Deployment from '../models/Deployment.js';
import Incident from '../models/Incident.js';
import ActivityLog from '../models/ActivityLog.js';
import { connectDb, disconnectDb } from '../config/db.js';
import { calculateRisk, DEFAULT_CHECKLIST, OPEN_INCIDENT_STATUSES } from '../services/riskAssessment.js';
import { fileURLToPath } from 'node:url';

export async function seedDemoData({ email, password }) {
  if (!email || !password) throw new Error('SEED_EMAIL and SEED_PASSWORD are required');
  let user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user) {
    user = await User.create({ name: 'ReleaseWatch Demo', email, passwordHash: await bcrypt.hash(password, 12) });
  } else {
    const account = await User.findById(user._id).select('+passwordHash');
    if (!(await bcrypt.compare(password, account.passwordHash))) throw new Error('SEED_PASSWORD does not match the existing demo account');
  }

  const owner = user._id;
  const serviceDefinitions = [
    { name: 'Payments API', description: 'Payment processing and transaction API', environment: 'production', status: 'healthy', tags: ['payments', 'api'] },
    { name: 'Customer Portal', description: 'Customer self-service web backend', environment: 'production', status: 'degraded', healthNote: 'Elevated response times', tags: ['portal'] },
    { name: 'Search Worker', description: 'Background indexing and search service', environment: 'staging', status: 'down', healthNote: 'Worker capacity exhausted', tags: ['search', 'worker'] },
    { name: 'Notifications', description: 'Email and webhook delivery service', environment: 'development', status: 'maintenance', tags: ['messaging'] },
  ];
  const services = [];
  for (const definition of serviceDefinitions) {
    let service = await Service.findOne({ owner, name: definition.name });
    if (!service) service = await Service.create({ ...definition, owner });
    services.push(service);
  }
  const deploymentDefinitions = [
    { key: 'payments-2.4.0', service: services[0], version: '2.4.0', changeType: 'minor', environment: 'production', status: 'deployed', checks: true },
    { key: 'portal-3.1.0', service: services[1], version: '3.1.0', changeType: 'major', environment: 'production', status: 'approved', checks: false },
    { key: 'search-1.8.2', service: services[2], version: '1.8.2', changeType: 'hotfix', environment: 'staging', status: 'failed', checks: false },
    { key: 'notify-0.9.1', service: services[3], version: '0.9.1', changeType: 'patch', environment: 'development', status: 'rolled_back', checks: true },
  ];
  const deployments = [];
  for (const definition of deploymentDefinitions) {
    let deployment = await Deployment.findOne({ owner, notes: `releasewatch-demo:${definition.key}` });
    if (!deployment) {
      const checklist = DEFAULT_CHECKLIST.map((item) => ({ ...item, completed: definition.checks, completedAt: definition.checks ? new Date() : undefined, completedBy: definition.checks ? owner : undefined }));
      deployment = await Deployment.create({ owner, requestedBy: owner, serviceId: definition.service._id, version: definition.version, changeType: definition.changeType, environment: definition.environment, status: definition.status, notes: `releasewatch-demo:${definition.key}`, checklist, approvedBy: ['approved', 'deployed'].includes(definition.status) ? owner : undefined, approvedAt: ['approved', 'deployed'].includes(definition.status) ? new Date() : undefined, deployedAt: definition.status === 'deployed' ? new Date() : undefined, rolledBackAt: definition.status === 'rolled_back' ? new Date() : undefined });
    }
    deployments.push(deployment);
  }
  const incidentDefinitions = [
    { key: 'portal-latency', service: services[1], deployment: deployments[1], title: 'Customer portal latency', severity: 'high', status: 'investigating' },
    { key: 'search-worker', service: services[2], deployment: deployments[2], title: 'Search worker unavailable', severity: 'critical', status: 'open' },
    { key: 'notify-retries', service: services[3], deployment: deployments[3], title: 'Notification retries elevated', severity: 'medium', status: 'resolved' },
  ];
  const incidents = [];
  for (const definition of incidentDefinitions) {
    let incident = await Incident.findOne({ owner, rootCause: `releasewatch-demo:${definition.key}` });
    if (!incident) incident = await Incident.create({ owner, serviceId: definition.service._id, deploymentId: definition.deployment._id, title: definition.title, description: 'Seeded scenario for ReleaseWatch demonstration', severity: definition.severity, status: definition.status, rootCause: `releasewatch-demo:${definition.key}`, resolvedAt: definition.status === 'resolved' ? new Date() : undefined });
    incidents.push(incident);
  }
  const activeStatuses = ['planned', 'approved', 'deployed', 'failed'];
  for (const deployment of deployments.filter((item) => activeStatuses.includes(item.status))) {
    const service = services.find((item) => item._id.equals(deployment.serviceId));
    const [openIncidents, rollbackHistory] = await Promise.all([
      Incident.countDocuments({ owner, serviceId: service._id, status: { $in: OPEN_INCIDENT_STATUSES } }),
      Deployment.countDocuments({ owner, serviceId: service._id, status: 'rolled_back' }),
    ]);
    deployment.risk = calculateRisk({ environment: deployment.environment, changeType: deployment.changeType, serviceHealth: service.status, openIncidents, incompleteChecklist: deployment.checklist.filter((item) => item.mandatory && !item.completed).length, rollbackHistory });
    await deployment.save();
  }
  const activityDefinitions = [
    ...services.map((service) => ({ action: 'service.created', entityType: 'Service', entityId: service._id, serviceId: service._id })),
    ...deployments.map((deployment) => ({ action: 'deployment.created', entityType: 'Deployment', entityId: deployment._id, serviceId: deployment.serviceId })),
    ...incidents.map((incident) => ({ action: 'incident.created', entityType: 'Incident', entityId: incident._id, serviceId: incident.serviceId })),
  ];
  for (const record of activityDefinitions) {
    await ActivityLog.updateOne({ actor: owner, action: record.action, entityType: record.entityType, entityId: record.entityId, 'metadata.seeded': true }, { $setOnInsert: { ...record, actor: owner, metadata: { seeded: true } } }, { upsert: true });
  }
  return { user, services, deployments, incidents };
}

export async function runSeed(env = process.env) {
  if (env.NODE_ENV === 'production' && env.ALLOW_PRODUCTION_SEED !== 'true') throw new Error('Seeding is disabled in production. Set ALLOW_PRODUCTION_SEED=true only for an explicitly approved run.');
  if (!env.MONGODB_URI) throw new Error('MONGODB_URI is required');
  if (!env.SEED_EMAIL || !env.SEED_PASSWORD) throw new Error('SEED_EMAIL and SEED_PASSWORD are required');
  await connectDb(env.MONGODB_URI);
  try {
    const result = await seedDemoData({ email: env.SEED_EMAIL, password: env.SEED_PASSWORD });
    console.log(`Seeded demo account ${result.user.email}: ${result.services.length} services, ${result.deployments.length} deployments, ${result.incidents.length} incidents`);
  } finally {
    await disconnectDb();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase()) {
  runSeed().catch((err) => { console.error('Seed failed:', err.message); process.exitCode = 1; });
}
