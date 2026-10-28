import {Router} from 'express'
import {login, logout, registerUser, verifyEmail, resendVerification, refreshAccessToken, getCurrentUser} from '../controllers/auth.controller.js'
import {userRegisterValidator, userLoginValidator} from '../validators/index.js'
import { validate } from '../middlewares/validator.middleware.js';
import { validateJwt } from '../middlewares/auth.middleware.js';

const router = Router();

//unsecured routes
router.route("/register").post(userRegisterValidator(), validate, registerUser);
router.route("/login").post(userLoginValidator(), validate, login);
router.route("/verify-email/:verificationToken").get( verifyEmail);
router.route("/refresh-token").post( refreshAccessToken);

//secured routes
router.route("/logout").post(validateJwt, logout);
router.route("/current-user").post(validateJwt, getCurrentUser);
router.route("/resend-email-verification").post(validateJwt, resendVerification);


export default router;