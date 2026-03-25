class FeatureModel {
    static validateFlag(flag) {
        const required = ['name', 'enabled', 'tenantId']
        for (const field of required) {
            if (flag[field] === undefined) {
                throw new Error(`Missing required field: ${field}`)
            }
        }
        return true
    }

    static formatFlag(name, enabled, tenantId, criteria = {}) {
        return {
            name,
            enabled,
            tenantId,
            criteria,
            updatedAt: new Date().toISOString()
        }
    }
}

module.exports = FeatureModel
