import Service from '../models/Service.js';
import ActivityLog from '../models/ActivityLog.js';

function ApiError(status, code, message, details = []) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  err.details = details;
  err.isOperational = true;
  return err;
}

// eslint-disable-next-line no-unused-vars
export async function getAll(req, res, next) {
  try {
    const services = await Service.find({ owner: req.user._id }).lean().sort({ name: 1 });
    res.json({ success: true, data: services });
  } catch (err) { next(err); }
}

// eslint-disable-next-line no-unused-vars
export async function getById(req, res, next) {
  try {
    const service = await Service.findById(req.params.id).lean();
    if (!service || service.owner.toString() !== req.user._id.toString()) {
      return next(ApiError(404, 'NOT_FOUND', 'Service not found'));
    }
    res.json({ success: true, data: service });
  } catch (err) { next(err); }
}

// eslint-disable-next-line no-unused-vars
export async function create(req, res, next) {
  try {
    const { name, description, environment, repositoryUrl, tags } = req.body;
    const service = new Service({ name, description, environment, repositoryUrl, tags, owner: req.user._id });
    await service.save();
    await ActivityLog.record({ actor: req.user._id, action: 'service.created', entityType: 'Service', entityId: service._id, serviceId: service._id });
    res.status(201).json({ success: true, data: { id: service._id, name, description, environment, status: service.status, healthNote: service.healthNote, lastHealthCheckAt: service.lastHealthCheckAt, tags: service.tags } });
  } catch (err) { next(err); }
}

// eslint-disable-next-line no-unused-vars
export async function update(req, res, next) {
  try {
    const { name, description } = req.body;
    const service = await Service.findById(req.params.id).lean();
    if (!service || service.owner.toString() !== req.user._id.toString()) {
      return next(ApiError(404, 'NOT_FOUND', 'Service not found'));
    }
    const updated = await Service.findByIdAndUpdate(req.params.id, { name, description }, { new: true, runValidators: true }).lean();
    await ActivityLog.record({ actor: req.user._id, action: 'service.updated', entityType: 'Service', entityId: service._id, serviceId: service._id, metadata: { fromName: req.body.fromName, toName: name } });
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
}

// eslint-disable-next-line no-unused-vars
export async function remove(req, res, next) {
  try {
    const service = await Service.findById(req.params.id).lean();
    if (!service || service.owner.toString() !== req.user._id.toString()) {
      return next(ApiError(404, 'NOT_FOUND', 'Service not found'));
    }
    const [depCount, incCount] = await Promise.all([
      (await import('../models/Deployment.js')).default.countDocuments({ serviceId: service._id }),
      (await import('../models/Incident.js')).default.countDocuments({ serviceId: service._id }),
    ]);
    if (depCount > 0 || incCount > 0) {
      return next(ApiError(409, 'CONFLICT', 'Service has dependent deployments or incidents', [
        { key: 'deployments', count: depCount },
        { key: 'incidents', count: incCount },
      ]));
    }
    await Service.findByIdAndDelete(service._id);
    await ActivityLog.record({ actor: req.user._id, action: 'service.deleted', entityType: 'Service', entityId: service._id, serviceId: service._id });
    res.json({ success: true, data: {} });
  } catch (err) { next(err); }
}

// PATCH /:id/health - manually update health status
export async function updateHealth(req, res, next) {
  try {
    const { status, healthNote } = req.body;
    if (!status || !['healthy', 'degraded', 'down', 'maintenance', 'unknown'].includes(status)) {
      return next(ApiError(400, 'VALIDATION_ERROR', 'Valid status required: healthy, degraded, down, maintenance, unknown'));
    }
    const service = await Service.findById(req.params.id).lean();
    if (!service || service.owner.toString() !== req.user._id.toString()) {
      return next(ApiError(404, 'NOT_FOUND', 'Service not found'));
    }
    const updated = await Service.findByIdAndUpdate(req.params.id, { status, healthNote, lastHealthCheckAt: new Date() }, { new: true, runValidators: true }).lean();
    await ActivityLog.record({ actor: req.user._id, action: 'service.health_changed', entityType: 'Service', entityId: service._id, serviceId: service._id, metadata: { from: service.status, to: status, healthNote } });
    res.json({ success: true, data: { status: updated.status, healthNote: updated.healthNote, lastHealthCheckAt: updated.lastHealthCheckAt }, meta: { riskRecalculated: 1 } });
  } catch (err) { next(err); }
}