class UsageModel {
    /**
     * Map usage records to analytics breakdown
     * @param {Array} items - DynamoDB usage items
     * @returns {Object} { totalCalls, breakdown }
     */
    static aggregateUsage(items) {
        const breakdown = {}
        let totalCalls = 0
        
        for (const record of (items || [])) {
            const apiName = record.period_api.split("#")[1] || 'unknown'
            const count = record.count || 0
            breakdown[apiName] = (breakdown[apiName] || 0) + count
            totalCalls += count
        }
        
        return { totalCalls, breakdown }
    }

    /**
     * Format period string from Date
     * @param {Date} date 
     */
    static formatPeriod(date) {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
    }
}

module.exports = UsageModel
