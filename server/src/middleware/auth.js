// auth middleware - verifies JWT and attaches user to req.user
import jwt from 'jsonwebtoken';
import { ApiError, unauthorized } from '../utils/ApiError.js';

export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return next(unauthorized('Authentication required'));
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload; // sub: user ID
    next();
  } catch (err) {
    return next(unauthorized('Invalid or expired token'));
  }
}