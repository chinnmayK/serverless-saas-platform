const { extractTenant } = require("../../shared/middleware/tenantMiddleware")
const { success, error }  = require("../../shared/utils/response")
const { hasFeature }      = require("../../shared/utils/featureFlag")
const AnalyticsService = require("./service")
const UsageModel = require("./models/usage")

exports.handler = async (event) => {
  try {
    const { tenantId } = extractTenant(event)
    const method = event.requestContext.http.method
    const path = event.requestContext.http.path

    // Gate: only pro and enterprise tenants have analytics
    if (!(await hasFeature(tenantId, "analytics_dashboard"))) {
      return error("Analytics is not available on your current plan. Upgrade to Pro.", 403)
    }

    // Default current usage summary
    if (method === "GET" && (path === "/analytics" || path === "/analytics/summary")) {
      const month = event.queryStringParameters?.month || UsageModel.formatPeriod(new Date())
      const summary = await AnalyticsService.getTenantSummary(tenantId, month)
      return success(summary)
    }

    // Direct usage lookup
    if (method === "GET" && path === "/analytics/usage") {
      const month = event.queryStringParameters?.month
      const usage = await AnalyticsService.getTenantApiUsage(tenantId, month)
      return success(usage)
    }

    // Direct storage lookup
    if (method === "GET" && path === "/analytics/storage") {
      const storage = await AnalyticsService.getTenantStorageUsage(tenantId)
      return success(storage)
    }

    return error("Route not found", 404)
  } catch (err) {
    if (err.message.includes("authorized") || err.message.includes("tenant_id")) {
      return error(err.message, 401)
    }
    console.error(JSON.stringify({ service: "analytics-service", error: err.message }))
    return error(err.message, 500)
  }
}