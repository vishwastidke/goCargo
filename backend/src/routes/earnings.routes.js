import { Router } from 'express';
import { validate } from '../middlewares/validator.middleware.js';
import { validateJwt } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/container.middleware.js';
import { getMyEarningsHandler } from '../controllers/earnings.controller.js';

const router = Router();

router.route('/').get(validateJwt, requireRole('LSP'), validate, getMyEarningsHandler);

export default router;
