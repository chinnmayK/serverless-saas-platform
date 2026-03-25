/**
 * Utility for building Athena SQL queries for tenant analytics dashboards
 */
class AthenaQueryBuilder {
    constructor() {
        this.database = 'flowdesk_analytics';
        this.table = 'analytics_events';
    }

    /**
     * Builds a query for a specific metric over a time range
     * @param {string} tenantId - The tenant's ID
     * @param {string} metricType - e.g., 'api_request', 'storage_usage'
     * @param {object} options - { days: 30, startDate: '2026-01-01' }
     */
    buildMetricQuery(tenantId, metricType, options = {}) {
        const { days = 7, startDate } = options;
        
        let query = `
            SELECT 
                type,
                SUM(amount) as total_usage,
                count(*) as event_count,
                date_format(from_iso8601_timestamp(timestamp), '%Y-%m-%d') as usage_date
            FROM "${this.database}"."${this.table}"
            WHERE tenant_id = '${tenantId}'
              AND type = '${metricType}'
        `;

        if (startDate) {
            query += ` AND timestamp >= '${startDate}'`;
        } else {
            query += ` AND from_iso8601_timestamp(timestamp) >= current_timestamp - interval '${days}' day`;
        }

        query += ` GROUP BY type, date_format(from_iso8601_timestamp(timestamp), '%Y-%m-%d')`;
        query += ` ORDER BY usage_date ASC`;

        return query.trim();
    }

    /**
     * Builds a summary dashboard query for a tenant
     * @param {string} tenantId - The tenant's ID
     */
    buildDashboardQuery(tenantId) {
        return `
            SELECT 
                type,
                SUM(amount) as total_usage,
                COUNT(*) as occurrence_count
            FROM "${this.database}"."${this.table}"
            WHERE tenant_id = '${tenantId}'
              AND from_iso8601_timestamp(timestamp) >= current_date - interval '1' month
            GROUP BY type
            ORDER BY total_usage DESC
        `.trim();
    }
}

module.exports = new AthenaQueryBuilder();
