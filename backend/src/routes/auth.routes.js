const router = require('express').Router();
const authController = require('../controllers/auth.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { validate }    = require('../middleware/validate.middleware');
const { registerValidators, loginValidators } = require('../validators/auth.validators');
const rateLimit = require('express-rate-limit');

// Stricter rate limit for auth endpoints to prevent brute-force
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: { success: false, message: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/register', authLimiter, registerValidators, validate, authController.register);
router.post('/login',    authLimiter, loginValidators,    validate, authController.login);
router.post('/logout',   authController.logout);
router.get('/me',        verifyToken, authController.getMe);

module.exports = router;
