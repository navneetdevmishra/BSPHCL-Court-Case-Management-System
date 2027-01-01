import express from 'express';
import User from '../models/User.js';
import Lawyer from '../models/Lawyer.js';
import { verifyPassword } from '../utils/password.js';
import { requireAuth, signAuthToken } from '../middleware/auth.js';
import { recordAuditLog } from '../utils/auditLogger.js';

const router = express.Router();

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select('+passwordHash');
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: 'Account is deactivated. Please contact the Super Admin.',
      });
    }

    user.lastLoginAt = new Date();
    await user.save();

    let lawyerProfile = null;
    if (user.lawyerId) {
      lawyerProfile = await Lawyer.findById(user.lawyerId).lean();
    }

    const token = signAuthToken(user);

    await recordAuditLog({
      actor: user,
      action: 'USER_LOGIN',
      entityType: 'Auth',
      entityId: user._id,
      details: `${user.role} signed in (${user.email})`,
      req,
    });

    res.json({
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        department: user.department,
        isActive: user.isActive,
        lawyerId: user.lawyerId,
        lawyerProfile,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    let lawyerProfile = null;
    if (req.user.lawyerId) {
      lawyerProfile = await Lawyer.findById(req.user.lawyerId).lean();
    }
    res.json({
      user: {
        _id: req.user._id,
        fullName: req.user.fullName,
        email: req.user.email,
        role: req.user.role,
        department: req.user.department,
        isActive: req.user.isActive,
        lawyerId: req.user.lawyerId,
        lawyerProfile,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
