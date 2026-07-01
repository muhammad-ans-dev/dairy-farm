const crypto = require('crypto');

const CSRF_COOKIE_NAME = 'dairy_csrf_token';
const CSRF_HEADER_NAME = 'x-csrf-token';

const CUSTOMER_COOKIE_NAME = 'customer_token';
const ADMIN_COOKIE_NAME = 'admin_token';

const DEFAULT_CUSTOMER_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const DEFAULT_ADMIN_MAX_AGE_MS = 12 * 60 * 60 * 1000;
const DEFAULT_CSRF_MAX_AGE_MS = 24 * 60 * 60 * 1000;

const toPositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const getSameSite = () => {
  const value = String(process.env.COOKIE_SAMESITE || 'lax').trim().toLowerCase();
  if (['strict', 'lax', 'none'].includes(value)) {
    return value;
  }
  return 'lax';
};

const getCookieBaseOptions = ({ httpOnly = true } = {}) => ({
  httpOnly,
  secure: process.env.NODE_ENV === 'production',
  sameSite: getSameSite(),
  path: '/',
});

const getAuthCookieOptions = (scope = 'customer', clear = false) => {
  const options = getCookieBaseOptions({ httpOnly: true });

  if (!clear) {
    options.maxAge =
      scope === 'admin'
        ? toPositiveInt(process.env.ADMIN_JWT_COOKIE_MAX_AGE_MS, DEFAULT_ADMIN_MAX_AGE_MS)
        : toPositiveInt(process.env.JWT_COOKIE_MAX_AGE_MS, DEFAULT_CUSTOMER_MAX_AGE_MS);
  }

  return options;
};

const getCsrfCookieOptions = (clear = false) => {
  const options = getCookieBaseOptions({ httpOnly: false });

  if (!clear) {
    options.maxAge = toPositiveInt(process.env.CSRF_COOKIE_MAX_AGE_MS, DEFAULT_CSRF_MAX_AGE_MS);
  }

  return options;
};

const createCsrfToken = () => crypto.randomBytes(32).toString('hex');

const setCsrfCookie = (res) => {
  const token = createCsrfToken();
  res.cookie(CSRF_COOKIE_NAME, token, getCsrfCookieOptions());
  return token;
};

const clearCsrfCookie = (res) => {
  res.clearCookie(CSRF_COOKIE_NAME, getCsrfCookieOptions(true));
};

const constantTimeEquals = (left, right) => {
  if (typeof left !== 'string' || typeof right !== 'string') {
    return false;
  }

  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer);
};

module.exports = {
  ADMIN_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
  CUSTOMER_COOKIE_NAME,
  clearCsrfCookie,
  constantTimeEquals,
  getAuthCookieOptions,
  setCsrfCookie,
};
