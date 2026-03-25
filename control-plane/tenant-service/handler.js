// control-plane/tenant-service/handler.js
const { extractTenant } = require("../../shared/middleware/tenantMiddleware")
const { success, error } = require("../../shared/utils/response")
const { log } = require("../../shared/utils/logger")
const service = require("./service")

exports.handler = async (event) => {
  const method = event.requestContext?.http?.method || event.httpMethod
  const path   = event.requestContext?.http?.path   || event.path

  log("info", "tenant-service", "handler", { method, path })

  try {
    // ── PUBLIC: no auth ──────────────────────────────────────────────────────
    if (method === "POST" && path === "/signup") {
      const body = JSON.parse(event.body || "{}")
      const result = await service.createTenant(body)
      return success(result, 201)
    }

    // ── AUTHENTICATED ────────────────────────────────────────────────────────
    let ctx
    try { ctx = extractTenant(event) }
    catch (e) { return error(e.message, 401) }

    if (method === "GET" && path === "/tenants/me") {
      const tenant = await service.getTenant(ctx.tenantId)
      return tenant ? success(tenant) : error("Not found", 404)
    }

    if (method === "PATCH" && path === "/tenants/me") {
      const body = JSON.parse(event.body || "{}")
      const updated = await service.updateTenant(ctx.tenantId, body)
      return success(updated)
    }

    return error("Route not found", 404)
  } catch (err) {
    log("error", "tenant-service", "handler", { message: err.message })
    return error("Internal server error", 500)
  }
}
