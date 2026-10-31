import { body } from 'express-validator';
import { AvailableUserRoles } from '../utils/constants.js';

const userRegisterValidator = () => {
  return [
    body('name').notEmpty().trim().withMessage('name is required'),
    body('email')
      .trim()
      .notEmpty()
      .withMessage('email is required')
      .isEmail()
      .withMessage('email is invalid'),
    body('password').trim().notEmpty().withMessage('password is required'),
    body('role').trim().notEmpty().withMessage('role is required').isIn(AvailableUserRoles),
  ];
};

const userLoginValidator = () => {
  return [
    body('email').optional().isEmail().notEmpty().withMessage('email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ];
};

export { userRegisterValidator, userLoginValidator };
