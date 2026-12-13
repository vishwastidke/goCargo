import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { validate } from '../middlewares/validator.middleware.js';
import { validateJwt } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/container.middleware.js';
import { demoLogin, demoDeliveryHint } from '../controllers/demo.controller.js';

const router = Router();
const limiter = rateLimit({
  windowMs: 60_000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/login', limiter, demoLogin);
router.get(
  '/delivery-code/:bookingId',
  validateJwt,
  requireRole('LSP'),
  validate,
  demoDeliveryHint,
);

export default router;
