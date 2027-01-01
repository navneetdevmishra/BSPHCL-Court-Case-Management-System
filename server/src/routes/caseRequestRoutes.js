import express from 'express';
import mongoose from 'mongoose';
import CaseRequest from '../models/CaseRequest.js';
import Case from '../models/Case.js';
import Lawyer from '../models/Lawyer.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { syncLawyerActiveCases } from '../utils/syncLawyerCount.js';
import { recordAuditLog } from '../utils/auditLogger.js';

const router = express.Router();

// GET /api/case-requests - User sees own requests; Admin / Super Admin see all
router.get('/', requireAuth, requireRoles('User', 'Admin', 'Super Admin'), async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'User') {
      filter.submittedBy = req.user._id;
    } else if (req.query.status && req.query.status !== 'All') {
      filter.status = req.query.status;
    }

    const requests = await CaseRequest.find(filter)
      .populate('createdCaseId', 'caseNumber status')
      .populate('reviewedBy', 'fullName role')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ requests });
  } catch (err) {
    next(err);
  }
});

// POST /api/case-requests (User submits new case intake request for Admin approval)
router.post('/', requireAuth, requireRoles('User', 'Admin', 'Super Admin'), async (req, res, next) => {
  try {
    const {
      proposedCaseNumber,
      title,
      courtName,
      category,
      petitioner,
      respondent,
      urgency,
      summary,
    } = req.body;

    const created = await CaseRequest.create({
      proposedCaseNumber: proposedCaseNumber ? String(proposedCaseNumber).trim() : '',
      title,
      courtName,
      category,
      petitioner,
      respondent: respondent && String(respondent).trim() ? respondent.trim() : 'BSPHCL',
      urgency: urgency === 'Urgent' ? 'Urgent' : 'Normal',
      summary,
      submittedBy: req.user._id,
      submittedByName: req.user.fullName,
      department: req.user.department,
      status: 'Pending',
    });

    await recordAuditLog({
      actor: req.user,
      action: 'CASE_REQUEST_SUBMITTED',
      entityType: 'CaseRequest',
      entityId: created._id,
      details: `Submitted case request "${created.title}" (${created.courtName}) [${created.urgency}]`,
      req,
    });

    res.status(201).json({ request: created });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/case-requests/:id/review (Admin / Super Admin approve or reject)
router.patch(
  '/:id/review',
  requireAuth,
  requireRoles('Admin', 'Super Admin'),
  async (req, res, next) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ message: 'Invalid request ID' });
      }

      const requestDoc = await CaseRequest.findById(req.params.id);
      if (!requestDoc) {
        return res.status(404).json({ message: 'Case request not found' });
      }
      if (requestDoc.status !== 'Pending') {
        return res.status(400).json({ message: `Request already ${requestDoc.status.toLowerCase()}.` });
      }

      const { status, adminRemarks = '', caseNumber, lawyerId, nextHearingDate } = req.body;
      if (!['Approved', 'Rejected'].includes(status)) {
        return res.status(400).json({ message: 'Review status must be Approved or Rejected' });
      }

      requestDoc.status = status;
      requestDoc.adminRemarks = String(adminRemarks).trim();
      requestDoc.reviewedBy = req.user._id;
      requestDoc.reviewedAt = new Date();

      let createdCase = null;
      if (status === 'Approved') {
        let resolvedLawyerId = null;
        let resolvedLawyerName = '';
        if (lawyerId && mongoose.Types.ObjectId.isValid(lawyerId)) {
          const lawyer = await Lawyer.findById(lawyerId).lean();
          if (lawyer) {
            resolvedLawyerId = lawyer._id;
            resolvedLawyerName = lawyer.fullName;
          }
        }

        const generatedNum =
          (caseNumber && String(caseNumber).trim()) ||
          requestDoc.proposedCaseNumber ||
          `REQ/${new Date().getFullYear()}/${String(Date.now()).slice(-5)}`;

        createdCase = await Case.create({
          caseNumber: generatedNum,
          title: requestDoc.title,
          courtName: requestDoc.courtName,
          category: requestDoc.category,
          department: requestDoc.department || 'Legal Cell',
          petitioner: requestDoc.petitioner,
          respondent: requestDoc.respondent || 'BSPHCL',
          filingDate: new Date(),
          status: 'Pending',
          nextHearingDate: nextHearingDate ? new Date(nextHearingDate) : null,
          lawyerId: resolvedLawyerId,
          lawyerName: resolvedLawyerName,
          createdBy: req.user._id,
          hearings: [
            {
              hearingDate: new Date(),
              courtRoomNo: 'Intake Cell',
              remarksSummary: `Registered from Staff Case Request (${requestDoc.submittedByName}): ${requestDoc.summary}`,
              nextDateGiven: nextHearingDate ? new Date(nextHearingDate) : null,
              hearingStatus: 'Pending',
              updatedBy: req.user._id,
              updatedByName: req.user.fullName,
            },
          ],
        });

        requestDoc.createdCaseId = createdCase._id;
        if (resolvedLawyerId) {
          await syncLawyerActiveCases([resolvedLawyerId]);
        }
      }

      await requestDoc.save();

      await recordAuditLog({
        actor: req.user,
        action: status === 'Approved' ? 'CASE_REQUEST_APPROVED' : 'CASE_REQUEST_REJECTED',
        entityType: 'CaseRequest',
        entityId: requestDoc._id,
        details: `${status} case request "${requestDoc.title}"${createdCase ? ` -> Created ${createdCase.caseNumber}` : ''}`,
        req,
      });

      const populated = await CaseRequest.findById(requestDoc._id)
        .populate('createdCaseId', 'caseNumber status')
        .populate('reviewedBy', 'fullName role')
        .lean();

      res.json({ request: populated, createdCase });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
