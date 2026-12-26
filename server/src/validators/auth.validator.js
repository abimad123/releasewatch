// ESM-compatible validators for Express (express-validator v7+).
import { body } from 'express-validator';

export const register = [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2–60 characters'),
  body('email').trim().isEmail().withMessage('A valid email address is required'),
  body('password').required().isLength({ min: 8 }).withMessage('Password must be at least 8 characters long'),
];

export const login = [
  body('email').trim().isEmail().withMessage('A valid email address is required'),
  body('password').required().withMessage('Password is required'),
];
