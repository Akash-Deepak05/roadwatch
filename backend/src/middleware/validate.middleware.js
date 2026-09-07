/**
 * src/middleware/validate.middleware.js
 *
 * WHY: express-validator decorates req.body with validation metadata, but doesn't
 * automatically reject invalid requests. This middleware runs after any
 * validator chain and sends a 422 response if anything failed.
 *
 * Usage:
 *   router.post('/register', registerValidators, validate, authController.register);
 */
const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

const validate = (req, res, next) => {
  const result = validationResult(req);

  if (!result.isEmpty()) {
    const errors = result.array().map((e) => ({
      field: e.path,
      message: e.msg,
    }));
    return next(new ApiError(422, 'Validation failed', errors));
  }

  next();
};

module.exports = { validate };
