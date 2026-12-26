import Deployment from '../models/Deployment.js';
import Service from '../models/Service.js';
import Incident from '../models/Incident.js';
import { calculateRisk, RISK_RECALCULATION_STATUSES, OPEN_INCIDENT_STATUSES } from './riskAssessment.js';

export async function recalculateServiceDeploymentRisks({ serviceId, owner }) {
  const service = await Service.findOne({ _id: serviceId, owner }).lean();
  if (!service) return 0;
  const deployments = await Deployment.find({ serviceId, owner, status: { $in: RISK_RECALCULATION_STATUSES } });
  const [openIncidents, rollbackHistory] = await Promise.all([
    Incident.countDocuments({ serviceId, owner, status: { $in: OPEN_INCIDENT_STATUSES } }),
    Deployment.countDocuments({ serviceId, owner, status: 'rolled_back' }),
  ]);
  for (const deployment of deployments) {
    deployment.risk = calculateRisk({
      environment: deployment.environment,
      changeType: deployment.changeType,
      serviceHealth: service.status,
      openIncidents,
      incompleteChecklist: deployment.checklist.filter((item) => item.mandatory && !item.completed).length,
      rollbackHistory,
    });
    await deployment.save();
  }
  return deployments.length;
}
