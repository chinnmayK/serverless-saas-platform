/**
 * Enhances database queries with tenant isolation filters
 */
function isolateQuery(tenantId, params = {}) {
    return {
        ...params,
        KeyConditionExpression: `tenant_id = :tid${params.KeyConditionExpression ? ` AND ${params.KeyConditionExpression}` : ''}`,
        ExpressionAttributeValues: {
            ...params.ExpressionAttributeValues,
            ":tid": tenantId
        }
    }
}

/**
 * Validates that an object belongs to the tenant
 */
function assertOwnership(tenantId, object) {
    if (object.tenant_id !== tenantId) {
        throw new Error("Access Denied: Object does not belong to your tenant")
    }
    return true
}

module.exports = { isolateQuery, assertOwnership }
