import { body, param } from 'express-validator';
import { DEFAULT_CHECKLIST } from '../services/riskAssessment.js';

const validObjectBody = (allowed, requireKeys = []) => body().custom((value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Request body must be an object');
  const keys = Object.keys(value);
  if (!keys.length) throw new Error('Request body cannot be empty');
  if (keys.some((key) => !allowed.includes(key))) throw new Error('Unsupported request field');
  if (requireKeys.some((key) => !keys.includes(key))) throw new Error('Required fields are missing');
  return true;
});

const id = param('id').isMongoId().withMessage('Invalid deployment ID');
export const listValidator = [];
export const getValidator = [id];
export const createValidator = [
  validObjectBody(['serviceId', 'version', 'changeType', 'environment', 'notes'], ['serviceId', 'version', 'changeType', 'environment']),
  body('serviceId').isMongoId().withMessage('Invalid service ID'),
  body('version').isString().matches(/^\d+\.\d+\.\d+([-.][A-Za-z0-9.]+)?$/).withMessage('Version must follow semantic version format'),
  body('changeType').isIn(['patch', 'minor', 'major', 'hotfix']).withMessage('Invalid change type'),
  body('environment').isIn(['production', 'staging', 'development']).withMessage('Invalid environment'),
  body('notes').optional().isString().isLength({ max: 1000 }).withMessage('Notes must be at most 1000 characters'),
];
export const checklistValidator = [
  id,
  validObjectBody(['checklist'], ['checklist']),
  body('checklist').isArray({ min: 1 }).withMessage('Checklist must be a non-empty array'),
  body('checklist.*').isObject().withMessage('Each checklist item must be an object'),
  body('checklist.*.key').isIn(DEFAULT_CHECKLIST.map((item) => item.key)).withMessage('Unknown checklist key'),
  body('checklist.*.completed').isBoolean().withMessage('Checklist completed must be boolean'),
  body('checklist.*').custom((item) => Object.keys(item).every((key) => ['key', 'completed'].includes(key))).withMessage('Unsupported checklist field'),
];
export const rejectValidator = [id, validObjectBody(['reason'], ['reason']), body('reason').isString().trim().isLength({ min: 1, max: 500 }).withMessage('Rejection reason is required and must be at most 500 characters')];
export const statusValidator = [id, validObjectBody(['status'], ['status']), body('status').isIn(['deployed', 'failed', 'rolled_back']).withMessage('Invalid target status')];
