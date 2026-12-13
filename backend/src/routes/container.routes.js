import { Router } from 'express';
import {
  addContainer,
  updateContainerHandler,
  deleteContainerHandler,
  getMyContainersHandlers,
  getContainerByIdHandler,
  listBookableContainersHandler,
} from '../controllers/container.controller.js';
import {
  createContainerValidator,
  updateContainerValidator,
  listQueryValidator,
  listBookableContainersValidator,
} from '../validators/index.js';
import { validate } from '../middlewares/validator.middleware.js';
import { validateJwt } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/container.middleware.js';

const router = Router();

router
  .route('/create-container')
  .post(validateJwt, createContainerValidator(), requireRole('LSP'), validate, addContainer);
router
  .route('/update-container/:id')
  .patch(
    validateJwt,
    updateContainerValidator,
    requireRole('LSP', 'ADMIN'),
    validate,
    updateContainerHandler,
  );
router
  .route('/delete-container/:id')
  .post(validateJwt, requireRole('LSP'), validate, deleteContainerHandler);
router
  .route('/my-containers')
  .get(validateJwt, listQueryValidator(), requireRole('LSP'), validate, getMyContainersHandlers);
router
  .route('/get-container/:id')
  .get(validateJwt, requireRole('SHIPPER', 'LSP', 'ADMIN'), validate, getContainerByIdHandler);
router
  .route('/find-containers')
  .get(
    validateJwt,
    listBookableContainersValidator,
    requireRole('SHIPPER'),
    validate,
    listBookableContainersHandler,
  );

export default router;
