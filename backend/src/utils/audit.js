const prisma = require('../config/db');

/**
 * Record an entry in the PostgreSQL audit_logs table.
 */
async function logAuditEvent({ userId = null, action, entityType, entityId = null, details = null, ipAddress = null }) {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        entityType,
        entityId: entityId ? String(entityId) : null,
        details: details || undefined,
        ipAddress,
      },
    });
  } catch (err) {
    console.error('[AuditLog Warning] Failed to persist audit entry:', err.message);
  }
}

module.exports = { logAuditEvent };
