const { assertOwner } = require('../../shared/utils/tenantIsolation');

describe('Tenant Isolation Integration', () => {
  const tenantA = 'tenant-123';
  const tenantB = 'tenant-456';

  describe('Resource Ownership', () => {
    it('should allow access to resources owned by the same tenant', () => {
      const resource = { tenant_id: tenantA, id: 'res-1' };
      expect(() => assertOwner(resource, tenantA)).not.toThrow();
    });

    it('should block access to resources owned by a different tenant', () => {
      const resource = { tenant_id: tenantA, id: 'res-1' };
      expect(() => assertOwner(resource, tenantB)).toThrow('Resource not found or access denied');
    });

    it('should handle missing tenant_id in resource gracefully', () => {
      const resource = { id: 'res-1' };
      expect(() => assertOwner(resource, tenantA)).toThrow('Resource not found or access denied');
    });
  });

  describe('Query Isolation (Logic Check)', () => {
    const buildKeyCondition = (tenantId, id) => {
      return {
        KeyConditionExpression: 'tenant_id = :tid AND id = :id',
        ExpressionAttributeValues: {
          ':tid': tenantId,
          ':id': id
        }
      };
    };

    it('should always include tenant_id in query keys', () => {
      const query = buildKeyCondition(tenantA, 'task-1');
      expect(query.ExpressionAttributeValues[':tid']).toBe(tenantA);
    });
  });
});
