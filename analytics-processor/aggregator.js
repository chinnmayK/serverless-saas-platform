class UsageAggregator {
  /**
   * Aggregates raw Kinesis events by tenant and metric type
   */
  aggregate(records) {
    const usage = {};

    records.forEach(record => {
      const { tenant_id, type, amount = 1 } = record;
      
      if (!tenant_id || !type) return;

      if (!usage[tenant_id]) usage[tenant_id] = {};
      if (!usage[tenant_id][type]) usage[tenant_id][type] = 0;

      usage[tenant_id][type] += amount;
    });

    return usage;
  }

  /**
   * Translates raw metrics into billing units
   */
  toBillingUnits(aggregated) {
    const billing = {};
    
    // Example: 1000 API calls = 1 Unit, 1GB data = 1 Unit
    const rates = {
      'api_request': 0.001,
      'storage_gb': 1,
      'compute_ms': 0.00001
    };

    Object.entries(aggregated).forEach(([tenant_id, metrics]) => {
      billing[tenant_id] = Object.entries(metrics).reduce((total, [type, val]) => {
        return total + (val * (rates[type] || 0));
      }, 0);
    });

    return billing;
  }
}

module.exports = new UsageAggregator();
