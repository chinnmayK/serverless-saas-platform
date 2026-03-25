const { v4: uuidv4 } = require('uuid');

class AuditModel {
  static validate(data) {
    if (!data.action) throw new Error('Audit action is required');
    if (!data.actorId) throw new Error('Actor ID is required');
    if (!data.tenantId) throw new Error('Tenant ID is required');
    return true;
  }

  static format(data) {
    return {
      audit_id: data.audit_id || `audit_${uuidv4()}`,
      tenant_id: data.tenantId,
      action: data.action,
      actor_id: data.actorId,
      entity_type: data.entityType || 'system',
      entity_id: data.entityId || 'none',
      details: data.details || {},
      ip_address: data.ipAddress || 'unknown',
      timestamp: data.timestamp || new Date().toISOString(),
      status: data.status || 'success'
    };
  }
}

module.exports = AuditModel;
