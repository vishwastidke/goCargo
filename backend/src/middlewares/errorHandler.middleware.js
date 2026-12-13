import { ApiError } from '../utils/api-error.js';

export function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      code: err.code || 'INTERNAL_ERROR',
      message: err.message || 'Something went wrong',
      errors: err.errors ?? {},
      msg: 'from error handler',
    });
  }

  console.error(err); // details stay in the server log

  res.status(500).json({
    success: false,
    code: 'INTERNAL_ERROR',
    message: 'Something went wrong',
    errors: [],
  });
  next();
}
