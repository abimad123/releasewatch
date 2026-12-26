import Service from '../models/Service.js';
import Deployment from '../models/Deployment.js';
import Incident from '../models/Incident.js';
import ActivityLog from '../models/ActivityLog.js';
import { ApiError } from '../utils/ApiError.js';
import { recalculateServiceDeploymentRisks } from '../services/deploymentRiskUpdater.js';

const notFound = () => new ApiError(404, 'NOT_FOUND', 'Service not found');

export async function getAll(req, res, next) {
  try {
    const services = await Service.find({ owner: req.user._id }).lean().sort({ name: 1 });
    res.json({ success: true, data: services });
  } catch (err) { next(err); }
}

export async function getById(req, res, next) {
  try {
    const service = await Service.findOne({ _id: req.params.id, owner: req.user._id }).lean();
    if (!service) return next(notFound());
    res.json({ success: true, data: service });
  } catch (err) { next(err); }
}

export async function create(req, res, next) {
  try {
    const { name, description, environment, repositoryUrl, tags } = req.body;
    const service = await Service.create({ name, description, environment, repositoryUrl, tags, owner: req.user._id });
    await ActivityLog.record({ actor: req.user._id, action: 'service.created', entityType: 'Service', entityId: service._id, serviceId: service._id });
    res.status(201).json({ success: true, data: { id: service._id, name: service.name, description: service.description, environment: service.environment, repositoryUrl: service.repositoryUrl, status: service.status, healthNote: service.healthNote, lastHealthCheckAt: service.lastHealthCheckAt, tags: service.tags } });
  } catch (err) { next(err); }
}

export async function update(req, res, next) {
  try {
    const updated = await Service.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { $set: req.body },
      { new: true, runValidators: true, context: 'query' },
    ).lean();
    if (!updated) return next(notFound());
    await ActivityLog.record({ actor: req.user._id, action: 'service.updated', entityType: 'Service', entityId: updated._id, serviceId: updated._id, metadata: { fields: Object.keys(req.body) } });
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
}

export async function remove(req, res, next) {
  try {
    const filter = { serviceId: req.params.id, owner: req.user._id };
    const [depCount, incCount] = await Promise.all([
      Deployment.countDocuments(filter),
      Incident.countDocuments(filter),
    ]);
    if (depCount || incCount) return next(new ApiError(409, 'CONFLICT', 'Service has dependent deployments or incidents', [
      { key: 'deployments', count: depCount }, { key: 'incidents', count: incCount },
    ]));
    const deleted = await Service.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!deleted) return next(notFound());
    await ActivityLog.record({ actor: req.user._id, action: 'service.deleted', entityType: 'Service', entityId: deleted._id, serviceId: deleted._id });
    res.json({ success: true, data: {} });
  } catch (err) { next(err); }
}

export async function updateHealth(req, res, next) {
  try {
    const { status, healthNote } = req.body;
    const updated = await Service.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { $set: { status, healthNote, lastHealthCheckAt: new Date() } },
      { new: true, runValidators: true, context: 'query' },
    ).lean();
    if (!updated) return next(notFound());
    await ActivityLog.record({ actor: req.user._id, action: 'service.health_changed', entityType: 'Service', entityId: updated._id, serviceId: updated._id, metadata: { to: status, healthNote } });
    await recalculateServiceDeploymentRisks({ serviceId: updated._id, owner: req.user._id });
    res.json({ success: true, data: { status: updated.status, healthNote: updated.healthNote, lastHealthCheckAt: updated.lastHealthCheckAt }, meta: { riskRecalculated: 1 } });
  } catch (err) { next(err); }
}
