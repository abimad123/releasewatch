// ESM-compatible service validators for Express (express-validator v7+).
import { body, param } from 'express-validator';

export const getAllValidator = [];

export const getByIdValidator = [
  param('id').isMongoId().withMessage('Invalid service ID'),
];

export const createValidator = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters'),
  body('description').trim().isLength({ max: 500 }).withMessage('Description must be at most 500 characters'),
  body('environment').trim().isIn(['production', 'staging', 'development']).withMessage('Invalid environment'),
  body('repositoryUrl').optional().isURL().withMessage('Repository URL must be valid'),
  body('tags').optional().isArray({ max: 10 }).withMessage('Tags must be an array with max 10 items'),
];

export const updateValidator = [
  body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters'),
  body('description').optional().trim().isLength({ max: 500 }).withMessage('Description must be at most 500 characters'),
  body('environment').optional().trim().isIn(['production', 'staging', 'development']).withMessage('Invalid environment'),
  body('repositoryUrl').optional().isURL().withMessage('Repository URL must be valid'),
  body('tags').optional().isArray({ max: 10 }).withMessage('Tags must be an array with max 10 items'),
];