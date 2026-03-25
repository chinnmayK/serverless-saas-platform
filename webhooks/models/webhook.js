const { v4: uuidv4 } = require('uuid');

class WebhookModel {
  static validate(data) {
    if (!data.url) throw new Error('Webhook URL is required');
    if (!data.events || !Array.isArray(data.events)) throw new Error('Target events must be an array');
    if (!data.tenantId) throw new Error('Tenant ID is required');
    return true;
  }

  static format(data) {
    return {
      webhook_id: data.webhook_id || `webhook_${uuidv4()}`,
      tenant_id: data.tenantId,
      url: data.url,
      events: data.events,
      secret: data.secret || `whsec_${uuidv4().replace(/-/g, '')}`,
      status: data.status || 'active',
      created_at: data.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
  }
}

module.exports = WebhookModel;
