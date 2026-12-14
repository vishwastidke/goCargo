import { body, param, query } from 'express-validator';
import { AvailableUserRoles } from '../utils/constants.js';

const ALLOWED_UPDATE_FIELDS = [
  'departureAt',
  'cutoffAt',
  'estimatedArrivalAt',
  'minCbmRequired',
  'pricePerCbm',
  'categoriesAllowed',
  'isActive',
];
const twoDecimals = (val) => {
  const num = Number(val);
  return Math.round(num * 100) / 100 === num;
};

const meterField = (fieldPath, label) =>
  body(fieldPath)
    .isFloat({ gt: 0, max: 20 })
    .withMessage(`${label} must be greater than 0 and at most 20`)
    .custom(twoDecimals)
    .withMessage('Up to 2 decimals')
    .toFloat();

export const bookingIdParam = param('id').isUUID().withMessage('NOT_FOUND');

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

const createContainerValidator = () => {
  return [
    body('originTerminal')
      .trim()
      .notEmpty()
      .withMessage('Origin terminal is required')
      .isLength({ max: 255 })
      .withMessage('Origin terminal cannot exceed 255 characters'),

    body('destinationTerminal')
      .trim()
      .notEmpty()
      .withMessage('Destination terminal is required')
      .isLength({ max: 255 })
      .withMessage('Destination terminal cannot exceed 255 characters'),

    body('containerType')
      .isIn(['20FT', '40FT', '40HC'])
      .notEmpty()
      .withMessage('Container type must be one of: 20FT, 40FT, 40HC'),

    body('departureAt')
      .isISO8601()
      .notEmpty()
      .withMessage('Departure date must be a valid ISO 8601 date')
      .toDate()
      .custom((departureAt) => {
        if (departureAt <= new Date()) {
          throw new Error('Departure must be in the future');
        }
        return true;
      }),

    body('cutoffAt')
      .isISO8601()
      .notEmpty()
      .withMessage('Cut-off date must be a valid ISO 8601 date')
      .toDate()
      .custom((cutoffAt, { req }) => {
        const departureAt = req.body.departureAt ? new Date(req.body.departureAt) : null;

        if (departureAt && !isNaN(departureAt.getTime())) {
          if (cutoffAt >= departureAt) {
            throw new Error('Cut-off must be before departure');
          }
        }
        return true;
      }),

    body('estimatedArrivalAt')
      .optional()
      .isISO8601()
      .withMessage('ETA must be a valid ISO 8601 date')
      .toDate(),

    body('containerLength')
      .notEmpty()
      .isFloat({ gt: 0 })
      .withMessage('Container length must be a positive number')
      .toFloat(),

    body('containerWidth')
      .notEmpty()
      .isFloat({ gt: 0 })
      .withMessage('Container width must be a positive number')
      .toFloat(),

    body('containerHeight')
      .notEmpty()
      .isFloat({ gt: 0 })
      .withMessage('Container height must be a positive number')
      .toFloat(),

    body('totalCbm')
      .isFloat({ gt: 0 })
      .notEmpty()
      .withMessage('Total CBM must be a positive number')
      .toFloat(),

    body('availableCbm')
      .isFloat({ gt: 0 })
      .notEmpty()
      .withMessage('Total CBM must be a positive number')
      .toFloat(),

    body('totalWeightKg')
      .isFloat({ gt: 0 })
      .notEmpty()
      .withMessage('Total weight must be a positive number')
      .toFloat(),

    body('availableWeightKg')
      .isFloat({ gt: 0 })
      .notEmpty()
      .withMessage('Total weight must be a positive number')
      .toFloat(),

    body('minCbmRequired')
      .notEmpty()
      .isFloat({ gt: 0 })
      .withMessage('Minimum CBM required must be a positive number')
      .toFloat()
      .custom((minCbmRequired, { req }) => {
        const totalCbm = parseFloat(req.body.totalCbm);

        if (!isNaN(totalCbm) && minCbmRequired > totalCbm) {
          throw new Error('Minimum CBM cannot be more than total CBM');
        }
        return true;
      }),

    body('pricePerCbm')
      .isFloat({ gt: 0 })
      .notEmpty()
      .withMessage('Price per CBM must be a positive number')
      .toFloat(),

    body('categoriesAllowed')
      .optional()
      .isArray()
      .withMessage('categoriesAllowed must be an array'),

    body('isActive')
      .default(true)
      .isBoolean()
      .withMessage('isActive must be a boolean')
      .toBoolean(),
  ];
};

const updateContainerValidator = [
  body().custom((value, { req }) => {
    const keys = Object.keys(req.body || {});
    if (keys.length === 0) {
      throw new Error('Send at least one field to update');
    }
    return true;
  }),

  body().custom((value, { req }) => {
    const keys = Object.keys(req.body || {});
    const unexpectedFields = keys.filter((key) => !ALLOWED_UPDATE_FIELDS.includes(key));

    if (unexpectedFields.length > 0) {
      throw new Error(
        `Unexpected or locked field(s) cannot be updated: ${unexpectedFields.join(', ')}`,
      );
    }
    return true;
  }),

  param('id').isUUID().withMessage('Invalid container id'),

  body('departureAt')
    .optional()
    .isISO8601()
    .withMessage('Departure date must be a valid ISO 8601 date')
    .toDate(),

  body('cutoffAt')
    .optional()
    .isISO8601()
    .withMessage('Cut-off date must be a valid ISO 8601 date')
    .toDate(),

  body('estimatedArrivalAt')
    .optional()
    .isISO8601()
    .withMessage('ETA must be a valid ISO 8601 date')
    .toDate(),

  body('minCbmRequired')
    .optional()
    .isFloat({ gt: 0 })
    .withMessage('Minimum CBM required must be a positive number')
    .toFloat(),

  body('pricePerCbm')
    .optional()
    .isFloat({ gt: 0 })
    .withMessage('Price per CBM must be a positive number')
    .toFloat(),

  body('categoriesAllowed').optional().isArray().withMessage('categoriesAllowed cannot be empty'),

  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean').toBoolean(),
];

const listQueryValidator = () => {
  return [
    query('page')
      .default(1)
      .isInt({ min: 1 })
      .withMessage('Page must be an integer greater than or equal to 1')
      .toInt(),

    query('limit')
      .default(10)
      .isInt({ min: 1, max: 50 })
      .withMessage('Limit must be an integer between 1 and 50')
      .toInt(),

    query('tab')
      .optional()
      .isIn(['active', 'inactive', 'departed'])
      .withMessage('Tab must be one of: active, inactive, departed'),
  ];
};

const listBookableContainersValidator = [
  query('page').default(1).isInt({ min: 1 }).withMessage('Page must be an integer >= 1').toInt(),

  query('limit')
    .default(10)
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be an integer between 1 and 100')
    .toInt(),

  query('origin').trim().notEmpty().withMessage('Origin terminal is required'),

  query('destination').trim().notEmpty().withMessage('Destination terminal is required'),

  query('readyBy').isISO8601().withMessage('readyBy must be a valid ISO 8601 date').toDate(),

  query('category').trim().notEmpty().withMessage('Cargo category is required'),

  query('length').isFloat({ gt: 0 }).withMessage('Length must be a positive number').toFloat(),

  query('width').isFloat({ gt: 0 }).withMessage('Width must be a positive number').toFloat(),

  query('height').isFloat({ gt: 0 }).withMessage('Height must be a positive number').toFloat(),

  query('weight').isFloat({ gt: 0 }).withMessage('Weight must be a positive number').toFloat(),
];

const getBookingInfoValidator = () => {
  return [param('containerId').notEmpty().withMessage('Continaer Id is required')];
};

const createHoldValidator = [
  body('containerId').isUUID().withMessage('containerId must be a valid UUID'),

  // --- Nested: cargo ---
  body('cargo').isObject().withMessage('cargo must be an object'),

  meterField('cargo.length', 'Cargo length'),
  meterField('cargo.width', 'Cargo width'),
  meterField('cargo.height', 'Cargo height'),

  body('cargo.weightKg')
    .isFloat({ gt: 0, max: 100000 })
    .withMessage('Weight must be greater than 0 and at most 100,000 kg')
    .custom(twoDecimals)
    .withMessage('Up to 2 decimals')
    .toFloat(),

  body('cargo.category')
    .trim()
    .notEmpty()
    .withMessage('Cargo category is required')
    .isLength({ max: 100 })
    .withMessage('Cargo category cannot exceed 100 characters'),

  body('cargo.instructions')
    .optional()
    .isString()
    .withMessage('Instructions must be a string')
    .isLength({ max: 500 })
    .withMessage('Instructions cannot exceed 500 characters'),

  // --- Nested: consignee ---
  body('consignee').isObject().withMessage('consignee must be an object'),

  body('consignee.name')
    .trim()
    .notEmpty()
    .withMessage('Consignee name is required')
    .isLength({ max: 255 })
    .withMessage('Consignee name cannot exceed 255 characters'),

  body('consignee.company')
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage('Company name cannot exceed 255 characters'),

  body('consignee.email')
    .trim()
    .isEmail()
    .withMessage('Invalid email address')
    .isLength({ max: 255 })
    .withMessage('Email cannot exceed 255 characters')
    .normalizeEmail(),

  body('consignee.phone')
    .optional({ values: 'falsy' }) // Allows undefined or "" (matches .optional().or(z.literal('')))
    .trim()
    .matches(/^[0-9+()\-\s]{6,30}$/)
    .withMessage('Invalid phone'),
];

export {
  userRegisterValidator,
  userLoginValidator,
  createContainerValidator,
  updateContainerValidator,
  listQueryValidator,
  listBookableContainersValidator,
  getBookingInfoValidator,
  createHoldValidator,
};
