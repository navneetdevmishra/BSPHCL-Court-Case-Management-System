import express from 'express';
import Case, { CASE_STATUSES } from '../models/Case.js';
import Lawyer from '../models/Lawyer.js';
import User from '../models/User.js';
import MasterItem from '../models/MasterItem.js';
import CaseRequest from '../models/CaseRequest.js';
import AuditLog from '../models/AuditLog.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

function getSevenDayWindow() {
  const now = new Date();
  const localMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const utcMidnight = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const windowStart = new Date(Math.min(localMidnight.getTime(), utcMidnight.getTime()));
  const windowEnd = new Date(Math.max(localMidnight.getTime(), utcMidnight.getTime()));
  windowEnd.setDate(windowEnd.getDate() + 7);
  windowEnd.setHours(23, 59, 59, 999);
  return { windowStart, windowEnd };
}

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const { windowStart, windowEnd } = getSevenDayWindow();
    const { role, lawyerId, _id: userId } = req.user;

    const baseCaseMatch = {};
    if (role === 'Lawyer') {
      if (!lawyerId) {
        return res.json({
          role,
          kpis: {
            totalCases: 0,
            pendingCases: 0,
            stayedCases: 0,
            disposedCases: 0,
            upcomingHearingsCount: 0,
          },
          charts: { byStatus: [], byCourt: [], byCategory: [] },
          upcomingHearings: [],
        });
      }
      baseCaseMatch.lawyerId = lawyerId;
    }

    const [
      totalCases,
      pendingCases,
      stayedCases,
      disposedCases,
      statusAgg,
      courtAgg,
      categoryAgg,
      upcomingHearings,
      masterCourts,
      masterCategories,
    ] = await Promise.all([
      Case.countDocuments(baseCaseMatch),
      Case.countDocuments({ ...baseCaseMatch, status: 'Pending' }),
      Case.countDocuments({ ...baseCaseMatch, status: 'Stayed' }),
      Case.countDocuments({ ...baseCaseMatch, status: 'Disposed' }),
      Case.aggregate([
        { $match: baseCaseMatch },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Case.aggregate([
        { $match: baseCaseMatch },
        { $group: { _id: '$courtName', count: { $sum: 1 } } },
      ]),
      Case.aggregate([
        { $match: baseCaseMatch },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
      Case.find({
        ...baseCaseMatch,
        status: { $ne: 'Disposed' },
        nextHearingDate: { $gte: windowStart, $lte: windowEnd },
      })
        .populate('lawyerId', 'fullName phone email barRegNo')
        .sort({ nextHearingDate: 1 })
        .lean(),
      MasterItem.find({ type: 'court', isActive: true }).sort({ name: 1 }).lean(),
      MasterItem.find({ type: 'category', isActive: true }).sort({ name: 1 }).lean(),
    ]);

    const statusMap = new Map(statusAgg.map((item) => [item._id, item.count]));
    const courtMap = new Map(courtAgg.map((item) => [item._id, item.count]));
    const categoryMap = new Map(categoryAgg.map((item) => [item._id, item.count]));

    const courtNames = [...new Set([...masterCourts.map((m) => m.name), ...courtMap.keys()])];
    const categoryNames = [...new Set([...masterCategories.map((m) => m.name), ...categoryMap.keys()])];

    const byStatus = CASE_STATUSES.map((status) => ({
      name: status,
      count: statusMap.get(status) || 0,
    }));

    const byCourt = courtNames.map((name) => ({
      name,
      count: courtMap.get(name) || 0,
    }));

    const byCategory = categoryNames.map((name) => ({
      name,
      count: categoryMap.get(name) || 0,
    }));

    const payload = {
      role,
      kpis: {
        totalCases,
        pendingCases,
        stayedCases,
        disposedCases,
        upcomingHearingsCount: upcomingHearings.length,
      },
      charts: {
        byStatus,
        byCourt,
        byCategory,
      },
      upcomingHearings,
    };

    if (role === 'Super Admin') {
      const [
        totalUsers,
        activeUsers,
        totalLawyers,
        activeLawyers,
        departmentBreakdown,
        roleBreakdown,
        recentAuditLogs,
        pendingRequestsCount,
      ] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ isActive: true }),
        Lawyer.countDocuments(),
        Lawyer.countDocuments({ isActive: true }),
        Case.aggregate([
          {
            $group: {
              _id: '$department',
              total: { $sum: 1 },
              pending: { $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] } },
              stayed: { $sum: { $cond: [{ $eq: ['$status', 'Stayed'] }, 1, 0] } },
              disposed: { $sum: { $cond: [{ $eq: ['$status', 'Disposed'] }, 1, 0] } },
            },
          },
          { $sort: { total: -1 } },
        ]),
        User.aggregate([
          {
            $group: {
              _id: '$role',
              total: { $sum: 1 },
              active: { $sum: { $cond: ['$isActive', 1, 0] } },
            },
          },
        ]),
        AuditLog.find().sort({ createdAt: -1 }).limit(8).lean(),
        CaseRequest.countDocuments({ status: 'Pending' }),
      ]);

      payload.superAdmin = {
        totalUsers,
        activeUsers,
        totalLawyers,
        activeLawyers,
        courtsCount: masterCourts.length,
        categoriesCount: masterCategories.length,
        pendingRequestsCount,
        departmentBreakdown: departmentBreakdown.map((d) => ({
          department: d._id || 'Legal Cell',
          total: d.total,
          pending: d.pending,
          stayed: d.stayed,
          disposed: d.disposed,
        })),
        roleBreakdown: roleBreakdown.map((r) => ({
          role: r._id,
          total: r.total,
          active: r.active,
        })),
        recentAuditLogs,
      };
    }

    if (role === 'Admin') {
      const [pendingDocCases, pendingRequestsCount, totalLawyers] = await Promise.all([
        Case.find({ 'documents.approvalStatus': 'Pending Review' }, 'caseNumber documents').lean(),
        CaseRequest.countDocuments({ status: 'Pending' }),
        Lawyer.countDocuments({ isActive: true }),
      ]);

      let pendingDocsCount = 0;
      for (const item of pendingDocCases) {
        pendingDocsCount += (item.documents || []).filter((d) => d.approvalStatus === 'Pending Review').length;
      }

      payload.admin = {
        pendingDocsCount,
        pendingRequestsCount,
        activeLawyersCount: totalLawyers,
      };
    }

    if (role === 'Lawyer') {
      const [pendingDocsCount, approvedDocsCount] = await Promise.all([
        Case.countDocuments({ lawyerId, 'documents.approvalStatus': 'Pending Review' }),
        Case.countDocuments({ lawyerId, 'documents.approvalStatus': 'Approved' }),
      ]);
      payload.lawyer = {
        pendingDocsCount,
        approvedDocsCount,
      };
    }

    if (role === 'User') {
      const [myRequests, totalLawyers] = await Promise.all([
        CaseRequest.find({ submittedBy: userId }).sort({ createdAt: -1 }).lean(),
        Lawyer.countDocuments({ isActive: true }),
      ]);
      payload.viewer = {
        totalLawyers,
        requestsTotal: myRequests.length,
        requestsPending: myRequests.filter((r) => r.status === 'Pending').length,
        requestsApproved: myRequests.filter((r) => r.status === 'Approved').length,
        requestsRejected: myRequests.filter((r) => r.status === 'Rejected').length,
      };
    }

    res.json(payload);
  } catch (err) {
    next(err);
  }
});

export default router;
