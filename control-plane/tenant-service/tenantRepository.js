const TenantRepository = require("../../shared/utils/tenantRepository")

class LocalTenantRepository extends TenantRepository {
    constructor() {
        super("flowdesk-tenants")
    }

    async findByEmail(email) {
        const items = await this.list("GLOBAL", {
            IndexName: "email-index",
            KeyConditionExpression: "email = :e",
            ExpressionAttributeValues: { ":e": email }
        })
        return items[0]
    }
}

module.exports = new LocalTenantRepository()
