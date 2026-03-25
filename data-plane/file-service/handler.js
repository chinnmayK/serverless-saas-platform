const { extractTenant } = require("../../shared/middleware/tenantMiddleware")
const { success, error } = require("../../shared/utils/response")
const FileService = require("./service")

exports.handler = async (event) => {
    try {
        const { tenantId, userId } = extractTenant(event)
        const method = event.requestContext.http.method
        const path = event.requestContext.http.path

        // POST /files/upload — generate pre-signed upload URL
        if (method === "POST" && path === "/files/upload") {
            const body = JSON.parse(event.body || "{}")
            const result = await FileService.generateUploadUrl(tenantId, userId, body)
            return success(result)
        }

        // GET /files — list all files for tenant
        if (method === "GET" && path === "/files") {
            const files = await FileService.listFiles(tenantId)
            return success(files)
        }

        // GET /files/{fileId}/download — generate pre-signed download URL
        if (method === "GET" && path.includes("/download")) {
            const fileId = event.pathParameters?.fileId
            const result = await FileService.generateDownloadUrl(tenantId, userId, fileId)
            return success(result)
        }

        return error("Route not found", 404)
    } catch (err) {
        if (err.message.includes("authorized") || err.message.includes("tenant_id")) {
            return error(err.message, 401)
        }
        if (err.message.includes("Access denied")) {
            return error(err.message, 403)
        }
        if (err.message.includes("Quota exceeded") || err.message.includes("File not found")) {
            return error(err.message, err.message.includes("Quota") ? 429 : 404)
        }
        console.error(JSON.stringify({ service: "file-service", error: err.message }))
        return error(err.message, 500)
    }
}