import { Router } from 'express';
import { validate } from '../middlewares/validator.middleware.js';
import { validateJwt } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/container.middleware.js';
import {
  sendMessageHandler,
  getMessagesHandler,
  markChatReadHandler,
  listThreadsHandler,
  hasUnreadHandler,
} from '../controllers/chat.controller.js';

const router = Router();

router
  .route('/:bookingId/messages')
  .post(validateJwt, requireRole('SHIPPER', 'LSP'), validate, sendMessageHandler);
router
  .route('/:bookingId/messages')
  .get(validateJwt, requireRole('SHIPPER', 'LSP'), validate, getMessagesHandler);
router
  .route('/:bookingId/messages/read')
  .post(validateJwt, requireRole('SHIPPER', 'LSP'), validate, markChatReadHandler);
router
  .route('/threads')
  .get(validateJwt, requireRole('SHIPPER', 'LSP'), validate, listThreadsHandler);
router.route('/unread').get(validateJwt, requireRole('SHIPPER', 'LSP'), validate, hasUnreadHandler);

export default router;
