import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError, unauthorized, badRequest } from '../utils/ApiError.js';
import { sendData } from '../utils/ApiResponse.js';

// eslint-disable-next-line no-unused-vars
export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const existing = await User.findOne({ email }).lean();
    if (existing) return next(new ApiError(409, 'VALIDATION_ERROR', 'Email already registered'));

    const passwordHash = await bcrypt.hash(password, 12);
    const user = new User({ name, email, passwordHash });
    await user.save();

    const token = jwt.sign({ sub: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '2h' });
    sendData(res, 201, { user: { id: user._id, name: user.name, email: user.email, role: user.role }, token });
  } catch (err) {
    if (err.code === 11000 && err.keyPattern?.email) {
      return next(new ApiError(409, 'VALIDATION_ERROR', 'Email already registered'));
    }
    next(err);
  }
}

// eslint-disable-next-line no-unused-vars
export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+passwordHash').lean();
    if (!user) return next(unauthorized('Invalid credentials'));

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) return next(unauthorized('Invalid credentials'));

    const token = jwt.sign({ sub: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '2h' });
    sendData(res, 200, { user: { id: user._id, name: user.name, email: user.email, role: user.role }, token });
  } catch (err) {
    next(err);
  }
}

// eslint-disable-next-line no-unused-vars
export async function me(req, res, next) {
  try {
    const user = await User.findById(req.user._id).select('-passwordHash').lean();
    const profile = user && {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
    sendData(res, 200, { user: profile });
  } catch (err) {
    next(err);
  }
}
