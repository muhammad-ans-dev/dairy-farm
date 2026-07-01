const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { getEmailServiceStatus, sendPasswordResetEmail } = require('../utils/emailService');
const {
  clearCsrfCookie,
  getAuthCookieOptions,
  setCsrfCookie,
} = require('../utils/sessionSecurity');

/**
 * Generate JWT token
 */
const getSessionVersionField = (scope) => (
  scope === 'admin' ? 'adminSessionVersion' : 'customerSessionVersion'
);

const generateToken = (user, scope, expiresIn = process.env.JWT_EXPIRE || '30d') => {
  const versionField = getSessionVersionField(scope);
  return jwt.sign({
    id: user._id || user.id,
    scope,
    sv: user[versionField] || 0,
  }, process.env.JWT_SECRET, {
    expiresIn,
  });
};

const sanitizeUser = (user) => {
  if (!user) return null;
  const userObj = user.toObject ? user.toObject() : { ...user };
  delete userObj.password;
  delete userObj.resetOtp;
  delete userObj.resetOtpExpiry;
  delete userObj.resetOtpAttempts;
  delete userObj.otpRequestCount;
  delete userObj.otpBlockedUntil;
  if (userObj._id && !userObj.id) {
    userObj.id = userObj._id.toString();
  }
  return userObj;
};

const setCustomerSession = (res, user) => {
  const token = generateToken(user, 'customer', process.env.CUSTOMER_JWT_EXPIRE || process.env.JWT_EXPIRE || '30d');
  res.cookie('customer_token', token, getAuthCookieOptions('customer'));
  setCsrfCookie(res);
};

const setAdminSession = (res, user) => {
  const token = generateToken(user, 'admin', process.env.ADMIN_JWT_EXPIRE || '12h');
  res.cookie('admin_token', token, getAuthCookieOptions('admin'));
  setCsrfCookie(res);
};

const revokeSessionFromCookie = async (req, scope) => {
  const cookieName = scope === 'admin' ? 'admin_token' : 'customer_token';
  const token = req.cookies?.[cookieName];
  if (!token) return;

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    await User.findByIdAndUpdate(decoded.id, {
      $inc: { [getSessionVersionField(scope)]: 1 },
    });
  } catch {
    // The cookie is already invalid or expired. Clearing it is enough.
  }
};

const clearCsrfIfNoOtherSession = (req, res, clearedScope) => {
  const hasOtherSession =
    clearedScope === 'customer'
      ? Boolean(req.cookies?.admin_token)
      : Boolean(req.cookies?.customer_token);

  if (!hasOtherSession) {
    clearCsrfCookie(res);
  }
};

const issueCsrfToken = async (req, res, next) => {
  try {
    const csrfToken = setCsrfCookie(res);
    res.json({ csrfToken });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Register a new CUSTOMER (public signup - customer only)
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please provide name, email, and password' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    // SECURITY: Public signup is ALWAYS customer — ignore any role sent
    const user = await User.create({ name, email, password, role: 'customer' });

    setCustomerSession(res, user);

    res.status(201).json({
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login user (auto-detects role from DB, no role needed from client)
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    // Find user and include password for comparison
    const user = await User.findOne({ email })
      .select('+password')
      .populate('branch', 'name location isActive');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.status === 'inactive') {
      return res.status(403).json({ message: 'Your account has been deactivated. Please contact support.' });
    }

    // SECURITY: Strictly reject owner/manager trying to login here
    if (['owner', 'manager'].includes(user.role)) {
      return res.status(403).json({ message: 'Access denied. Staff must use the admin login portal.' });
    }

    setCustomerSession(res, user);

    res.json({
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

const hashResetToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

/**
 * @desc    Forgot password — generate OTP and send email
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
const forgotPassword = async (req, res, next) => {
  try {
    const raw = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!raw || !/^\S+@\S+\.\S+$/.test(raw)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    const genericMessage =
      'If an account exists for that address, you will receive password reset instructions shortly.';

    const user = await User.findOne({ email: raw });
    if (!user) {
      return res.status(200).json({ message: genericMessage });
    }

    // Rate Limiting Check
    if (user.otpBlockedUntil && user.otpBlockedUntil > Date.now()) {
      const waitMinutes = Math.ceil((user.otpBlockedUntil - Date.now()) / 60000);
      return res.status(429).json({ message: `Too many requests. Please try again in ${waitMinutes} minutes.` });
    }

    if (user.otpRequestCount >= 3) {
      user.otpBlockedUntil = Date.now() + 15 * 60000; // Block for 15 minutes
      user.otpRequestCount = 0;
      await user.save({ validateBeforeSave: false });
      return res.status(429).json({ message: 'Too many requests. Please try again in 15 minutes.' });
    }

    // Generate 6-digit OTP
    const plainOtp = crypto.randomInt(100000, 999999).toString();
    
    user.resetOtp = hashResetToken(plainOtp);
    user.resetOtpExpiry = Date.now() + 5 * 60000; // 5 minutes
    user.resetOtpAttempts = 0;
    user.otpRequestCount += 1;
    await user.save({ validateBeforeSave: false });

    // Send OTP via email — failures are logged server-side only, never exposed to the client
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.warn('[SECURITY] SMTP not configured — OTP generated but email cannot be sent. Configure SMTP_USER and SMTP_PASS.');
    } else {
      await sendPasswordResetEmail(raw, plainOtp).catch((err) => {
        console.error('[SECURITY] OTP email delivery failed:', err.message || err);
      });
    }

    res.status(200).json({ message: genericMessage });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Verify OTP
 * @route   POST /api/auth/verify-otp
 * @access  Public
 */
const verifyOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    
    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP are required.' });
    }

    const rawEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: rawEmail });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired OTP.' });
    }

    // Check block status
    if (user.otpBlockedUntil && user.otpBlockedUntil > Date.now()) {
      const waitMinutes = Math.ceil((user.otpBlockedUntil - Date.now()) / 60000);
      return res.status(429).json({ message: `Account temporarily blocked. Try again in ${waitMinutes} minutes.` });
    }

    // Check expiry
    if (!user.resetOtpExpiry || user.resetOtpExpiry < Date.now()) {
      return res.status(400).json({ message: 'OTP has expired. Please request a new one.' });
    }

    // Verify OTP
    const hashedOtp = hashResetToken(String(otp).trim());
    if (user.resetOtp !== hashedOtp) {
      user.resetOtpAttempts += 1;
      
      if (user.resetOtpAttempts >= 5) {
        user.otpBlockedUntil = Date.now() + 15 * 60000; // Block for 15 mins
        user.resetOtpAttempts = 0;
        user.resetOtp = undefined;
        user.resetOtpExpiry = undefined;
        await user.save({ validateBeforeSave: false });
        return res.status(429).json({ message: 'Too many incorrect attempts. Account blocked for 15 minutes.' });
      }
      
      await user.save({ validateBeforeSave: false });
      return res.status(400).json({ message: 'Invalid OTP.' });
    }

    // Valid OTP, return success but don't clear it yet so it can be used for final reset step
    res.json({ message: 'OTP verified successfully.' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reset password with OTP
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
const resetPassword = async (req, res, next) => {
  try {
    const { email, otp, password } = req.body;
    
    if (!email || !otp || !password) {
      return res.status(400).json({ message: 'Email, OTP, and new password are required.' });
    }
    
    if (String(password).length < 10) {
      return res.status(400).json({ message: 'Password must be at least 10 characters.' });
    }

    const rawEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: rawEmail });

    if (!user) {
      return res.status(400).json({ message: 'Invalid request.' });
    }

    // Check block status
    if (user.otpBlockedUntil && user.otpBlockedUntil > Date.now()) {
      return res.status(429).json({ message: 'Account temporarily blocked.' });
    }

    // Check expiry
    if (!user.resetOtpExpiry || user.resetOtpExpiry < Date.now()) {
      return res.status(400).json({ message: 'OTP has expired. Please request a new one.' });
    }

    const hashedOtp = hashResetToken(String(otp).trim());
    if (user.resetOtp !== hashedOtp) {
      return res.status(400).json({ message: 'Invalid or expired OTP.' });
    }

    // Update password and clear OTP fields
    user.password = password;
    user.resetOtp = undefined;
    user.resetOtpExpiry = undefined;
    user.resetOtpAttempts = undefined;
    user.otpRequestCount = undefined;
    user.otpBlockedUntil = undefined;
    user.customerSessionVersion = (user.customerSessionVersion || 0) + 1;
    user.adminSessionVersion = (user.adminSessionVersion || 0) + 1;
    
    await user.save();

    res.json({ message: 'Your password has been updated. You can sign in now.' });
  } catch (error) {
    next(error);
  }
};

const getEmailStatus = async (req, res, next) => {
  try {
    res.json(await getEmailServiceStatus());
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update own profile (name & email) — for logged-in user
 * @route   PUT /api/auth/update-profile
 * @access  Private (any authenticated user)
 */
const updateMyProfile = async (req, res, next) => {
  try {
    const { name, email } = req.body;
    const user = await User.findById(req.user.id).populate('branch', 'name location isActive');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Check if email is taken by another user
    if (email && email !== user.email) {
      const exists = await User.findOne({ email: email.trim().toLowerCase() });
      if (exists) {
        return res.status(400).json({ message: 'This email is already in use by another account.' });
      }
      user.email = email.trim().toLowerCase();
    }

    if (name) user.name = name.trim();
    await user.save({ validateBeforeSave: true });

    res.json({
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin-only login (Owner & Manager) — separate secure endpoint
 * @route   POST /api/auth/admin-login
 * @access  Public (but rejects non-admin roles)
 */
const adminLogin = async (req, res, next) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    if (!role || !['owner', 'manager'].includes(role)) {
      console.warn(`[ADMIN-LOGIN BLOCKED] Invalid role attempt: "${role}" | Email: ${email} | IP: ${req.ip} | ${new Date().toISOString()}`);
      return res.status(400).json({ message: 'Please select a valid admin role.' });
    }

    // Find user and include password for comparison
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      console.warn(`[ADMIN-LOGIN FAILED] Unknown email: ${email} | IP: ${req.ip} | ${new Date().toISOString()}`);
      return res.status(401).json({ message: 'Invalid credentials or insufficient privileges.' });
    }

    // SECURITY: Strictly reject customers trying admin panel
    if (user.role === 'customer') {
      console.warn(`[ADMIN-LOGIN BLOCKED] Customer attempted admin login | Email: ${email} | IP: ${req.ip} | ${new Date().toISOString()}`);
      return res.status(403).json({ message: 'Access denied. This panel is for authorized staff only.' });
    }

    // Verify role matches
    if (user.role !== role) {
      console.warn(`[ADMIN-LOGIN ROLE MISMATCH] User role "${user.role}" ≠ requested "${role}" | Email: ${email} | IP: ${req.ip} | ${new Date().toISOString()}`);
      return res.status(403).json({ message: `Access denied. Your account role does not match the selected role.` });
    }

    // Check password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      console.warn(`[ADMIN-LOGIN FAILED] Bad password | Email: ${email} | IP: ${req.ip} | ${new Date().toISOString()}`);
      return res.status(401).json({ message: 'Invalid credentials or insufficient privileges.' });
    }

    // Check account status
    if (user.status === 'inactive') {
      return res.status(403).json({ message: 'Your account has been deactivated. Contact the farm owner.' });
    }

    console.info(`[ADMIN-LOGIN SUCCESS] ${user.role} "${user.name}" logged in | IP: ${req.ip} | ${new Date().toISOString()}`);

    setAdminSession(res, user);

    res.json({
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Google OAuth login — verify Google ID token, create or find user
 * @route   POST /api/auth/google
 * @access  Public
 */
const googleLogin = async (req, res, next) => {
  try {
    const { credential } = req.body;
    if (!credential) {
      return res.status(400).json({ message: 'Google credential is required.' });
    }

    const { OAuth2Client } = require('google-auth-library');
    const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

    let payload;
    try {
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } catch (err) {
      return res.status(401).json({ message: 'Invalid Google token.' });
    }

    const { email, name, sub: googleId } = payload;
    if (!email) {
      return res.status(400).json({ message: 'Google account does not have an email.' });
    }

    // Find existing user or create a new one
    let user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      // Create a new customer account — generate a random password (won't be used for Google login)
      const randomPass = crypto.randomBytes(16).toString('hex');
      user = await User.create({
        name: name || email.split('@')[0],
        email: email.toLowerCase(),
        password: randomPass,
        role: 'customer',
        googleId,
      });
    }

    if (user.status === 'inactive') {
      return res.status(403).json({ message: 'Your account has been deactivated. Please contact support.' });
    }

    if (['owner', 'manager'].includes(user.role)) {
      return res.status(403).json({ message: 'Staff accounts must use the admin login portal.' });
    }

    setCustomerSession(res, user);

    res.json({
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Change password for authenticated user (customer, owner, manager)
 * @route   PUT /api/auth/change-password
 * @access  Private
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'New password and confirmation do not match.' });
    }

    if (String(newPassword).length < 10) {
      return res.status(400).json({ message: 'New password must be at least 10 characters.' });
    }

    // Load user with password field
    const user = await User.findById(req.user.id).select('+password');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Verify current password
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    // Update password (model pre-save hook will hash it)
    user.password = newPassword;
    user.customerSessionVersion = (user.customerSessionVersion || 0) + 1;
    user.adminSessionVersion = (user.adminSessionVersion || 0) + 1;
    await user.save();

    res.json({ message: 'Password changed successfully. Please log in again with your new password.' });
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    await revokeSessionFromCookie(req, 'customer');
    res.clearCookie('customer_token', getAuthCookieOptions('customer', true));
    clearCsrfIfNoOtherSession(req, res, 'customer');
    res.json({ message: 'Logged out successfully.' });
  } catch (error) {
    next(error);
  }
};

const adminLogout = async (req, res, next) => {
  try {
    await revokeSessionFromCookie(req, 'admin');
    res.clearCookie('admin_token', getAuthCookieOptions('admin', true));
    clearCsrfIfNoOtherSession(req, res, 'admin');
    res.json({ message: 'Admin session ended.' });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate('branch', 'name location isActive');
    if (!user || user.role !== 'customer') {
      return res.status(401).json({ message: 'Access denied. Customers only.' });
    }
    res.json({ user: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
};

const getAdminMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user || !['owner', 'manager'].includes(user.role)) {
      return res.status(401).json({ message: 'Access denied. Admins only.' });
    }
    res.json({ user: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  issueCsrfToken,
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
  getAdminMe
};
