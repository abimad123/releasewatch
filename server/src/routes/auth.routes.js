import express from 'express';
import { register, login } from '../controllers/auth.controller.js';
import { register as registerValidator, login as loginValidator } from '../validators/auth.validator.js';
import { authenticate } from '../middleware/auth.js';
import { sendData } from '../utils/ApiResponse.js';

const router = express.Router();

router.post('/register', registerValidator, async (req, res, next) => {
  try {
    await register(req, res, next);
  } catch (err) {
    next(err);
  }
});

router.post('/login', loginValidator, async (req, res, next) => {
  try {
    await login(req, res, next);
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = req.user;
    sendData(res, 200, { user });
  } catch (err) {
    next(err);
  }
});

export default router;