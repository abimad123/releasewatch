import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { summary } from '../controllers/dashboard.controller.js';

const router = express.Router();
router.use(authenticate);
router.get('/summary', summary);
export default router;
