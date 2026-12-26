import express from 'express';
import authRoutes from './auth.routes.js';
import serviceRoutes from './service.routes.js';
import deploymentRoutes from './deployment.routes.js';
import incidentRoutes from './incident.routes.js';
import activityRoutes from './activity.routes.js';

const router = express.Router();

router.use('/api/v1/auth', authRoutes);
router.use('/api/v1/services', serviceRoutes);
router.use('/api/v1/deployments', deploymentRoutes);
router.use('/api/v1/incidents', incidentRoutes);
router.use('/api/v1/activity', activityRoutes);

export default router;
