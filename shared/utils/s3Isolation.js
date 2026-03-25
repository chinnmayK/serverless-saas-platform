/**
 * Enforce tenant_id prefix on all S3 keys.
 * A file at "tenant_123/invoices/file.pdf" can NEVER be accessed
 * by requests from tenant_456 because the tenant middleware
 * injects tenantId and this function verifies the key prefix.
 */
function assertTenantKey(tenantId, s3Key) {
    if (!s3Key.startsWith(`${tenantId}/`)) {
        throw new Error(`Access denied: key ${s3Key} does not belong to ${tenantId}`)
    }
}

function buildKey(tenantId, ...parts) {
    return [tenantId, ...parts].join("/")
}

module.exports = { assertTenantKey, buildKey }