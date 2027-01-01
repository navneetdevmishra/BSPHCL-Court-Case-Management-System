import express from 'express';
import mongoose from 'mongoose';
import Lawyer from '../models/Lawyer.js';
import Case from '../models/Case.js';
import User from '../models/User.js';
import { syncAllLawyerActiveCases } from '../utils/syncLawyerCount.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { recordAuditLog } from '../utils/auditLogger.js';

const router = express.Router();

function escapeRegex(input) {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// GET /api/lawyers - accessible to all authenticated users
router.get('/', requireAuth, async (req, res, next) => {
  try {
    await syncAllLawyerActiveCases();

    const { search, courtSpecialization, includeInactive } = req.query;
    const filter = {};

    if (!(includeInactive === 'true' && req.user.role === 'Super Admin')) {
      filter.isActive = true;
    }

    if (courtSpecialization && courtSpecialization !== 'All') {
      filter.courtSpecialization = new RegExp(escapeRegex(courtSpecialization), 'i');
    }
    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { fullName: rx },
        { barRegNo: rx },
        { specialty: rx },
        { courtSpecialization: rx },
        { email: rx },
      ];
    }

    const lawyers = await Lawyer.find(filter).sort({ activeCasesCount: -1, fullName: 1 }).lean();
    res.json({ lawyers });
  } catch (err) {
    next(err);
  }
});

// POST /api/lawyers (Super Admin or Admin)
router.post('/', requireAuth, requireRoles('Super Admin', 'Admin'), async (req, res, next) => {
  try {
    const { fullName, phone, email, barRegNo, specialty, courtSpecialization } = req.body;
    const lawyer = await Lawyer.create({
      fullName,
      phone,
      email,
      barRegNo,
      specialty,
      courtSpecialization,
      activeCasesCount: 0,
      isActive: true,
    });

    await recordAuditLog({
      actor: req.user,
      action: 'LAWYER_CREATED',
      entityType: 'Lawyer',
      entityId: lawyer._id,
      details: `Added panel advocate ${lawyer.fullName} (${lawyer.barRegNo})`,
      req,
    });

    res.status(201).json({ lawyer });
  } catch (err) {
    next(err);
  }
});

// PUT /api/lawyers/:id (Super Admin or Admin)
router.put('/:id', requireAuth, requireRoles('Super Admin', 'Admin'), async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid lawyer ID' });
    }

    const { fullName, phone, email, barRegNo, specialty, courtSpecialization, isActive } = req.body;
    const updateData = {
      ...(fullName !== undefined && { fullName }),
      ...(phone !== undefined && { phone }),
      ...(email !== undefined && { email }),
      ...(barRegNo !== undefined && { barRegNo }),
      ...(specialty !== undefined && { specialty }),
      ...(courtSpecialization !== undefined && { courtSpecialization }),
    };

    if (isActive !== undefined && req.user.role === 'Super Admin') {
      updateData.isActive = Boolean(isActive);
    }

    const updated = await Lawyer.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    }).lean();

    if (!updated) {
      return res.status(404).json({ message: 'Lawyer not found' });
    }

    if (fullName !== undefined) {
      await Case.updateMany({ lawyerId: updated._id }, { $set: { lawyerName: updated.fullName } });
    }

    await recordAuditLog({
      actor: req.user,
      action: 'LAWYER_UPDATED',
      entityType: 'Lawyer',
      entityId: updated._id,
      details: `Updated advocate profile ${updated.fullName} (${updated.barRegNo})`,
      req,
    });

    res.json({ lawyer: updated });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/lawyers/:id/status (Super Admin activate/deactivate)
router.patch('/:id/status', requireAuth, requireRoles('Super Admin'), async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid lawyer ID' });
    }
    const { isActive } = req.body;
    const lawyer = await Lawyer.findByIdAndUpdate(
      req.params.id,
      { isActive: Boolean(isActive) },
      { new: true }
    ).lean();

    if (!lawyer) {
      return res.status(404).json({ message: 'Lawyer not found' });
    }

    // Sync any linked Lawyer user account status as well
    await User.updateMany({ lawyerId: lawyer._id, role: 'Lawyer' }, { isActive: Boolean(isActive) });

    await recordAuditLog({
      actor: req.user,
      action: 'LAWYER_STATUS_TOGGLED',
      entityType: 'Lawyer',
      entityId: lawyer._id,
      details: `${lawyer.isActive ? 'Activated' : 'Deactivated'} advocate ${lawyer.fullName}`,
      req,
    });

    res.json({ lawyer });
  } catch (err) {
    next(err);
  }
});

export default router;
