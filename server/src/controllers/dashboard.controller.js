import Service from '../models/Service.js';
import Deployment from '../models/Deployment.js';
import Incident from '../models/Incident.js';
import { OPEN_INCIDENT_STATUSES } from '../services/riskAssessment.js';

const groups = async (Model, match, field) => Model.aggregate([
  { $match: match },
  { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  { $sort: { _id: 1 } },
]);

export async function summary(req, res, next) {
  try {
    const owner = req.user._id;
    const [totalServices, servicesByHealth, totalDeployments, deploymentsByStatus, riskGroups, totalActiveIncidents, incidentsBySeverity, recentDeployments, recentIncidents] = await Promise.all([
      Service.countDocuments({ owner }),
      groups(Service, { owner }, 'status'),
      Deployment.countDocuments({ owner }),
      groups(Deployment, { owner }, 'status'),
      groups(Deployment, { owner, 'risk.level': { $in: ['LOW', 'MEDIUM', 'HIGH'] } }, 'risk.level'),
      Incident.countDocuments({ owner, status: { $in: OPEN_INCIDENT_STATUSES } }),
      groups(Incident, { owner }, 'severity'),
      Deployment.find({ owner }).sort({ createdAt: -1 }).limit(5).lean(),
      Incident.find({ owner }).sort({ detectedAt: -1 }).limit(5).lean(),
    ]);
    const toCounts = (values, keys) => Object.fromEntries(keys.map((key) => [key, values.find((item) => item._id === key)?.count ?? 0]));
    res.json({ success: true, data: {
      totalServices,
      servicesByHealth: toCounts(servicesByHealth, ['healthy', 'degraded', 'down', 'maintenance', 'unknown']),
      totalDeployments,
      deploymentsByStatus: toCounts(deploymentsByStatus, ['planned', 'approved', 'rejected', 'deployed', 'failed', 'rolled_back']),
      deploymentRisk: toCounts(riskGroups, ['LOW', 'MEDIUM', 'HIGH']),
      totalActiveIncidents,
      incidentsBySeverity: toCounts(incidentsBySeverity, ['critical', 'high', 'medium', 'low']),
      recentDeployments,
      recentIncidents,
    } });
  } catch (err) { next(err); }
}
