const auditLogger = require('../logger');
const AuditModel = require('../models/audit');

describe('Audit Logging System', () => {
  const mockEntry = {
    action: 'USER_LOGIN',
    actorId: 'user_123',
    tenantId: 'tenant_abc',
    details: { method: 'cognito' },
    ipAddress: '1.2.3.4'
  };

  describe('AuditModel', () => {
    it('should validate valid audit data', () => {
      expect(AuditModel.validate(mockEntry)).toBe(true);
    });

    it('should throw on missing action', () => {
      const badEntry = { actorId: 'u1', tenantId: 't1' };
      expect(() => AuditModel.validate(badEntry)).toThrow('Audit action is required');
    });

    it('should format audit entry correctly', () => {
      const formatted = AuditModel.format(mockEntry);
      expect(formatted.audit_id).toMatch(/^audit_/);
      expect(formatted.timestamp).toBeDefined();
    });
  });

  describe('AuditLogger', () => {
    it('should log an event successfully', async () => {
      const log = await auditLogger.log(mockEntry);
      expect(log.action).toBe(mockEntry.action);
      expect(log.tenant_id).toBe(mockEntry.tenantId);
    });

    it('should retrieve logs for a tenant', async () => {
      await auditLogger.log(mockEntry);
      const logs = await auditLogger.getTenantLogs('tenant_abc');
      expect(logs.length).toBeGreaterThan(0);
      expect(logs[0].tenant_id).toBe('tenant_abc');
    });
  });
});
