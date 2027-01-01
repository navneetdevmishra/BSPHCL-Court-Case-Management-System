import jwt from 'jsonwebtoken';
import User from '../models/User.js';

function getJwtSecret() {
  return process.env.JWT_SECRET || 'bsphcl_ccms_dev_fallback_secret';
}

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
      lawyerId: user.lawyerId ? user.lawyerId.toString() : null,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '12h' }
  );
}

/**
 * Require a valid Bearer JWT and ensure the referenced user account is active.
 */
export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication required. Please sign in.' });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ message: 'Authentication token missing.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch {
      return res.status(401).json({ message: 'Session expired or invalid token. Please sign in again.' });
    }

    const user = await User.findById(decoded.sub).lean();
    if (!user) {
      return res.status(401).json({ message: 'Account no longer exists.' });
    }
    if (!user.isActive) {
      return res.status(403).json({
        message: 'Your account has been deactivated by the Super Admin. Contact Vidyut Bhawan IT/Legal Admin.',
      });
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Enforce strict role membership on a route.
 */
export function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied for role "${req.user.role}". Required role: ${allowedRoles.join(' or ')}.`,
      });
    }
    next();
  };
}
