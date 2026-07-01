const {
  ADMIN_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
  CUSTOMER_COOKIE_NAME,
  constantTimeEquals,
} = require('../utils/sessionSecurity');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const EXEMPT_PATHS = new Set([
  '/api/auth/csrf-token',
  '/api/auth/register',
  '/api/auth/signup',
  '/api/auth/login',
  '/api/auth/admin-login',
  '/api/auth/forgot-password',
  '/api/auth/verify-otp',
  '/api/auth/reset-password',
  '/api/auth/google',
  '/api/auth/logout',
  '/api/auth/admin-logout',
]);

const csrfProtection = (req, res, next) => {
  if (SAFE_METHODS.has(req.method) || EXEMPT_PATHS.has(req.path)) {
    return next();
  }

  const hasAuthCookie = Boolean(req.cookies?.[CUSTOMER_COOKIE_NAME] || req.cookies?.[ADMIN_COOKIE_NAME]);
  if (!hasAuthCookie) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get(CSRF_HEADER_NAME);

  if (!constantTimeEquals(cookieToken, headerToken)) {
    return res.status(403).json({
      code: 'CSRF_TOKEN_INVALID',
      message: 'Security check failed. Please refresh the page and try again.',
    });
  }

  return next();
};

module.exports = csrfProtection;
