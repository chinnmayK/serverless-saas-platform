const crypto = require('crypto');

class WebhookDispatcher {
  constructor(options = {}) {
    this.timeout = options.timeout || 5000;
    this.maxRetries = options.maxRetries || 3;
  }

  /**
   * Signs the payload with the webhook secret
   */
  signPayload(payload, secret) {
    return crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(payload))
      .digest('hex');
  }

  /**
   * Dispatches a webhook event
   */
  async dispatch(webhook, event) {
    const payload = {
      id: `evt_${crypto.randomBytes(8).toString('hex')}`,
      type: event.type,
      tenant_id: webhook.tenant_id,
      timestamp: new Date().toISOString(),
      data: event.data
    };

    const signature = this.signPayload(payload, webhook.secret);

    console.log(`[Webhook] Dispatching ${event.type} to ${webhook.url}`);

    // In a real implementation, this would use fetch or axios
    // e.g., await fetch(webhook.url, { method: 'POST', body: JSON.stringify(payload), headers: { 'X-FlowDesk-Signature': signature } })
    
    return {
      success: true,
      webhook_id: webhook.webhook_id,
      delivery_id: payload.id,
      signature
    };
  }
}

module.exports = new WebhookDispatcher();
