import { Router } from 'express';
import { validateJwt } from '../middlewares/auth.middleware.js';
import { listTerminalHandler } from '../controllers/terminal.controller.js';

const router = Router();

router.route('/get-terminals').get(validateJwt, listTerminalHandler);

export default router;
