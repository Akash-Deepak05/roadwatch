/**
 * src/middleware/auth.middleware.js
 *
 * AUTHENTICATION vs AUTHORIZATION — Important distinction:
 *  - Authentication  → "Who are you?" — verifyToken checks the JWT
 *  - Authorization   → "What can you do?" — authorize() checks the role
 *
 * JWT (JSON Web Token) structure:
 *   header.payload.signature
 *   The payload contains { userId, role, iat, exp }.
 *   The signature is verified using JWT_SECRET — only our server can issue valid tokens.
 *
 * Storage: We store the JWT in an HTTP-only cookie.
 *   WHY HTTP-only cookie vs localStorage?
 *   - HTTP-only cookies cannot be read by JavaScript → immune to XSS attacks
 *   - localStorage is readable by any script → XSS can steal the token
 *
 * The middleware reads the cookie, verifies the token, then attaches the
 * decoded payload to req.user so downstream handlers know who is calling.
 */
const jwt = require('jsonwebtoken');
const ApiError = require('../utils/ApiError');
const User = require('../models/User');

/**
 * verifyToken — must be called before any protected route handler.
 * Reads the JWT from the `token` cookie, validates it, and populates req.user.
 */
const verifyToken = async (req, res, next) => {
  try {
    // Support both cookie-based auth (browser) and Bearer header (API clients/testing)
    const token =
      req.cookies?.token ||
      (req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.split(' ')[1]
        : null);

    if (!token) {
      throw new ApiError(401, 'Not authenticated — please log in');
    }

    // jwt.verify throws if the token is tampered with or expired
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Re-fetch the user so we always have fresh role / isActive data
    // (if an admin deactivates a user, their old token should stop working)
    const user = await User.findById(decoded.userId).select('-passwordHash');
    if (!user || !user.isActive) {
      throw new ApiError(401, 'Account not found or deactivated');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { verifyToken };
