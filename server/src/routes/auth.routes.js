import express from 'express';
import { register, login, me } from '../controllers/auth.controller.js';
import { register as registerValidator, login as loginValidator } from '../validators/auth.validator.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

router.post('/register', registerValidator, validate, async (req, res, next) => {
  try {
    await register(req, res, next);
  } catch (err) {
    next(err);
  }
});

router.post('/login', loginValidator, validate, async (req, res, next) => {
  try {
    await login(req, res, next);
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, me);

export default router;
