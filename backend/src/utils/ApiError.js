/**
 * src/utils/ApiError.js
 *
 * WHY: Express's default Error class doesn't carry HTTP status codes or a
 * structured "errors" list. By extending Error, every throw in the codebase
 * produces an object the centralized error middleware can format consistently.
 */
class ApiError extends Error {
  /**
   * @param {number} statusCode  HTTP status code (400, 401, 403, 404, 500…)
   * @param {string} message     Human-readable error message
   * @param {Array}  errors      Optional array of validation errors
   */
  constructor(statusCode, message, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true; // distinguishes our errors from unexpected crashes

    // Maintain proper stack trace in V8 (Node.js)
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
