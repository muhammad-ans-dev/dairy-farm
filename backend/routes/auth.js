const express = require('express');
const rateLimit = require('express-rate-limit');
const { body } = require('express-validator');
const router = express.Router();
const {
  register,
  login,
  adminLogin,
  forgotPassword,
  verifyOtp,
  resetPassword,
  getEmailStatus,
  updateMyProfile,
  googleLogin,
  changePassword,
  logout,
  adminLogout,
  getMe,
  getAdminMe,
  issueCsrfToken
} = require('../controllers/authController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');
const validateRequest = require('../middleware/validateRequest');

const passwordRule = (field = 'password') =>
  body(field)
    .isString()
    .withMessage('Password is required.')
    .isLength({ min: 10 })
    .withMessage('Password must be at least 10 characters.');

const emailRule = body('email')
  .isEmail()
  .withMessage('Please enter a valid email address.')
  .normalizeEmail();

const registerRules = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters.'),
  emailRule,
  passwordRule('password'),
  validateRequest,
];

const loginRules = [
  emailRule,
  body('password').isString().notEmpty().withMessage('Password is required.'),
  validateRequest,
];

const adminLoginRules = [
  emailRule,
  body('password').isString().notEmpty().withMessage('Password is required.'),
  body('role').isIn(['owner', 'manager']).withMessage('Please select a valid admin role.'),
  validateRequest,
];

const forgotPasswordRules = [emailRule, validateRequest];

const otpRules = [
  emailRule,
  body('otp').trim().matches(/^\d{6}$/).withMessage('Please enter the 6-digit OTP.'),
  validateRequest,
];

const resetPasswordRules = [
  emailRule,
  body('otp').trim().matches(/^\d{6}$/).withMessage('Please enter the 6-digit OTP.'),
  passwordRule('password'),
  validateRequest,
];

const googleLoginRules = [
  body('credential').isString().notEmpty().withMessage('Google credential is required.'),
  validateRequest,
];

const updateProfileRules = [
  body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters.'),
  body('email').optional().isEmail().withMessage('Please enter a valid email address.').normalizeEmail(),
  validateRequest,
];

const changePasswordRules = [
  body('currentPassword').isString().notEmpty().withMessage('Current password is required.'),
  passwordRule('newPassword').withMessage('New password must be at least 10 characters.'),
  body('confirmPassword').custom((value, { req }) => value === req.body.newPassword).withMessage('Passwords do not match.'),
  validateRequest,
];

/**
 * Rate limiter for admin login — max 5 attempts per 15 minutes per IP
 */
const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: { message: 'Too many login attempts. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    console.warn(`[ADMIN-LOGIN RATE LIMITED] IP: ${req.ip} | ${new Date().toISOString()}`);
    res.status(429).json({ message: 'Too many login attempts. Please try again after 15 minutes.' });
  },
});

/**
 * Rate limiter for customer login — max 10 attempts per 15 minutes per IP
 */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: 'Too many login attempts. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Rate limiter for registration — max 5 accounts per hour per IP
 */
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  message: { message: 'Too many accounts created. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Rate limiter for password reset flow — max 5 per 15 minutes per IP
 * Complements the per-user OTP blocking logic in the controller
 */
const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { message: 'Too many requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Rate limiter for OTP verification — max 10 per 15 minutes per IP
 * Complements the per-user wrong-attempt blocking in the controller
 */
const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: 'Too many attempts. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Rate limiter for Google OAuth — max 10 per 15 minutes per IP
 */
const googleLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: 'Too many requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Auth Routes — Public (no auth middleware)
 */

// POST /api/auth/register — Register a new user
router.get('/csrf-token', issueCsrfToken);

router.post('/register', registerLimiter, registerRules, register);

// POST /api/auth/signup — Alias for register (used by frontend)
router.post('/signup', registerLimiter, registerRules, register);

// POST /api/auth/login — Login user (customer)
router.post('/login', loginLimiter, loginRules, login);

// POST /api/auth/admin-login — Secure admin login (owner/manager only, rate-limited)
router.post('/admin-login', adminLoginLimiter, adminLoginRules, adminLogin);

// POST /api/auth/forgot-password — Generate reset token
router.post('/forgot-password', passwordResetLimiter, forgotPasswordRules, forgotPassword);

// POST /api/auth/verify-otp — Verify 6-digit OTP
router.post('/verify-otp', otpVerifyLimiter, otpRules, verifyOtp);

// POST /api/auth/reset-password — Set new password with OTP
router.post('/reset-password', passwordResetLimiter, resetPasswordRules, resetPassword);

// GET /api/auth/admin/email-status — Owner-only SMTP verification helper
router.get('/admin/email-status', protect, authorize('owner'), getEmailStatus);

// POST /api/auth/google — Google OAuth login
router.post('/google', googleLoginLimiter, googleLoginRules, googleLogin);

// PUT /api/auth/update-profile — Update own name/email (authenticated)
router.put('/update-profile', protect, updateProfileRules, updateMyProfile);

// PUT /api/auth/change-password — Change own password (authenticated)
router.put('/change-password', protect, changePasswordRules, changePassword);

// GET /api/auth/me — Restore customer session
router.get('/me', protect, getMe);

// GET /api/auth/admin-me — Restore admin session
router.get('/admin-me', protect, getAdminMe);

// POST /api/auth/logout — End customer session
router.post('/logout', logout);

// POST /api/auth/admin-logout — End admin session
router.post('/admin-logout', adminLogout);

module.exports = router;
