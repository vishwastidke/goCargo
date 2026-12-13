import { Router } from 'express';
import { validate } from '../middlewares/validator.middleware.js';
import { validateJwt } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/container.middleware.js';
import {
  getBookingInfoValidator,
  createHoldValidator,
  bookingIdParam,
} from '../validators/index.js';
import {
  getBookingInfo,
  createHoldHandler,
  releaseHoldHandler,
  getBookingHandler,
  listBookingHandler,
  payBookingHandler,
  confirmDeliveryHandler,
} from '../controllers/booking.controller.js';

const router = Router();

router
  .route('/containers/:containerId/booking-info')
  .get(validateJwt, getBookingInfoValidator(), requireRole('SHIPPER'), validate, getBookingInfo);
router
  .route('/hold-space')
  .post(validateJwt, createHoldValidator, requireRole('SHIPPER'), validate, createHoldHandler);
router
  .route('/:id/release')
  .post(validateJwt, bookingIdParam, requireRole('SHIPPER'), validate, releaseHoldHandler);
router
  .route('/list')
  .get(validateJwt, requireRole('SHIPPER', 'LSP', 'ADMIN'), validate, listBookingHandler);
router
  .route('/:id')
  .get(
    validateJwt,
    bookingIdParam,
    requireRole('SHIPPER', 'LSP', 'ADMIN'),
    validate,
    getBookingHandler,
  );
router
  .route('/:id/pay')
  .post(validateJwt, bookingIdParam, requireRole('SHIPPER'), validate, payBookingHandler);
router
  .route('/:id/confirm-delivery')
  .post(validateJwt, bookingIdParam, requireRole('LSP'), validate, confirmDeliveryHandler);

export default router;
