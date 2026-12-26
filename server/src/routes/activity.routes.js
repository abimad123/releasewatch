import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listValidator } from '../validators/activity.validator.js';
import { list } from '../controllers/activity.controller.js';

const router = express.Router();

router.use(authenticate);
router.get('/', listValidator, validate, list);

export default router;
