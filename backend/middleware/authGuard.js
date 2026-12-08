const jwt = require('jsonwebtoken');
const { isObjectIdOrHexString } = require('mongoose');
const User = require('../models/User');

module.exports = async function authGuard(req, res, next) {
  const match = /^Bearer (\S+)$/i.exec(req.get('Authorization') || '');
  if (!match) {
    return res.status(401).json({ success: false, message: 'Authentication required.' });
  }

  let claims;
  try {
    claims = jwt.verify(match[1], process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }
  if (!isObjectIdOrHexString(claims.id)) {
    return res.status(401).json({ success: false, message: 'Invalid session.' });
  }

  const user = await User.findById(claims.id).select('role isActive sessionVersion').lean();
  if (!user || user.isActive === false || user.role !== claims.role ||
      (user.sessionVersion ?? 0) !== (claims.version ?? 0)) {
    return res.status(401).json({ success: false, message: 'Your session has ended. Sign in again.' });
  }

  req.user = { id: claims.id, role: user.role };
  next();
};
