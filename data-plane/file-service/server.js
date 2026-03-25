const express = require("express")
const { extractTenantFromHeaders } = require("../../shared/middleware/tenantMiddleware")
const FileService = require("./service")

const app = express()
const PORT = process.env.PORT || 3001

app.use(express.json())

app.get("/health", (req, res) => {
    res.status(200).json({ status: "healthy", service: "file-service" })
})

app.post("/files/upload", async (req, res) => {
    try {
        const { tenantId, userId } = extractTenantFromHeaders(req.headers)
        const result = await FileService.generateUploadUrl(tenantId, userId, req.body)
        res.json({ success: true, data: result })
    } catch (err) {
        let code = 500
        if (err.message.includes("tenant_id")) code = 401
        if (err.message.includes("Quota exceeded")) code = 429
        if (err.message.includes("filename and contentType required")) code = 400
        res.status(code).json({ success: false, error: err.message })
    }
})

app.get("/files", async (req, res) => {
    try {
        const { tenantId } = extractTenantFromHeaders(req.headers)
        const files = await FileService.listFiles(tenantId)
        res.json({ success: true, data: files })
    } catch (err) {
        const code = err.message.includes("tenant_id") ? 401 : 500
        res.status(code).json({ success: false, error: err.message })
    }
})

app.get("/files/:fileId/download", async (req, res) => {
    try {
        const { tenantId, userId } = extractTenantFromHeaders(req.headers)
        const { fileId } = req.params
        const result = await FileService.generateDownloadUrl(tenantId, userId, fileId)
        res.json({ success: true, data: result })
    } catch (err) {
        let code = 500
        if (err.message.includes("tenant_id")) code = 401
        if (err.message.includes("Access denied")) code = 403
        if (err.message.includes("File not found")) code = 404
        res.status(code).json({ success: false, error: err.message })
    }
})

app.listen(PORT, () => {
    console.log(JSON.stringify({ event: "server_start", service: "file-service", port: PORT }))
})

module.exports = app
