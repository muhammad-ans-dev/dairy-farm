const LOCAL_HOST_PATTERNS = [
  new RegExp(['local', 'host'].join(''), 'i'),
  new RegExp(['127', '\\.0', '\\.0', '\\.1'].join('')),
  new RegExp(['0', '\\.0', '\\.0', '\\.0'].join('')),
  /\[?::1\]?/,
];

const parseCsvList = (value = '') =>
  String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const hasLocalHost = (value = '') => LOCAL_HOST_PATTERNS.some((pattern) => pattern.test(value));

const isPlaceholder = (value = '') =>
  /yourdomain|example|replace-with|user:password|password/i.test(String(value));

const addRequiredError = (errors, key) => {
  if (!process.env[key]) {
    errors.push(`Missing required environment variable: ${key}`);
  }
};

const validateCorsOrigins = ({ errors, warnings, isProduction }) => {
  const origins = parseCsvList(process.env.CORS_ORIGINS);

  if (isProduction && origins.length === 0) {
    errors.push('CORS_ORIGINS is required in production and must include the storefront/admin origins.');
  }

  origins.forEach((origin) => {
    try {
      const parsed = new URL(origin);
      if (parsed.origin !== origin) {
        errors.push(`CORS origin must not include a path: ${origin}`);
      }
      if (isProduction && parsed.protocol !== 'https:') {
        errors.push(`Production CORS origin must use https: ${origin}`);
      }
      if (isProduction && hasLocalHost(origin)) {
        errors.push(`Production CORS origin cannot be local: ${origin}`);
      }
      if (isProduction && isPlaceholder(origin)) {
        warnings.push(`CORS origin still looks like a placeholder: ${origin}`);
      }
    } catch {
      errors.push(`Invalid CORS origin: ${origin}`);
    }
  });

  return origins;
};

const validateEnvironment = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  const errors = [];
  const warnings = [];

  addRequiredError(errors, 'MONGO_URI');
  addRequiredError(errors, 'JWT_SECRET');

  if (process.env.MONGO_URI && !/^mongodb(\+srv)?:\/\//.test(process.env.MONGO_URI)) {
    errors.push('MONGO_URI must start with mongodb:// or mongodb+srv://');
  }

  if (isProduction && process.env.MONGO_URI && isPlaceholder(process.env.MONGO_URI)) {
    errors.push('MONGO_URI still looks like an example value.');
  }

  if (process.env.JWT_SECRET) {
    if (process.env.JWT_SECRET.length < 32) {
      errors.push('JWT_SECRET must be at least 32 characters long.');
    }
    if (isProduction && isPlaceholder(process.env.JWT_SECRET)) {
      errors.push('JWT_SECRET still looks like a placeholder. Generate a fresh secret before deployment.');
    }
  }

  const allowedOrigins = validateCorsOrigins({ errors, warnings, isProduction });

  const sameSite = String(process.env.COOKIE_SAMESITE || 'lax').toLowerCase();
  if (!['strict', 'lax', 'none'].includes(sameSite)) {
    errors.push('COOKIE_SAMESITE must be one of: strict, lax, none.');
  }

  if (isProduction && process.env.TRUST_PROXY !== 'true') {
    warnings.push('TRUST_PROXY should be true behind cPanel, Passenger, Apache, Nginx, or Cloudflare.');
  }

  if (isProduction && (!process.env.SMTP_USER || !process.env.SMTP_PASS)) {
    warnings.push('SMTP_USER/SMTP_PASS are missing. OTP and customer emails will not send.');
  }

  if (isProduction && !process.env.GOOGLE_CLIENT_ID) {
    warnings.push('GOOGLE_CLIENT_ID is missing. Google login will not work.');
  }

  const missingCloudinary = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']
    .filter((key) => !process.env[key]);
  if (isProduction && missingCloudinary.length > 0) {
    warnings.push(`Cloudinary receipt uploads are not fully configured: ${missingCloudinary.join(', ')}`);
  }

  if (warnings.length > 0) {
    warnings.forEach((warning) => console.warn(`[env warning] ${warning}`));
  }

  if (errors.length > 0) {
    errors.forEach((error) => console.error(`[env error] ${error}`));
    process.exit(1);
  }

  return {
    allowedOrigins,
    isProduction,
  };
};

module.exports = {
  parseCsvList,
  validateEnvironment,
};
