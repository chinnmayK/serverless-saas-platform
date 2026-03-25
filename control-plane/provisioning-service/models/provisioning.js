class ProvisioningModel {
    static validateOnboarding(data) {
        const required = ['tenantId', 'name', 'adminEmail']
        for (const field of required) {
            if (!data[field]) {
                throw new Error(`Missing required field: ${field}`)
            }
        }
        return true
    }

    static formatProvisioningState(tenantId, status = 'started') {
        return {
            tenantId,
            status,
            resources: [],
            updatedAt: new Date().toISOString()
        }
    }
}

module.exports = ProvisioningModel
