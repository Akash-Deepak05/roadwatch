/**
 * src/services/auth.service.js
 *
 * WHY SERVICES?
 * Controllers should only:
 *   1. Extract data from req
 *   2. Call a service
 *   3. Send a response
 *
 * Business logic (password comparison, token creation, user lookup) lives here.
 * This makes it testable without an HTTP layer and reusable across controllers.
 */
const jwt  = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

/**
 * Create and sign a JWT for a given user.
 *
 * JWT payload includes:
 *   userId — to look up the user on each request
 *   role   — cached so we can quickly authorize without a DB hit (but we
 *             still re-fetch the full user in verifyToken for freshness)
 *
 * @param {object} user  Mongoose User document
 * @returns {string}     Signed JWT string
 */
const signToken = (user) =>
  jwt.sign(
    { userId: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

/**
 * Cookie options — HTTP-only prevents JavaScript access (XSS protection).
 * sameSite: 'lax' prevents CSRF in most scenarios while allowing normal navigation.
 */
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production', // HTTPS only in production
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
};

const register = async ({ name, email, password, role }) => {
  // Check for duplicate email — clear, user-friendly error
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  // passwordHash field is used directly — the pre-save hook will hash it
  const user = await User.create({ name, email, passwordHash: password, role });
  const token = signToken(user);

  return { user: user.toSafeObject(), token, cookieOptions };
};

const login = async ({ email, password }) => {
  // Select passwordHash explicitly — it's excluded by default (select: false in schema)
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user || !user.isActive) {
    // Generic message to prevent user enumeration attacks
    throw new ApiError(401, 'Invalid email or password');
  }

  const passwordMatch = await user.comparePassword(password);
  if (!passwordMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  // Update last login timestamp
  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken(user);
  return { user: user.toSafeObject(), token, cookieOptions };
};

const getMe = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');
  return user.toSafeObject();
};

module.exports = { register, login, getMe, signToken, cookieOptions };
