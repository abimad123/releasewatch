export const RISK_WEIGHTS = Object.freeze({ environment: 0.30, changeType: 0.20, serviceHealth: 0.20, openIncidents: 0.15, incompleteChecklist: 0.10, rollbackHistory: 0.05 });
export const DEFAULT_CHECKLIST = Object.freeze([
  { key: 'tests_passed', label: 'Tests passed', mandatory: true, completed: false },
  { key: 'code_reviewed', label: 'Code reviewed', mandatory: true, completed: false },
  { key: 'rollback_prepared', label: 'Rollback plan prepared', mandatory: true, completed: false },
  { key: 'monitoring_ready', label: 'Monitoring readiness confirmed', mandatory: true, completed: false },
]);

// Recalculate active, decision-relevant records. Rejected and rolled-back records are terminal history.
export const RISK_RECALCULATION_STATUSES = Object.freeze(['planned', 'approved', 'deployed', 'failed']);
export const OPEN_INCIDENT_STATUSES = Object.freeze(['open', 'investigating']);

// Normalization maps are fixed so the same deployment context always yields the same score.
export const normalizeRiskFactors = ({ environment, changeType, serviceHealth, openIncidents, incompleteChecklist, rollbackHistory }) => {
  const environmentMap = { development: 0.1, staging: 0.5, production: 1 };
  const changeMap = { patch: 0.2, minor: 0.4, major: 0.8, hotfix: 1 };
  const healthMap = { healthy: 0, unknown: 0.5, maintenance: 0.6, degraded: 0.8, down: 1 };
  if (!(environment in environmentMap) || !(changeType in changeMap) || !(serviceHealth in healthMap)) throw new TypeError('Risk calculation requires valid environment, change type, and service health');
  if (!Number.isInteger(openIncidents) || openIncidents < 0 || !Number.isInteger(incompleteChecklist) || incompleteChecklist < 0 || !Number.isInteger(rollbackHistory) || rollbackHistory < 0) throw new TypeError('Risk counts must be non-negative integers');
  return {
    environment: environmentMap[environment],
    changeType: changeMap[changeType],
    serviceHealth: healthMap[serviceHealth],
    openIncidents: Math.min(openIncidents / 5, 1),
    incompleteChecklist: Math.min(incompleteChecklist / DEFAULT_CHECKLIST.filter((item) => item.mandatory).length, 1),
    rollbackHistory: Math.min(rollbackHistory / 3, 1),
  };
};

export function calculateRisk(input) {
  const normalized = normalizeRiskFactors(input);
  const factors = Object.entries(RISK_WEIGHTS).map(([key, weight]) => ({ key, weight, normalized: normalized[key], contribution: weight * normalized[key] }));
  const score = Math.round(100 * factors.reduce((sum, factor) => sum + factor.contribution, 0));
  return { score, level: score < 40 ? 'LOW' : score < 70 ? 'MEDIUM' : 'HIGH', factors, computedAt: new Date() };
}
