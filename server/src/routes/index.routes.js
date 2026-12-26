import express from 'express';
import authRoutes from './auth.routes.js';
import serviceRoutes from './service.routes.js';
import deploymentRoutes from './deployment.routes.js';
import incidentRoutes from './incident.routes.js';
import activityRoutes from './activity.routes.js';
import dashboardRoutes from './dashboard.routes.js';

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/services', serviceRoutes);
router.use('/deployments', deploymentRoutes);
router.use('/incidents', incidentRoutes);
router.use('/activity', activityRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;
