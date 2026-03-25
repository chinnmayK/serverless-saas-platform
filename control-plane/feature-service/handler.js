const { success, error } = require("../../shared/utils/response")
const service            = require("./service")

exports.handler = async (event) => {
  try {
    const method = event.requestContext.http.method
    const path   = event.requestContext.http.path
    const body   = JSON.parse(event.body || "{}")

    // POST /admin/features — enable a feature for a tenant
    if (method === "POST" && path === "/admin/features") {
      const { tenantId, featureName, config } = body
      if (!tenantId || !featureName) return error("tenantId and featureName required", 400)
      const result = await service.enableFeature(tenantId, featureName, config)
      return success(result)
    }

    // DELETE /admin/features — disable a feature for a tenant
    if (method === "DELETE" && path === "/admin/features") {
      const { tenantId, featureName } = body
      const result = await service.disableFeature(tenantId, featureName)
      return success(result)
    }

    // GET /admin/features?tenantId=xxx — list features for a tenant
    if (method === "GET" && path === "/admin/features") {
      const tenantId = event.queryStringParameters?.tenantId
      if (!tenantId) return error("tenantId query param required", 400)
      const features = await service.getFeatures(tenantId)
      return success(features)
    }

    // POST /admin/features/provision — enable all plan defaults for a tenant
    if (method === "POST" && path === "/admin/features/provision") {
      const { tenantId, plan } = body
      await service.enablePlanFeatures(tenantId, plan)
      return success({ tenantId, plan, status: "provisioned" })
    }

    return error("Route not found", 404)
  } catch (err) {
    return error(err.message, 500)
  }
}
