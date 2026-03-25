const express = require("express")
const { extractTenantFromHeaders } = require("../../shared/middleware/tenantMiddleware")
const { auditLog }        = require("../../shared/utils/auditLogger")
const service             = require("./service")

const app  = express()
const PORT = process.env.PORT || 3000

app.use(express.json())

app.get("/health", (req, res) => {
  res.status(200).json({ status: "healthy", service: "user-service" })
})

app.get("/users", async (req, res) => {
  try {
    const { tenantId } = extractTenantFromHeaders(req.headers)
    const users = await service.listUsers(tenantId)
    res.json({ success: true, data: users })
  } catch (err) {
    const code = err.message.includes("tenant_id") ? 401 : 500
    res.status(code).json({ success: false, error: err.message })
  }
})

app.post("/users/invite", async (req, res) => {
  try {
    const { tenantId, userId, role } = extractTenantFromHeaders(req.headers)
    
    if (role !== "admin") {
      return res.status(403).json({ success: false, error: "Only admins can invite users" })
    }
    
    const user = await service.inviteUser(tenantId, req.body, userId)
    await auditLog({ tenantId, userId, action: "invite_user", resourceType: "user", resourceId: user.user_id })
    
    res.status(201).json({ success: true, data: user })
  } catch (err) {
    const code = err.message.includes("tenant_id") ? 401 : 500
    res.status(code).json({ success: false, error: err.message })
  }
})

app.listen(PORT, () => {
  console.log(JSON.stringify({ event: "server_start", service: "user-service", port: PORT }))
})

module.exports = app
