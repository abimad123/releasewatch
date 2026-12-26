import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listValidator, getValidator, createValidator, checklistValidator, rejectValidator, statusValidator } from '../validators/deployment.validator.js';
import { list, get, create, updateChecklist, approve, reject, changeStatus } from '../controllers/deployment.controller.js';

const router = express.Router();
router.use(authenticate);
router.get('/', listValidator, validate, list);
router.post('/', createValidator, validate, create);
router.get('/:id', getValidator, validate, get);
router.patch('/:id/checklist', checklistValidator, validate, updateChecklist);
router.post('/:id/approve', getValidator, validate, approve);
router.post('/:id/reject', rejectValidator, validate, reject);
router.patch('/:id/status', statusValidator, validate, changeStatus);
export default router;
