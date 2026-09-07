/**
 * src/middleware/authorize.middleware.js
 *
 * ROLE-BASED AUTHORIZATION
 *
 * After verifyToken sets req.user, authorize() checks whether the authenticated
 * user's role is in the permitted set.
 *
 * Usage example:
 *   router.delete('/:id', verifyToken, authorize('Admin'), deleteRoad);
 *   router.get('/',       verifyToken, authorize('Admin', 'Engineer'), listUsers);
 *
 * WHY a factory function?
 *   authorize('Admin') returns a middleware — this lets us configure it per-route
 *   without repeating the role-check logic.
 */
const ApiError = require('../utils/ApiError');

/**
 * @param {...string} roles  Allowed roles for this route
 * @returns Express middleware
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Not authenticated'));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new ApiError(403, `Role '${req.user.role}' is not permitted to perform this action`)
      );
    }

    next();
  };
};

module.exports = { authorize };
