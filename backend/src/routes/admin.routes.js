import { Router } from 'express';
import { validate } from '../middlewares/validator.middleware.js';
import { validateJwt } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/container.middleware.js';
import {
  getOverview,
  listBookings,
  listContainers,
  listLsps,
  listShippers,
  rejectLsp,
  approveLsp,
} from '../controllers/admin.controller.js';
const router = Router();

router.route('/overview').get(validateJwt, requireRole('ADMIN'), validate, getOverview);
router.route('/lsps').get(validateJwt, requireRole('ADMIN'), validate, listLsps);
router.route('/lsps/:id/approve').patch(validateJwt, requireRole('ADMIN'), validate, approveLsp);
router.route('/lsps/:id/reject').patch(validateJwt, requireRole('ADMIN'), validate, rejectLsp);
router.route('/exporters').get(validateJwt, requireRole('ADMIN'), validate, listShippers);
router.route('/bookings').get(validateJwt, requireRole('ADMIN'), validate, listBookings);
router.route('/containers').get(validateJwt, requireRole('ADMIN'), validate, listContainers);

export default router;
