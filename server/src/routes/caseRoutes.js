import express from 'express';
import mongoose from 'mongoose';
import Case from '../models/Case.js';
import Lawyer from '../models/Lawyer.js';
import { syncLawyerActiveCases } from '../utils/syncLawyerCount.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { uploadPdfMiddleware } from '../middleware/upload.js';
import { recordAuditLog } from '../utils/auditLogger.js';

const router = express.Router();

function escapeRegex(input) {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseOptionalDate(value) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

async function resolveLawyerFields(lawyerId, fallbackLawyerName) {
  if (!lawyerId) {
    return {
      lawyerId: null,
      lawyerName: (fallbackLawyerName || '').trim(),
    };
  }
  if (!mongoose.Types.ObjectId.isValid(lawyerId)) {
    const err = new Error('Invalid lawyerId');
    err.statusCode = 400;
    throw err;
  }
  const lawyer = await Lawyer.findById(lawyerId).lean();
  if (!lawyer) {
    const err = new Error('Referenced lawyer not found');
    err.statusCode = 404;
    throw err;
  }
  return {
    lawyerId: lawyer._id,
    lawyerName: lawyer.fullName,
  };
}

function canLawyerAccessCase(reqUser, caseDoc) {
  if (reqUser.role !== 'Lawyer') return true;
  if (!reqUser.lawyerId || !caseDoc.lawyerId) return false;
  const docLawyerId = caseDoc.lawyerId._id
    ? caseDoc.lawyerId._id.toString()
    : caseDoc.lawyerId.toString();
  return docLawyerId === reqUser.lawyerId.toString();
}

// GET /api/cases - Lawyer sees ONLY their assigned cases
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const {
      search,
      courtName,
      category,
      status,
      lawyerId,
      department,
      sortBy = 'nextHearingDate',
      order = 'asc',
    } = req.query;

    const filter = {};
    if (courtName && courtName !== 'All') filter.courtName = courtName;
    if (category && category !== 'All') filter.category = category;
    if (status && status !== 'All') filter.status = status;
    if (department && department !== 'All') filter.department = department;

    if (req.user.role === 'Lawyer') {
      if (!req.user.lawyerId) {
        return res.json({ cases: [] });
      }
      filter.lawyerId = req.user.lawyerId;
    } else if (lawyerId && mongoose.Types.ObjectId.isValid(lawyerId)) {
      filter.lawyerId = lawyerId;
    }

    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { caseNumber: rx },
        { title: rx },
        { petitioner: rx },
        { respondent: rx },
        { lawyerName: rx },
      ];
    }

    const allowedSort = new Set([
      'nextHearingDate',
      'filingDate',
      'createdAt',
      'updatedAt',
      'caseNumber',
      'status',
    ]);
    const sortField = allowedSort.has(sortBy) ? sortBy : 'nextHearingDate';
    const sortDir = order === 'desc' ? -1 : 1;

    const cases = await Case.find(filter)
      .populate('lawyerId', 'fullName phone email barRegNo specialty courtSpecialization isActive')
      .populate('createdBy', 'fullName email role department')
      .sort({ [sortField]: sortDir, updatedAt: -1 })
      .lean();

    res.json({ cases });
  } catch (err) {
    next(err);
  }
});

// GET /api/cases/documents/pending - Admin/Super Admin review queue for uploaded documents
router.get(
  '/documents/pending',
  requireAuth,
  requireRoles('Admin', 'Super Admin'),
  async (req, res, next) => {
    try {
      const { status = 'All' } = req.query;
      const cases = await Case.find({ 'documents.0': { $exists: true } })
        .select('caseNumber title courtName category lawyerName documents')
        .lean();

      const items = [];
      for (const c of cases) {
        for (const doc of c.documents || []) {
          const docStatus = doc.approvalStatus || 'Pending Review';
          if (status !== 'All' && docStatus !== status) continue;
          items.push({
            caseId: c._id,
            caseNumber: c.caseNumber,
            caseTitle: c.title,
            courtName: c.courtName,
            category: c.category,
            lawyerName: c.lawyerName,
            docId: doc._id,
            fileName: doc.fileName,
            docType: doc.docType,
            fileUrl: doc.fileUrl,
            uploadedByName: doc.uploadedByName || 'Unknown',
            uploadedAt: doc.uploadedAt,
            approvalStatus: docStatus,
            reviewRemarks: doc.reviewRemarks || '',
            reviewedAt: doc.reviewedAt || null,
          });
        }
      }

      items.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
      res.json({ documents: items });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/cases/:id
router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid case ID' });
    }

    const caseDoc = await Case.findById(req.params.id)
      .populate('lawyerId', 'fullName phone email barRegNo specialty courtSpecialization activeCasesCount')
      .populate('createdBy', 'fullName email role department')
      .lean();

    if (!caseDoc) {
      return res.status(404).json({ message: 'Case not found' });
    }

    if (!canLawyerAccessCase(req.user, caseDoc)) {
      return res.status(403).json({
        message: 'Access denied. Lawyers can only view cases assigned to them.',
      });
    }

    res.json({ case: caseDoc });
  } catch (err) {
    next(err);
  }
});

// POST /api/cases (Admin / Super Admin)
router.post('/', requireAuth, requireRoles('Admin', 'Super Admin'), async (req, res, next) => {
  try {
    const {
      caseNumber,
      title,
      courtName,
      category,
      department,
      petitioner,
      respondent,
      filingDate,
      status,
      nextHearingDate,
      lawyerId,
      lawyerName,
      hearings,
      documents,
    } = req.body;

    const lawyerFields = await resolveLawyerFields(lawyerId, lawyerName);

    const newCase = await Case.create({
      caseNumber,
      title,
      courtName,
      category,
      department: department && String(department).trim() ? department.trim() : 'Legal Cell',
      petitioner,
      respondent: respondent && String(respondent).trim() ? respondent.trim() : 'BSPHCL',
      filingDate,
      status: status || 'Pending',
      nextHearingDate: parseOptionalDate(nextHearingDate) ?? null,
      lawyerId: lawyerFields.lawyerId,
      lawyerName: lawyerFields.lawyerName,
      createdBy: req.user._id,
      hearings: Array.isArray(hearings) ? hearings : [],
      documents: Array.isArray(documents) ? documents : [],
    });

    if (newCase.lawyerId) {
      await syncLawyerActiveCases([newCase.lawyerId]);
    }

    await recordAuditLog({
      actor: req.user,
      action: 'CASE_CREATED',
      entityType: 'Case',
      entityId: newCase._id,
      details: `Registered case ${newCase.caseNumber} (${newCase.courtName} / ${newCase.category})`,
      req,
    });

    const populated = await Case.findById(newCase._id)
      .populate('lawyerId', 'fullName phone email barRegNo specialty courtSpecialization')
      .populate('createdBy', 'fullName email role department')
      .lean();

    res.status(201).json({ case: populated });
  } catch (err) {
    next(err);
  }
});

// PUT /api/cases/:id (Admin / Super Admin)
router.put('/:id', requireAuth, requireRoles('Admin', 'Super Admin'), async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid case ID' });
    }

    const existing = await Case.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Case not found' });
    }

    const previousLawyerId = existing.lawyerId ? existing.lawyerId.toString() : null;

    const {
      caseNumber,
      title,
      courtName,
      category,
      department,
      petitioner,
      respondent,
      filingDate,
      status,
      nextHearingDate,
      lawyerId,
      lawyerName,
    } = req.body;

    if (caseNumber !== undefined) existing.caseNumber = caseNumber;
    if (title !== undefined) existing.title = title;
    if (courtName !== undefined) existing.courtName = courtName;
    if (category !== undefined) existing.category = category;
    if (department !== undefined) {
      existing.department = String(department).trim() || 'Legal Cell';
    }
    if (petitioner !== undefined) existing.petitioner = petitioner;
    if (respondent !== undefined) {
      existing.respondent = String(respondent).trim() ? respondent.trim() : 'BSPHCL';
    }
    if (filingDate !== undefined) existing.filingDate = filingDate;
    if (status !== undefined) existing.status = status;
    if (nextHearingDate !== undefined) {
      existing.nextHearingDate = parseOptionalDate(nextHearingDate);
    }

    let lawyerChanged = false;
    if (lawyerId !== undefined) {
      const lawyerFields = await resolveLawyerFields(lawyerId, lawyerName);
      lawyerChanged =
        (existing.lawyerId ? existing.lawyerId.toString() : '') !==
        (lawyerFields.lawyerId ? lawyerFields.lawyerId.toString() : '');
      existing.lawyerId = lawyerFields.lawyerId;
      existing.lawyerName = lawyerFields.lawyerName;
    } else if (lawyerName !== undefined) {
      existing.lawyerName = lawyerName;
    }

    await existing.save();
    await syncLawyerActiveCases([previousLawyerId, existing.lawyerId]);

    await recordAuditLog({
      actor: req.user,
      action: lawyerChanged ? 'LAWYER_ASSIGNED' : 'CASE_UPDATED',
      entityType: 'Case',
      entityId: existing._id,
      details: lawyerChanged
        ? `Updated counsel assignment for ${existing.caseNumber} -> ${existing.lawyerName || 'Unassigned'}`
        : `Updated case details for ${existing.caseNumber} (Status: ${existing.status})`,
      req,
    });

    const populated = await Case.findById(existing._id)
      .populate('lawyerId', 'fullName phone email barRegNo specialty courtSpecialization')
      .populate('createdBy', 'fullName email role department')
      .lean();

    res.json({ case: populated });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/cases/:id (Admin / Super Admin)
router.delete('/:id', requireAuth, requireRoles('Admin', 'Super Admin'), async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid case ID' });
    }

    const deleted = await Case.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Case not found' });
    }

    if (deleted.lawyerId) {
      await syncLawyerActiveCases([deleted.lawyerId]);
    }

    await recordAuditLog({
      actor: req.user,
      action: 'CASE_DELETED',
      entityType: 'Case',
      entityId: req.params.id,
      details: `Deleted case ${deleted.caseNumber} (${deleted.title})`,
      req,
    });

    res.json({ message: 'Case deleted successfully', id: req.params.id });
  } catch (err) {
    next(err);
  }
});

// POST /api/cases/:id/hearings (Admin, Super Admin, or assigned Lawyer)
router.post(
  '/:id/hearings',
  requireAuth,
  requireRoles('Admin', 'Super Admin', 'Lawyer'),
  async (req, res, next) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ message: 'Invalid case ID' });
      }

      const caseDoc = await Case.findById(req.params.id);
      if (!caseDoc) {
        return res.status(404).json({ message: 'Case not found' });
      }

      if (!canLawyerAccessCase(req.user, caseDoc)) {
        return res.status(403).json({
          message: 'Access denied. You can only log hearings for your assigned cases.',
        });
      }

      const { hearingDate, courtRoomNo, remarksSummary, nextDateGiven, status } = req.body;
      if (!hearingDate || !remarksSummary || !String(remarksSummary).trim()) {
        return res.status(400).json({ message: 'hearingDate and remarksSummary are required' });
      }

      const parsedNextDate = parseOptionalDate(nextDateGiven);
      const nextStatus =
        status && ['Pending', 'Stayed', 'Disposed'].includes(status) ? status : caseDoc.status;

      caseDoc.hearings.push({
        hearingDate: new Date(hearingDate),
        courtRoomNo: courtRoomNo ? String(courtRoomNo).trim() : '',
        remarksSummary: String(remarksSummary).trim(),
        nextDateGiven: parsedNextDate ?? null,
        hearingStatus: nextStatus,
        updatedBy: req.user._id,
        updatedByName: req.user.fullName,
      });

      if (nextDateGiven !== undefined) {
        caseDoc.nextHearingDate = parsedNextDate ?? null;
      }

      if (status && ['Pending', 'Stayed', 'Disposed'].includes(status)) {
        caseDoc.status = status;
        if (status === 'Disposed' && !parsedNextDate) {
          caseDoc.nextHearingDate = null;
        }
      }

      await caseDoc.save();

      if (caseDoc.lawyerId) {
        await syncLawyerActiveCases([caseDoc.lawyerId]);
      }

      await recordAuditLog({
        actor: req.user,
        action: 'HEARING_UPDATED',
        entityType: 'Case',
        entityId: caseDoc._id,
        details: `Logged hearing remark on ${caseDoc.caseNumber} (Status: ${caseDoc.status})`,
        req,
      });

      const populated = await Case.findById(caseDoc._id)
        .populate('lawyerId', 'fullName phone email barRegNo specialty courtSpecialization')
        .populate('createdBy', 'fullName email role department')
        .lean();

      res.status(201).json({ case: populated });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/cases/:id/documents (PDF file upload or URL reference by Admin, Super Admin, or assigned Lawyer)
router.post(
  '/:id/documents',
  requireAuth,
  requireRoles('Admin', 'Super Admin', 'Lawyer'),
  uploadPdfMiddleware.single('pdfFile'),
  async (req, res, next) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ message: 'Invalid case ID' });
      }

      const caseDoc = await Case.findById(req.params.id);
      if (!caseDoc) {
        return res.status(404).json({ message: 'Case not found' });
      }

      if (!canLawyerAccessCase(req.user, caseDoc)) {
        return res.status(403).json({
          message: 'Access denied. You can only upload documents to your assigned cases.',
        });
      }

      const uploadedFile = req.file;
      const docType = req.body.docType ? String(req.body.docType).trim() : 'Court Order';
      const fileName = uploadedFile
        ? (req.body.fileName && String(req.body.fileName).trim()) || uploadedFile.originalname
        : String(req.body.fileName || '').trim();
      const fileUrl = uploadedFile
        ? `/uploads/orders/${uploadedFile.filename}`
        : String(req.body.fileUrl || '').trim();

      if (!fileName || !fileUrl) {
        return res.status(400).json({
          message: 'Provide a PDF file upload or both fileName and fileUrl.',
        });
      }

      const approvalStatus = req.user.role === 'Lawyer' ? 'Pending Review' : 'Approved';

      caseDoc.documents.push({
        fileName,
        docType,
        fileUrl,
        uploadedBy: req.user._id,
        uploadedByName: req.user.fullName,
        approvalStatus,
        reviewedBy: approvalStatus === 'Approved' ? req.user._id : null,
        reviewedAt: approvalStatus === 'Approved' ? new Date() : null,
        uploadedAt: new Date(),
      });

      await caseDoc.save();

      await recordAuditLog({
        actor: req.user,
        action: 'DOCUMENT_UPLOADED',
        entityType: 'Document',
        entityId: caseDoc._id,
        details: `Uploaded "${fileName}" (${docType}) to ${caseDoc.caseNumber} [${approvalStatus}]`,
        req,
      });

      const populated = await Case.findById(caseDoc._id)
        .populate('lawyerId', 'fullName phone email barRegNo specialty courtSpecialization')
        .populate('createdBy', 'fullName email role department')
        .lean();

      res.status(201).json({ case: populated });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/cases/:id/documents/:docId/review (Admin / Super Admin approve or reject document)
router.patch(
  '/:id/documents/:docId/review',
  requireAuth,
  requireRoles('Admin', 'Super Admin'),
  async (req, res, next) => {
    try {
      const { id, docId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(docId)) {
        return res.status(400).json({ message: 'Invalid case or document ID' });
      }

      const { approvalStatus, reviewRemarks = '' } = req.body;
      if (!['Approved', 'Rejected'].includes(approvalStatus)) {
        return res.status(400).json({ message: 'approvalStatus must be Approved or Rejected' });
      }

      const caseDoc = await Case.findById(id);
      if (!caseDoc) {
        return res.status(404).json({ message: 'Case not found' });
      }

      const docItem = caseDoc.documents.id(docId);
      if (!docItem) {
        return res.status(404).json({ message: 'Document record not found' });
      }

      docItem.approvalStatus = approvalStatus;
      docItem.reviewRemarks = String(reviewRemarks).trim();
      docItem.reviewedBy = req.user._id;
      docItem.reviewedAt = new Date();

      await caseDoc.save();

      await recordAuditLog({
        actor: req.user,
        action: 'DOCUMENT_REVIEWED',
        entityType: 'Document',
        entityId: docItem._id,
        details: `${approvalStatus} document "${docItem.fileName}" on ${caseDoc.caseNumber}`,
        req,
      });

      const populated = await Case.findById(caseDoc._id)
        .populate('lawyerId', 'fullName phone email barRegNo specialty courtSpecialization')
        .populate('createdBy', 'fullName email role department')
        .lean();

      res.json({ case: populated });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
