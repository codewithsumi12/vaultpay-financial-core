const jwt = require('jsonwebtoken');
const { User, formatUser } = require('../models/User');

// Every protected route checks the JWT again on the server. The frontend
// hiding a page is never treated as security.
async function verifyToken(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const token = header.slice(7).trim();
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    req.user = formatUser(user);
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res
      .status(403)
      .json({ message: 'Forbidden: admin access required' });
  }
  return next();
}

function requireClient(req, res, next) {
  if (!req.user || req.user.role !== 'client') {
    return res
      .status(403)
      .json({ message: 'Forbidden: client access required' });
  }
  return next();
}

module.exports = { verifyToken, requireAdmin, requireClient };
