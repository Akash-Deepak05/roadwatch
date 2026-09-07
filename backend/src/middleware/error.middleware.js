/**
 * src/middleware/error.middleware.js
 *
 * WHY: Centralized error handling is the Express best-practice alternative to
 * try/catch in every controller. Any unhandled throw eventually reaches this
 * middleware (4-argument signature = error handler in Express).
 *
 * What it does:
 *  - Handles our own ApiError objects (operational errors)
 *  - Handles Mongoose validation errors (field-level problems)
 *  - Handles Mongoose duplicate-key errors (E11000)
 *  - Falls back to 500 for unexpected programming errors
 *  - In development, includes the stack trace; in production, hides it
 */
const ApiError = require('../utils/ApiError');

const errorMiddleware = (err, req, res, next) => {
  let error = err;

  // ── Mongoose validation error (e.g. required field missing) ──────────────
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    error = new ApiError(422, 'Validation failed', errors);
  }

  // ── Mongoose duplicate key (e.g. duplicate email) ─────────────────────────
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    error = new ApiError(409, `A record with this ${field} already exists`);
  }

  // ── Mongoose invalid ObjectId ─────────────────────────────────────────────
  if (err.name === 'CastError') {
    error = new ApiError(400, `Invalid value for field: ${err.path}`);
  }

  // ── JWT errors ────────────────────────────────────────────────────────────
  if (err.name === 'JsonWebTokenError') {
    error = new ApiError(401, 'Invalid authentication token');
  }
  if (err.name === 'TokenExpiredError') {
    error = new ApiError(401, 'Authentication token has expired');
  }

  const statusCode = error.statusCode || 500;
  const message    = error.message    || 'Internal Server Error';

  const response = {
    success: false,
    message,
    errors: error.errors || [],
  };

  // Stack trace only in development — never expose internals in production
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = errorMiddleware;
