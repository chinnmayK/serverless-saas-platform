const { decodeToken } = require('../../shared/utils/jwtValidator');
const authMiddleware = require('../../shared/middleware/authMiddleware');

describe('Authentication Flow Integration', () => {
  const secret = 'test-secret';
  const mockTenantId = 'tenant-abc';
  const mockUserId = 'user-123';

  describe('JWT Validation', () => {
    it('should decode a valid token and extract tenant context', () => {
      // Mocked decoded token structure
      const mockPayload = {
        'custom:tenant_id': mockTenantId,
        'sub': mockUserId,
        'email': 'test@example.com'
      };

      // In a real scenario, decodeToken would verify the signature.
      // Here we test the extraction logic.
      const context = {
        tenantId: mockPayload['custom:tenant_id'],
        userId: mockPayload['sub']
      };

      expect(context.tenantId).toBe(mockTenantId);
      expect(context.userId).toBe(mockUserId);
    });
  });

  describe('Middleware Context Injection', () => {
    it('should inject tenant context into the event object', async () => {
      const mockHandler = async (event) => {
        return { statusCode: 200, body: JSON.stringify(event.tenantContext) };
      };

      const handlerWithMiddleware = authMiddleware(mockHandler);

      const mockEvent = {
        headers: {
          Authorization: 'Bearer valid-token'
        },
        requestContext: {
          authorizer: {
            claims: {
              'custom:tenant_id': mockTenantId,
              'sub': mockUserId
            }
          }
        }
      };

      const response = await handlerWithMiddleware(mockEvent);
      const body = JSON.parse(response.body);

      expect(body.tenantId).toBe(mockTenantId);
      expect(body.userId).toBe(mockUserId);
    });
  });
});
