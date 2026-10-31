import { Router } from 'express';
import { validateJwt } from '../middlewares/auth.middleware.js';
import {
  getProfileController,
  updateProfileController,
} from '../controllers/profile.controller.js';

const router = Router();

//secured routes
router.route('/update-profile').patch(validateJwt, updateProfileController);
router.route('/get-profile').get(validateJwt, getProfileController);

export default router;
