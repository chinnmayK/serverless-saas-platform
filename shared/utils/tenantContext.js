// shared/utils/tenantContext.js
// Central tenant context object passed between middleware layers.
// Wraps tenant extraction so all services use a consistent interface.

const { extractTenant } = require("../middleware/tenantMiddleware")

/**
 * Build a tenant context from an API Gateway v2 event.
 * Throws if the token is missing or invalid.
 *
 * @param {object} event - API Gateway v2 Lambda event
 * @returns {{ tenantId: string, userId: string, plan: string, roles: string[] }}
 */
function getTenantContext(event) {
  const { tenantId, userId, plan, roles } = extractTenant(event)

  if (!tenantId) throw new Error("tenantId missing from token claims")
  if (!userId)   throw new Error("userId missing from token claims")

  return { tenantId, userId, plan: plan || "free", roles: roles || [] }
}

/**
 * Check if the tenant context has a specific feature enabled.
 * Lightweight — does not hit DynamoDB. Use featureFlag.js for DB-backed checks.
 *
 * @param {object} ctx    - tenant context from getTenantContext()
 * @param {string} feature
 * @returns {boolean}
 */
function hasRole(ctx, role) {
  return Array.isArray(ctx.roles) && ctx.roles.includes(role)
}

/**
 * Assert that the tenantId in the context matches the resource tenantId.
 * Throws 403 if they differ — prevents cross-tenant access.
 *
 * @param {object} ctx          - tenant context
 * @param {string} resourceTenantId - tenantId from the DynamoDB record being accessed
 */
function assertSameTenant(ctx, resourceTenantId) {
  if (ctx.tenantId !== resourceTenantId) {
    const err = new Error("Forbidden: cross-tenant access denied")
    err.statusCode = 403
    throw err
  }
}

module.exports = { getTenantContext, hasRole, assertSameTenant }
