import express from 'express';
import mongoose from 'mongoose';
import MasterItem from '../models/MasterItem.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { recordAuditLog } from '../utils/auditLogger.js';

const router = express.Router();

// GET /api/master - returns active courts & categories (all if Super Admin requests includeInactive=true)
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const includeInactive = req.query.includeInactive === 'true' && req.user.role === 'Super Admin';
    const filter = includeInactive ? {} : { isActive: true };
    const items = await MasterItem.find(filter).sort({ type: 1, name: 1 }).lean();

    res.json({
      items,
      courts: items.filter((i) => i.type === 'court'),
      categories: items.filter((i) => i.type === 'category'),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/master (Super Admin)
router.post('/', requireAuth, requireRoles('Super Admin'), async (req, res, next) => {
  try {
    const { type, name, code = '', description = '' } = req.body;
    const item = await MasterItem.create({
      type,
      name,
      code,
      description,
      isActive: true,
    });

    await recordAuditLog({
      actor: req.user,
      action: 'MASTER_DATA_UPDATED',
      entityType: 'MasterItem',
      entityId: item._id,
      details: `Added ${item.type} master entry "${item.name}"`,
      req,
    });

    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

// PUT /api/master/:id (Super Admin)
router.put('/:id', requireAuth, requireRoles('Super Admin'), async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid master item ID' });
    }
    const { name, code, description, isActive } = req.body;
    const item = await MasterItem.findByIdAndUpdate(
      req.params.id,
      {
        ...(name !== undefined && { name }),
        ...(code !== undefined && { code }),
        ...(description !== undefined && { description }),
        ...(isActive !== undefined && { isActive: Boolean(isActive) }),
      },
      { new: true, runValidators: true }
    ).lean();

    if (!item) {
      return res.status(404).json({ message: 'Master item not found' });
    }

    await recordAuditLog({
      actor: req.user,
      action: 'MASTER_DATA_UPDATED',
      entityType: 'MasterItem',
      entityId: item._id,
      details: `Updated ${item.type} master entry "${item.name}"`,
      req,
    });

    res.json({ item });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/master/:id/status (Super Admin)
router.patch('/:id/status', requireAuth, requireRoles('Super Admin'), async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid master item ID' });
    }
    const item = await MasterItem.findByIdAndUpdate(
      req.params.id,
      { isActive: Boolean(req.body.isActive) },
      { new: true }
    ).lean();

    if (!item) {
      return res.status(404).json({ message: 'Master item not found' });
    }

    await recordAuditLog({
      actor: req.user,
      action: 'MASTER_DATA_UPDATED',
      entityType: 'MasterItem',
      entityId: item._id,
      details: `${item.isActive ? 'Activated' : 'Deactivated'} ${item.type} "${item.name}"`,
      req,
    });

    res.json({ item });
  } catch (err) {
    next(err);
  }
});

export default router;
