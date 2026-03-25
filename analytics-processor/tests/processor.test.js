const aggregator = require('../aggregator');
const processor = require('../processor');

describe('Analytics Processor Suite', () => {
  const mockRecords = [
    { tenant_id: 't1', type: 'api_request', amount: 100 },
    { tenant_id: 't1', type: 'api_request', amount: 50 },
    { tenant_id: 't2', type: 'storage_gb', amount: 5 },
    { tenant_id: 't1', type: 'compute_ms', amount: 10000 }
  ];

  describe('UsageAggregator', () => {
    it('should aggregate records by tenant and type', () => {
      const result = aggregator.aggregate(mockRecords);
      expect(result.t1.api_request).toBe(150);
      expect(result.t2.storage_gb).toBe(5);
    });

    it('should calculate billing units correctly', () => {
      const aggregated = {
        t1: { api_request: 1000, storage_gb: 10 }
      };
      const result = aggregator.toBillingUnits(aggregated);
      // api_request rate is 0.001 -> 1000 * 0.001 = 1
      // storage_gb rate is 1 -> 10 * 1 = 10
      // Total = 11
      expect(result.t1).toBe(11);
    });
  });

  describe('Processor (Lambda Handler)', () => {
    it('should process kinesis event correctly', async () => {
      const kinesisEvent = {
        Records: mockRecords.map(r => ({
          kinesis: {
            data: Buffer.from(JSON.stringify(r)).toString('base64')
          }
        }))
      };

      const result = await processor.handler(kinesisEvent);
      expect(result.processed).toBe(4);
      expect(result.tenants).toBe(2);
      expect(result.billingUnits.t2).toBe(5);
    });
  });
});
