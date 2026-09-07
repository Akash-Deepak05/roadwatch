/**
 * src/controllers/auth.controller.js
 *
 * THIN CONTROLLER PATTERN:
 *   1. Parse request
 *   2. Call service
 *   3. Set cookie (HTTP concern)
 *   4. Send response
 *
 * No business logic here — it all lives in auth.service.js.
 */
const authService = require('../services/auth.service');
const { sendSuccess } = require('../utils/ApiResponse');

const register = async (req, res, next) => {
  try {
    const { user, token, cookieOptions } = await authService.register(req.body);
    res.cookie('token', token, cookieOptions);
    sendSuccess(res, 201, { user }, 'Registration successful');
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { user, token, cookieOptions } = await authService.login(req.body);
    res.cookie('token', token, cookieOptions);
    sendSuccess(res, 200, { user }, 'Login successful');
  } catch (err) {
    next(err);
  }
};

const logout = (req, res) => {
  // Clear the cookie by setting maxAge to 0
  res.cookie('token', '', { httpOnly: true, maxAge: 0 });
  sendSuccess(res, 200, null, 'Logged out successfully');
};

const getMe = async (req, res, next) => {
  try {
    const user = await authService.getMe(req.user._id);
    sendSuccess(res, 200, { user });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, logout, getMe };
