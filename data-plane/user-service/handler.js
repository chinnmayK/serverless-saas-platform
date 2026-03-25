const { extractTenant } = require("../../shared/middleware/tenantMiddleware")
const { success, error }  = require("../../shared/utils/response")
const { auditLog }        = require("../../shared/utils/auditLogger")
const service             = require("./service")

exports.handler = async (event) => {
  try {
    const { tenantId, userId, role } = extractTenant(event)
    const method = event.requestContext.http.method
    const path   = event.requestContext.http.path

    if (method === "GET" && path === "/users") {
      const users = await service.listUsers(tenantId)
      return success(users)
    }

    if (method === "POST" && path === "/users/invite") {
      // Only admins can invite users
      if (role !== "admin") return error("Only admins can invite users", 403)
      const body = JSON.parse(event.body || "{}")
      const user = await service.inviteUser(tenantId, body, userId)
      await auditLog({ tenantId, userId, action: "invite_user", resourceType: "user", resourceId: user.user_id })
      return success(user, 201)
    }

    return error("Route not found", 404)
  } catch (err) {
    if (err.message.includes("authorized") || err.message.includes("tenant_id")) {
      return error(err.message, 401)
    }
    return error(err.message, 500)
  }
}
