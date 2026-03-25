const { success, error } = require("../../shared/utils/response")
const service            = require("./service")

exports.handler = async (event) => {
  try {
    // This handler is called by Step Functions, not API Gateway
    // So event structure is different — it's the Step Functions input directly
    const { tenantId, adminEmail, name } = event

    if (!tenantId || !adminEmail) {
      throw new Error("tenantId and adminEmail are required")
    }

    const user = await service.createAdminUser(tenantId, adminEmail, name || adminEmail)
    return { success: true, user }
  } catch (err) {
    console.error(JSON.stringify({ service: "user-service", error: err.message }))
    throw err  // Re-throw so Step Functions marks this step as failed and can retry
  }
}
