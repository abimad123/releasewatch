// auth middleware - verifies JWT and attaches user to req.user
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { unauthorized } from '../utils/ApiError.js';

export async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return next(unauthorized('Authentication required'));
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (typeof payload.sub !== 'string') return next(unauthorized('Invalid or expired token'));
    const user = await User.findById(payload.sub).select('-passwordHash');
    if (!user) return next(unauthorized('Invalid or expired token'));
    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'CastError' || err.name === 'BSONError') return next(unauthorized('Invalid or expired token'));
    return next(unauthorized('Invalid or expired token'));
  }
}
