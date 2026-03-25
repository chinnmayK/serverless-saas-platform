class TenantModel {
    static validateTenant(tenant) {
        const required = ['tenant_id', 'name', 'plan', 'status']
        for (const field of required) {
            if (!tenant[field]) {
                throw new Error(`Missing required field: ${field}`)
            }
        }
        return true
    }

    static formatTenant(name, plan, adminEmail) {
        return {
            name,
            plan,
            adminEmail,
            status: 'provisioning',
            createdAt: new Date().toISOString()
        }
    }
}

module.exports = TenantModel
