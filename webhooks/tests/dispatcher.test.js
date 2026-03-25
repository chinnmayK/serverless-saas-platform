const WebhookModel = require('../models/webhook');
const dispatcher = require('../dispatcher');

describe('Webhook Infrastructure', () => {
  describe('WebhookModel', () => {
    it('should validate valid webhook data', () => {
      const data = {
        url: 'https://example.com/webhook',
        events: ['task.created'],
        tenantId: 'tenant-1'
      };
      expect(WebhookModel.validate(data)).toBe(true);
    });

    it('should throw error for missing URL', () => {
      const data = { events: ['test'], tenantId: 't1' };
      expect(() => WebhookModel.validate(data)).toThrow('Webhook URL is required');
    });

    it('should format webhook correctly', () => {
      const data = { url: 'http://test.com', events: ['*'], tenantId: 't1' };
      const formatted = WebhookModel.format(data);
      expect(formatted.webhook_id).toMatch(/^webhook_/);
      expect(formatted.secret).toMatch(/^whsec_/);
    });
  });

  describe('WebhookDispatcher', () => {
    const mockWebhook = {
      webhook_id: 'wh_123',
      tenant_id: 'tenant-1',
      url: 'https://api.partner.com/hooks',
      secret: 'whsec_abc123'
    };

    const mockEvent = {
      type: 'task.completed',
      data: { taskId: 'task_99', status: 'done' }
    };

    it('should sign payload correctly', () => {
      const payload = { test: true };
      const sig = dispatcher.signPayload(payload, 'secret');
      expect(sig).toBeDefined();
      expect(typeof sig).toBe('string');
    });

    it('should dispatch event and return delivery info', async () => {
      const result = await dispatcher.dispatch(mockWebhook, mockEvent);
      expect(result.success).toBe(true);
      expect(result.webhook_id).toBe(mockWebhook.webhook_id);
      expect(result.signature).toBeDefined();
    });
  });
});
