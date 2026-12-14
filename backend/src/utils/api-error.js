import { ERROR_CODES } from './errorCodes.js';
class ApiError extends Error {
  constructor(statusCode, message = 'something went wrong', errors = {}, stack = '', code = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code ?? message;
    this.data = null;
    this.message = message;
    this.success = false;
    this.errors = errors;

    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  static fromCode(code, errors = {}) {
    const def = ERROR_CODES[code] ?? ERROR_CODES.INTERNAL_ERROR;
    return new ApiError(def.status, def.message, errors, '', code);
  }
}

export { ApiError };
