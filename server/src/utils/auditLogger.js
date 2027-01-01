import AuditLog from '../models/AuditLog.js';

/**
 * Record an institutional RBAC audit log entry without failing the primary transaction.
 */
export async function recordAuditLog({
  actor = null,
  action,
  entityType = 'System',
  entityId = '',
  details,
  req = null,
}) {
  try {
    await AuditLog.create({
      actorId: actor?._id || null,
      actorName: actor?.fullName || 'System',
      actorRole: actor?.role || 'System',
      action,
      entityType,
      entityId: entityId ? String(entityId) : '',
      details,
      ipAddress: req?.ip || req?.socket?.remoteAddress || '',
    });
  } catch (err) {
    console.error('Audit log write warning:', err.message);
  }
}
