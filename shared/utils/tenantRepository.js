const { QueryCommand, PutCommand, GetCommand, DeleteCommand } = require("@aws-sdk/lib-dynamodb")
const db = require("./dynamodb")

class TenantRepository {
    constructor(tableName) {
        this.tableName = tableName
    }

    // All list operations MUST use this — never raw Scan across tenants
    async list(tenantId, options = {}) {
        const params = {
            TableName: this.tableName,
            KeyConditionExpression: "tenant_id = :tid",
            ExpressionAttributeValues: { ":tid": tenantId },
            ...options
        }
        const { Items } = await db.send(new QueryCommand(params))
        return Items
    }

    async put(tenantId, item) {
        return db.send(new PutCommand({
            TableName: this.tableName,
            Item: { ...item, tenant_id: tenantId }
        }))
    }

    async get(tenantId, sortKey, sortKeyName = "id") {
        const { Item } = await db.send(new GetCommand({
            TableName: this.tableName,
            Key: { tenant_id: tenantId, [sortKeyName]: sortKey }
        }))
        return Item
    }

    async delete(tenantId, sortKey, sortKeyName = "id") {
        return db.send(new DeleteCommand({
            TableName: this.tableName,
            Key: { tenant_id: tenantId, [sortKeyName]: sortKey }
        }))
    }
}

module.exports = TenantRepository