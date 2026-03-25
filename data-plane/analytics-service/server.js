const express = require("express")
const { extractTenantFromHeaders } = require("../../shared/middleware/tenantMiddleware")
const { hasFeature }      = require("../../shared/utils/featureFlag")
const AnalyticsService = require("./service")

const app  = express()
const PORT = process.env.PORT || 3000

app.use(express.json())

app.get("/health", (req, res) => {
  res.status(200).json({ status: "healthy", service: "analytics-service" })
})

// Middleware for license gate
const checkLicense = async (req, res, next) => {
  try {
    const { tenantId } = extractTenantFromHeaders(req.headers)
    if (!(await hasFeature(tenantId, "analytics_dashboard"))) {
      return res.status(403).json({ success: false, error: "Analytics is not available on your current plan. Upgrade to Pro." })
    }
    next()
  } catch (err) {
    res.status(401).json({ success: false, error: err.message })
  }
}

app.get("/analytics/summary", checkLicense, async (req, res) => {
  try {
    const { tenantId } = extractTenantFromHeaders(req.headers)
    const month = req.query.month
    const summary = await AnalyticsService.getTenantSummary(tenantId, month)
    res.json({ success: true, data: summary })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// Legacy /analytics endpoint for backward compatibility (maps to summary)
app.get("/analytics", checkLicense, async (req, res) => {
  try {
    const { tenantId } = extractTenantFromHeaders(req.headers)
    const month = req.query.month
    const summary = await AnalyticsService.getTenantSummary(tenantId, month)
    res.json({ success: true, data: summary })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

app.get("/analytics/usage", checkLicense, async (req, res) => {
  try {
    const { tenantId } = extractTenantFromHeaders(req.headers)
    const usage = await AnalyticsService.getTenantApiUsage(tenantId, req.query.month)
    res.json({ success: true, data: usage })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

app.get("/analytics/storage", checkLicense, async (req, res) => {
  try {
    const { tenantId } = extractTenantFromHeaders(req.headers)
    const storage = await AnalyticsService.getTenantStorageUsage(tenantId)
    res.json({ success: true, data: storage })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

app.listen(PORT, () => {
  console.log(JSON.stringify({ event: "server_start", service: "analytics-service", port: PORT }))
})

module.exports = app
