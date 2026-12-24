import { body } from 'express-validator';

const registerValidator = [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2–60 characters'),
  body('email').trim().isEmail().withMessage('A valid email address is required'),
  body('password').required().isLength({ min: 8 }).withMessage('Password must be at least 8 characters long'),
];

const loginValidator = [
  body('email').trim().isEmail().withMessage('A valid email address is required'),
  body('password').required().withMessage('Password is required'),
];

module.exports = {
  register: registerValidator,
  login: loginValidator,
};
