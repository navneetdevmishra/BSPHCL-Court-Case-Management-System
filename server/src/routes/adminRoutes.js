import express from 'express';
import mongoose from 'mongoose';
import User, { USER_ROLES } from '../models/User.js';
import Lawyer from '../models/Lawyer.js';
import AuditLog from '../models/AuditLog.js';
import { hashPassword } from '../utils/password.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { recordAuditLog } from '../utils/auditLogger.js';

const router = express.Router();

router.use(requireAuth, requireRoles('Super Admin'));

// GET /api/admin/users
router.get('/users', async (req, res, next) => {
  try {
    const { role, status, search } = req.query;
    const filter = {};
    if (role && role !== 'All') filter.role = role;
    if (status === 'Active') filter.isActive = true;
    if (status === 'Inactive') filter.isActive = false;

    if (search && String(search).trim()) {
      const rx = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ fullName: rx }, { email: rx }, { department: rx }];
    }

    const users = await User.find(filter)
      .populate('lawyerId', 'fullName barRegNo courtSpecialization activeCasesCount isActive')
      .sort({ role: 1, fullName: 1 })
      .lean();

    res.json({ users });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/users
router.post('/users', async (req, res, next) => {
  try {
    const {
      fullName,
      email,
      password = 'password123',
      role,
      department,
      lawyerId,
      barRegNo,
      phone,
      specialty,
      courtSpecialization,
    } = req.body;

    if (!USER_ROLES.includes(role)) {
      return res.status(400).json({ message: 'Invalid role specified' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    let resolvedLawyerId = null;
    if (role === 'Lawyer') {
      if (lawyerId && mongoose.Types.ObjectId.isValid(lawyerId)) {
        resolvedLawyerId = lawyerId;
      } else {
        if (!barRegNo || !phone || !specialty || !courtSpecialization) {
          return res.status(400).json({
            message:
              'For Lawyer accounts, either select an existing Advocate profile or provide Bar Reg No, Phone, Specialty, and Court.',
          });
        }
        const createdLawyer = await Lawyer.create({
          fullName,
          email,
          phone,
          barRegNo,
          specialty,
          courtSpecialization,
          activeCasesCount: 0,
          isActive: true,
        });
        resolvedLawyerId = createdLawyer._id;
      }
    }

    const user = await User.create({
      fullName,
      email,
      passwordHash: hashPassword(password),
      role,
      department,
      isActive: true,
      lawyerId: resolvedLawyerId,
    });

    await recordAuditLog({
      actor: req.user,
      action: 'USER_CREATED',
      entityType: 'User',
      entityId: user._id,
      details: `Created ${user.role} account for ${user.fullName} (${user.email})`,
      req,
    });

    const populated = await User.findById(user._id)
      .populate('lawyerId', 'fullName barRegNo courtSpecialization activeCasesCount isActive')
      .lean();

    res.status(201).json({ user: populated });
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/users/:id
router.put('/users/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    const existing = await User.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { fullName, email, role, department, lawyerId, password, isActive } = req.body;

    if (fullName !== undefined) existing.fullName = fullName;
    if (email !== undefined) existing.email = email;
    if (role !== undefined) {
      if (!USER_ROLES.includes(role)) {
        return res.status(400).json({ message: 'Invalid role' });
      }
      existing.role = role;
      if (role !== 'Lawyer') {
        existing.lawyerId = null;
      }
    }
    if (department !== undefined) existing.department = department;
    if (lawyerId !== undefined && existing.role === 'Lawyer') {
      existing.lawyerId = lawyerId || null;
    }
    if (password && String(password).trim().length >= 6) {
      existing.passwordHash = hashPassword(password.trim());
    }
    if (isActive !== undefined) {
      if (existing._id.toString() === req.user._id.toString() && !isActive) {
        return res.status(400).json({ message: 'You cannot deactivate your own Super Admin session.' });
      }
      existing.isActive = Boolean(isActive);
    }

    await existing.save();

    await recordAuditLog({
      actor: req.user,
      action: 'USER_UPDATED',
      entityType: 'User',
      entityId: existing._id,
      details: `Updated user ${existing.fullName} (${existing.role}, Active: ${existing.isActive})`,
      req,
    });

    const populated = await User.findById(existing._id)
      .populate('lawyerId', 'fullName barRegNo courtSpecialization activeCasesCount isActive')
      .lean();

    res.json({ user: populated });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:id/status
router.patch('/users/:id/status', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    if (req.params.id === req.user._id.toString() && req.body.isActive === false) {
      return res.status(400).json({ message: 'You cannot deactivate your own Super Admin account.' });
    }

    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: Boolean(req.body.isActive) },
      { new: true }
    )
      .populate('lawyerId', 'fullName barRegNo courtSpecialization activeCasesCount isActive')
      .lean();

    if (!updated) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (updated.lawyerId?._id) {
      await Lawyer.findByIdAndUpdate(updated.lawyerId._id, { isActive: updated.isActive });
    }

    await recordAuditLog({
      actor: req.user,
      action: 'USER_STATUS_TOGGLED',
      entityType: 'User',
      entityId: updated._id,
      details: `${updated.isActive ? 'Activated' : 'Deactivated'} user ${updated.email} (${updated.role})`,
      req,
    });

    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/audit-logs
router.get('/audit-logs', async (req, res, next) => {
  try {
    const { action, search, limit = 100 } = req.query;
    const filter = {};
    if (action && action !== 'All') filter.action = action;
    if (search && String(search).trim()) {
      const rx = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ actorName: rx }, { details: rx }, { action: rx }, { entityType: rx }];
    }

    const safeLimit = Math.min(Number(limit) || 100, 250);
    const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(safeLimit).lean();
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

export default router;
