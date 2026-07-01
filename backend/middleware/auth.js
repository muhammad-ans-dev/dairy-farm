const jwt = require('jsonwebtoken');
const User = require('../models/User');

const getTokenFromRequest = (req) => {
  const sessionScope = req.headers['x-session-scope'];

  if (sessionScope === 'admin') {
    return { token: req.cookies?.admin_token, scope: 'admin' };
  }

  if (sessionScope === 'customer') {
    return { token: req.cookies?.customer_token, scope: 'customer' };
  }

  if (req.cookies?.customer_token) {
    return { token: req.cookies.customer_token, scope: 'customer' };
  }

  if (req.cookies?.admin_token) {
    return { token: req.cookies.admin_token, scope: 'admin' };
  }

  if (req.headers.authorization?.startsWith('Bearer')) {
    return { token: req.headers.authorization.split(' ')[1], scope: null };
  }

  return { token: null, scope: null };
};

const protect = async (req, res, next) => {
  try {
    const { token, scope: tokenScope } = getTokenFromRequest(req);

    if (!token) {
      return res.status(401).json({ message: 'Not authorized: no token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = await User.findById(decoded.id)
      .select('-password')
      .populate('branch', 'name location isActive');

    if (!req.user) {
      return res.status(401).json({ message: 'Not authorized: user not found' });
    }

    if (req.user.status === 'inactive') {
      return res.status(403).json({ message: 'Account is inactive.' });
    }

    const scope = decoded.scope || tokenScope || 'customer';
    const versionField = scope === 'admin' ? 'adminSessionVersion' : 'customerSessionVersion';
    if (decoded.sv !== (req.user[versionField] || 0)) {
      return res.status(401).json({ message: 'Not authorized: session expired' });
    }

    next();
  } catch (error) {
    return res.status(401).json({ message: 'Not authorized: invalid token' });
  }
};

module.exports = protect;
