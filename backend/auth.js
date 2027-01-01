const jwt = require('jsonwebtoken');
const pool = require('./db');

const cookieName = 'akoum_session';
const cookieOptions = {
  httpOnly: true,
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/api',
};

async function requireAuth(req, res, next) {
  try {
    const token = req.cookies[cookieName];
    if (!token) {
      return res.status(401).json({ error: 'Please sign in.' });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'akoum-admin',
    });
    const [users] = await pool.execute(
      'SELECT id, username, full_name, role FROM users WHERE id = ? LIMIT 1',
      [Number(payload.sub)],
    );
    const user = users[0];
      if (!user) {
      return res.status(401).json({ error: 'Please sign in.' });
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Your session expired. Please sign in again.' });
    }
    return next(error);
  }
}

const requireRole = (role) => (req, res, next) => {
  if (req.user.role !== role) return res.status(403).json({ error: 'You do not have access to this.' });
  return next();
};
const requireAdmin = [requireAuth, requireRole('admin')];

module.exports = { cookieName, cookieOptions, requireAuth, requireAdmin, requireRole };
