const AuditModel = require('./models/audit');

class AuditLogger {
  constructor() {
    this.logs = []; // In a real app, this would write to DynamoDB or Kinesis
  }

  async log(entry) {
    try {
      AuditModel.validate(entry);
      const formatted = AuditModel.format(entry);
      
      console.log(`[Audit] ${formatted.action} by ${formatted.actor_id} for tenant ${formatted.tenant_id}`);
      
      // Stream to Kinesis Firehose (async, don't block)
      const AuditStreamer = require('./streamer');
      AuditStreamer.stream(entry).catch(err => {
        console.error(`[Audit] Background streaming failed: ${err.message}`);
      });
      
      this.logs.push(formatted);
      return formatted;
    } catch (err) {
      console.error(`[Audit] Failed to log audit event: ${err.message}`);
      throw err;
    }
  }

  async getTenantLogs(tenantId, limit = 50) {
    return this.logs
      .filter(l => l.tenant_id === tenantId)
      .slice(0, limit);
  }
}

module.exports = new AuditLogger();
