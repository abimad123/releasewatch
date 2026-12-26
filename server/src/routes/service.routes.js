import express from 'express';
import { getAll, getById, create, update, remove } from '../controllers/service.controller.js';
import { getAllValidator, getByIdValidator, createValidator, updateValidator } from '../validators/service.validator.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getAllValidator, async (req, res, next) => {
  try {
    await getAll(req, res, next);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', getByIdValidator, async (req, res, next) => {
  try {
    await getById(req, res, next);
  } catch (err) {
    next(err);
  }
});

router.post('/', createValidator, async (req, res, next) => {
  try {
    await create(req, res, next);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', updateValidator, async (req, res, next) => {
  try {
    await update(req, res, next);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await remove(req, res, next);
  } catch (err) {
    next(err);
  }
});

export default router;