import { body, param } from 'express-validator';

const allowedSeverities = ['critical', 'high', 'medium', 'low'];
const allowedStatuses = ['open', 'investigating', 'mitigated', 'resolved'];
const validateBody = (allowed, required = []) => body().custom((value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Request body must be an object');
  const keys = Object.keys(value);
  if (!keys.length) throw new Error('Request body cannot be empty');
  if (keys.some((key) => !allowed.includes(key))) throw new Error('Unsupported request field');
  if (required.some((key) => !keys.includes(key))) throw new Error('Required fields are missing');
  return true;
});
const incidentId = param('id').isMongoId().withMessage('Invalid incident ID');
export const listValidator = [];
export const idValidator = [incidentId];
export const createValidator = [
  validateBody(['serviceId', 'deploymentId', 'title', 'description', 'severity', 'rootCause', 'detectedAt'], ['serviceId', 'title', 'severity']),
  body('serviceId').isMongoId().withMessage('Invalid service ID'),
  body('deploymentId').optional().isMongoId().withMessage('Invalid deployment ID'),
  body('title').isString().trim().isLength({ min: 3, max: 120 }).withMessage('Title must be 3–120 characters'),
  body('description').optional().isString().isLength({ max: 2000 }).withMessage('Description must be at most 2000 characters'),
  body('severity').isIn(allowedSeverities).withMessage('Invalid severity'),
  body('rootCause').optional().isString().isLength({ max: 1000 }).withMessage('Root cause must be at most 1000 characters'),
  body('detectedAt').optional().isISO8601().withMessage('Detected at must be a valid date'),
];
export const updateValidator = [
  incidentId,
  validateBody(['title', 'description', 'severity', 'rootCause'], []),
  body('title').optional().isString().trim().isLength({ min: 3, max: 120 }).withMessage('Title must be 3–120 characters'),
  body('description').optional().isString().isLength({ max: 2000 }).withMessage('Description must be at most 2000 characters'),
  body('severity').optional().isIn(allowedSeverities).withMessage('Invalid severity'),
  body('rootCause').optional().isString().isLength({ max: 1000 }).withMessage('Root cause must be at most 1000 characters'),
];
export const statusValidator = [incidentId, validateBody(['status'], ['status']), body('status').isIn(allowedStatuses).withMessage('Invalid incident status')];
