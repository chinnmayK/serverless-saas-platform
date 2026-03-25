const aggregator = require('./aggregator');

/**
 * AWS Lambda handler for Kinesis Data Stream
 */
exports.handler = async (event) => {
  console.log(`[Analytics] Processing ${event.Records.length} records`);

  const records = event.Records.map(record => {
    try {
      // Kinesis data is base64 encoded
      const payload = Buffer.from(record.kinesis.data, 'base64').toString('utf-8');
      return JSON.parse(payload);
    } catch (err) {
      console.error('[Analytics] Failed to parse record:', err.message);
      return null;
    }
  }).filter(r => r !== null);

  const aggregated = aggregator.aggregate(records);
  const billing = aggregator.toBillingUnits(aggregated);

  console.log('[Analytics] Aggregation complete:', JSON.stringify(aggregated));

  // In a real implementation:
  // 1. Write aggregated data to DynamoDB for dashboarding
  // 2. Publish summary events to EventBridge for billing service
  // await dynamodb.batchWrite(...);
  
  return {
    processed: records.length,
    tenants: Object.keys(aggregated).length,
    billingUnits: billing
  };
};
