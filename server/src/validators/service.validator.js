// ESM-compatible service validators for Express (express-validator v7+).
import { body, param } from 'express-validator';

export const getAllValidator = [];

export const getByIdValidator = [
  param('id').isMongoId().withMessage('Invalid service ID'),
];

export const createValidator = [
  body().custom((value) => { if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Request body must be an object'); const allowed = ['name', 'description', 'environment', 'repositoryUrl', 'tags']; const extra = Object.keys(value).filter((key) => !allowed.includes(key)); if (extra.length) throw new Error(`Unsupported fields: ${extra.join(', ')}`); return true; }),
  body('name').exists().bail().isString().bail().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters'),
  body('description').exists().bail().isString().bail().trim().isLength({ max: 500 }).withMessage('Description must be at most 500 characters'),
  body('environment').exists().bail().isString().bail().trim().isIn(['production', 'staging', 'development']).withMessage('Invalid environment'),
  body('repositoryUrl').optional().isString().bail().isURL().withMessage('Repository URL must be valid'),
  body('tags').optional().isArray({ max: 10 }).withMessage('Tags must be an array with max 10 items'),
  body('tags.*').optional().isString().withMessage('Tags must contain only strings'),
];

export const updateValidator = [
  param('id').isMongoId().withMessage('Invalid service ID'),
  body().custom((value) => { if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Request body must be an object'); const allowed = ['name', 'description', 'environment', 'repositoryUrl', 'tags']; const keys = Object.keys(value); if (!keys.length) throw new Error('At least one field is required'); const extra = keys.filter((key) => !allowed.includes(key)); if (extra.length) throw new Error(`Unsupported fields: ${extra.join(', ')}`); return true; }),
  body('name').optional().isString().bail().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters'),
  body('description').optional().isString().bail().trim().isLength({ min: 1, max: 500 }).withMessage('Description must be 1–500 characters'),
  body('environment').optional().isString().bail().trim().isIn(['production', 'staging', 'development']).withMessage('Invalid environment'),
  body('repositoryUrl').optional().isString().bail().isURL().withMessage('Repository URL must be valid'),
  body('tags').optional().isArray({ max: 10 }).withMessage('Tags must be an array with max 10 items'),
  body('tags.*').optional().isString().withMessage('Tags must contain only strings'),
];

export const deleteValidator = [param('id').isMongoId().withMessage('Invalid service ID')];

export const healthValidator = [
  param('id').isMongoId().withMessage('Invalid service ID'),
  body().custom((value) => { if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Request body must be an object'); const allowed = ['status', 'healthNote']; const keys = Object.keys(value); if (!keys.includes('status')) throw new Error('Status is required'); const extra = keys.filter((key) => !allowed.includes(key)); if (extra.length) throw new Error(`Unsupported fields: ${extra.join(', ')}`); return true; }),
  body('status').isString().bail().isIn(['healthy', 'degraded', 'down', 'maintenance', 'unknown']).withMessage('Invalid health status'),
  body('healthNote').optional({ values: 'undefined' }).isString().bail().isLength({ max: 300 }).withMessage('Health note must be at most 300 characters'),
];
