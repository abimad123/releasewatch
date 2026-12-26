import Incident from '../models/Incident.js';
import Service from '../models/Service.js';
import Deployment from '../models/Deployment.js';
import ActivityLog from '../models/ActivityLog.js';
import { ApiError } from '../utils/ApiError.js';
import { recalculateServiceDeploymentRisks } from '../services/deploymentRiskUpdater.js';

const notFound = () => new ApiError(404, 'NOT_FOUND', 'Incident not found');
const invalidTransition = () => new ApiError(409, 'INVALID_TRANSITION', 'Incident status transition is not allowed');
const transitions = { open: ['investigating', 'mitigated', 'resolved'], investigating: ['mitigated', 'resolved'], mitigated: ['investigating', 'resolved'], resolved: [] };

export async function list(req, res, next) {
  try { res.json({ success: true, data: await Incident.find({ owner: req.user._id }).sort({ detectedAt: -1 }).lean() }); } catch (err) { next(err); }
}
export async function get(req, res, next) {
  try { const incident = await Incident.findOne({ _id: req.params.id, owner: req.user._id }).lean(); if (!incident) return next(notFound()); res.json({ success: true, data: incident }); } catch (err) { next(err); }
}
export async function create(req, res, next) {
  try {
    const service = await Service.findOne({ _id: req.body.serviceId, owner: req.user._id });
    if (!service) return next(new ApiError(404, 'NOT_FOUND', 'Service not found'));
    if (req.body.deploymentId) {
      const deployment = await Deployment.findOne({ _id: req.body.deploymentId, owner: req.user._id, serviceId: service._id });
      if (!deployment) return next(new ApiError(404, 'NOT_FOUND', 'Deployment not found'));
    }
    const incident = await Incident.create({ ...req.body, owner: req.user._id });
    await ActivityLog.record({ actor: req.user._id, action: 'incident.created', entityType: 'Incident', entityId: incident._id, serviceId: service._id });
    await recalculateServiceDeploymentRisks({ serviceId: service._id, owner: req.user._id });
    res.status(201).json({ success: true, data: incident });
  } catch (err) { next(err); }
}
export async function update(req, res, next) {
  try {
    const updated = await Incident.findOneAndUpdate({ _id: req.params.id, owner: req.user._id, status: { $ne: 'resolved' } }, { $set: req.body }, { new: true, runValidators: true }).lean();
    if (!updated) {
      const exists = await Incident.exists({ _id: req.params.id, owner: req.user._id });
      return next(exists ? invalidTransition() : notFound());
    }
    await ActivityLog.record({ actor: req.user._id, action: 'incident.updated', entityType: 'Incident', entityId: updated._id, serviceId: updated.serviceId, metadata: { fields: Object.keys(req.body) } });
    if (Object.hasOwn(req.body, 'severity')) await recalculateServiceDeploymentRisks({ serviceId: updated.serviceId, owner: req.user._id });
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
}
export async function changeStatus(req, res, next) {
  try {
    const incident = await Incident.findOne({ _id: req.params.id, owner: req.user._id });
    if (!incident) return next(notFound());
    if (!transitions[incident.status]?.includes(req.body.status)) return next(invalidTransition());
    const resolvedAt = req.body.status === 'resolved' ? new Date() : undefined;
    const updated = await Incident.findOneAndUpdate({ _id: incident._id, owner: req.user._id, status: incident.status }, { $set: { status: req.body.status, resolvedAt } }, { new: true, runValidators: true }).lean();
    if (!updated) return next(invalidTransition());
    const action = req.body.status === 'resolved' ? 'incident.resolved' : 'incident.status_changed';
    await ActivityLog.record({ actor: req.user._id, action, entityType: 'Incident', entityId: updated._id, serviceId: updated.serviceId, metadata: { from: incident.status, to: updated.status } });
    await recalculateServiceDeploymentRisks({ serviceId: updated.serviceId, owner: req.user._id });
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
}
