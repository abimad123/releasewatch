import Deployment from '../models/Deployment.js';
import Service from '../models/Service.js';
import Incident from '../models/Incident.js';
import ActivityLog from '../models/ActivityLog.js';
import { ApiError } from '../utils/ApiError.js';
import { calculateRisk, DEFAULT_CHECKLIST, OPEN_INCIDENT_STATUSES } from '../services/riskAssessment.js';
import { recalculateServiceDeploymentRisks } from '../services/deploymentRiskUpdater.js';

const missing = () => new ApiError(404, 'NOT_FOUND', 'Deployment not found');
const badTransition = () => new ApiError(409, 'INVALID_TRANSITION', 'Deployment status transition is not allowed');
async function riskFor(deployment, service) {
  const [openIncidents, rollbackHistory] = await Promise.all([
    Incident.countDocuments({ owner: deployment.owner, serviceId: deployment.serviceId, status: { $in: OPEN_INCIDENT_STATUSES } }),
    Deployment.countDocuments({ owner: deployment.owner, serviceId: deployment.serviceId, status: 'rolled_back', _id: { $ne: deployment._id } }),
  ]);
  return calculateRisk({ environment: deployment.environment, changeType: deployment.changeType, serviceHealth: service.status, openIncidents, incompleteChecklist: deployment.checklist.filter((item) => item.mandatory && !item.completed).length, rollbackHistory });
}

export async function list(req, res, next) {
  try { res.json({ success: true, data: await Deployment.find({ owner: req.user._id }).sort({ createdAt: -1 }).lean() }); } catch (err) { next(err); }
}
export async function get(req, res, next) {
  try { const deployment = await Deployment.findOne({ _id: req.params.id, owner: req.user._id }).lean(); if (!deployment) return next(missing()); res.json({ success: true, data: deployment }); } catch (err) { next(err); }
}
export async function create(req, res, next) {
  try {
    const service = await Service.findOne({ _id: req.body.serviceId, owner: req.user._id });
    if (!service) return next(new ApiError(404, 'NOT_FOUND', 'Service not found'));
    const deployment = await Deployment.create({ ...req.body, owner: req.user._id, requestedBy: req.user._id, checklist: DEFAULT_CHECKLIST });
    deployment.risk = await riskFor(deployment, service);
    await deployment.save();
    await ActivityLog.record({ actor: req.user._id, action: 'deployment.created', entityType: 'Deployment', entityId: deployment._id, serviceId: service._id });
    res.status(201).json({ success: true, data: deployment });
  } catch (err) { next(err); }
}
export async function updateChecklist(req, res, next) {
  try {
    const deployment = await Deployment.findOne({ _id: req.params.id, owner: req.user._id });
    if (!deployment) return next(missing());
    if (deployment.status !== 'planned') return next(badTransition());
    const updates = new Map(req.body.checklist.map((item) => [item.key, item.completed]));
    deployment.checklist.forEach((item) => { if (updates.has(item.key)) { item.completed = updates.get(item.key); item.completedAt = item.completed ? new Date() : undefined; item.completedBy = item.completed ? req.user._id : undefined; } });
    const service = await Service.findOne({ _id: deployment.serviceId, owner: req.user._id });
    if (!service) return next(missing());
    deployment.risk = await riskFor(deployment, service);
    await deployment.save();
    await ActivityLog.record({ actor: req.user._id, action: 'deployment.checklist_changed', entityType: 'Deployment', entityId: deployment._id, serviceId: deployment.serviceId, metadata: { keys: [...updates.keys()] } });
    res.json({ success: true, data: deployment });
  } catch (err) { next(err); }
}
export async function approve(req, res, next) {
  try {
    const deployment = await Deployment.findOne({ _id: req.params.id, owner: req.user._id });
    if (!deployment) return next(missing());
    if (deployment.status !== 'planned') return next(badTransition());
    if (deployment.checklist.some((item) => item.mandatory && !item.completed)) return next(new ApiError(409, 'READINESS_INCOMPLETE', 'Complete all mandatory readiness checks before approval'));
    const service = await Service.findOne({ _id: deployment.serviceId, owner: req.user._id });
    if (!service) return next(missing());
    deployment.risk = await riskFor(deployment, service);
    const updated = await Deployment.findOneAndUpdate({ _id: deployment._id, owner: req.user._id, status: 'planned' }, { $set: { status: 'approved', approvedBy: req.user._id, approvedAt: new Date(), risk: deployment.risk } }, { new: true, runValidators: true });
    if (!updated) return next(badTransition());
    await ActivityLog.record({ actor: req.user._id, action: 'deployment.approved', entityType: 'Deployment', entityId: updated._id, serviceId: updated.serviceId });
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
}
export async function reject(req, res, next) {
  try {
    const updated = await Deployment.findOneAndUpdate({ _id: req.params.id, owner: req.user._id, status: 'planned' }, { $set: { status: 'rejected', rejectedReason: req.body.reason } }, { new: true, runValidators: true });
    if (!updated) { const exists = await Deployment.exists({ _id: req.params.id, owner: req.user._id }); return next(exists ? badTransition() : missing()); }
    await ActivityLog.record({ actor: req.user._id, action: 'deployment.rejected', entityType: 'Deployment', entityId: updated._id, serviceId: updated.serviceId, metadata: { reason: updated.rejectedReason } });
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
}
export async function changeStatus(req, res, next) {
  try {
    const allowedFrom = { deployed: ['approved'], failed: ['approved', 'deployed'], rolled_back: ['deployed', 'failed'] };
    const deployment = await Deployment.findOne({ _id: req.params.id, owner: req.user._id, status: { $in: allowedFrom[req.body.status] } });
    if (!deployment) { const exists = await Deployment.exists({ _id: req.params.id, owner: req.user._id }); return next(exists ? badTransition() : missing()); }
    const service = await Service.findOne({ _id: deployment.serviceId, owner: req.user._id });
    if (!service) return next(missing());
    const previousStatus = deployment.status;
    deployment.status = req.body.status;
    if (req.body.status === 'deployed') deployment.deployedAt = new Date();
    if (req.body.status === 'rolled_back') deployment.rolledBackAt = new Date();
    deployment.risk = await riskFor(deployment, service);
    const updated = await deployment.save();
    await ActivityLog.record({ actor: req.user._id, action: 'deployment.status_changed', entityType: 'Deployment', entityId: updated._id, serviceId: updated.serviceId, metadata: { from: previousStatus, to: updated.status } });
    if (updated.status === 'rolled_back') await recalculateServiceDeploymentRisks({ serviceId: updated.serviceId, owner: req.user._id });
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
}
