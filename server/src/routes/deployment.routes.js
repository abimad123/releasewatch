import express from 'express';

const router = express.Router();

// Placeholder — full deployment module built in later phase
router.get('/', (req, res) => res.json({ success: true, data: [] }));
router.post('/', (req, res) => res.json({ success: true, data: {} }));

export default router;