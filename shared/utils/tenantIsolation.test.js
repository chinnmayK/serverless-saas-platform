const { isolateQuery, assertOwnership } = require("./tenantIsolation")
const { assertTenantKey, buildKey } = require("./s3Isolation")

/**
 * Simple test runner for isolation utilities
 */
function runTests() {
    console.log("Running Tenant Isolation Unit Tests...")

    const tenantId = "tenant-123"

    // 1. Test isolateQuery
    const queryParams = {
        KeyConditionExpression: "user_id = :uid",
        ExpressionAttributeValues: { ":uid": "user-456" }
    }
    const isolated = isolateQuery(tenantId, queryParams)
    if (isolated.KeyConditionExpression === "tenant_id = :tid AND user_id = :uid" &&
        isolated.ExpressionAttributeValues[":tid"] === tenantId) {
        console.log("✓ isolateQuery (with existing expression) passed")
    } else {
        console.error("✗ isolateQuery (with existing expression) failed", isolated)
    }

    const simpleQuery = isolateQuery(tenantId)
    if (simpleQuery.KeyConditionExpression === "tenant_id = :tid" &&
        simpleQuery.ExpressionAttributeValues[":tid"] === tenantId) {
        console.log("✓ isolateQuery (simple) passed")
    } else {
        console.error("✗ isolateQuery (simple) failed", simpleQuery)
    }

    // 2. Test assertOwnership
    try {
        assertOwnership(tenantId, { tenant_id: tenantId, data: "ok" })
        console.log("✓ assertOwnership (match) passed")
    } catch (e) {
        console.error("✗ assertOwnership (match) failed")
    }

    try {
        assertOwnership(tenantId, { tenant_id: "wrong-tenant" })
        console.error("✗ assertOwnership (mismatch) should have thrown")
    } catch (e) {
        console.log("✓ assertOwnership (mismatch) passed")
    }

    // 3. Test assertTenantKey
    try {
        assertTenantKey(tenantId, `${tenantId}/reports/daily.pdf`)
        console.log("✓ assertTenantKey (match) passed")
    } catch (e) {
        console.error("✗ assertTenantKey (match) failed")
    }

    try {
        assertTenantKey(tenantId, `other-tenant/reports/daily.pdf`)
        console.error("✗ assertTenantKey (mismatch) should have thrown")
    } catch (e) {
        console.log("✓ assertTenantKey (mismatch) passed")
    }

    // 4. Test buildKey
    const key = buildKey(tenantId, "reports", "2024", "invoice.pdf")
    if (key === `${tenantId}/reports/2024/invoice.pdf`) {
        console.log("✓ buildKey passed")
    } else {
        console.error("✗ buildKey failed", key)
    }

    console.log("Tenant Isolation tests complete!")
}

runTests()
