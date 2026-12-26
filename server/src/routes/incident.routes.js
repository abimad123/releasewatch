import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listValidator, idValidator, createValidator, updateValidator, statusValidator } from '../validators/incident.validator.js';
import { list, get, create, update, changeStatus } from '../controllers/incident.controller.js';

const router = express.Router();
router.use(authenticate);
router.get('/', listValidator, validate, list);
router.post('/', createValidator, validate, create);
router.get('/:id', idValidator, validate, get);
router.patch('/:id', updateValidator, validate, update);
router.patch('/:id/status', statusValidator, validate, changeStatus);
export default router;
