// control-plane/billing-service/server.js
// Local Express wrapper — NOT used in Lambda production
require("dotenv").config({ path: "../../.env.local" })

const express = require("express")
const { handler } = require("./billing")

const app = express()
app.use(express.json())

const PORT = process.env.PORT || 3005

app.post("/billing/:action", async (req, res) => {
  const event = {
    action: req.params.action,
    tenantId: req.body.tenantId,
    ...req.body,
  }

  try {
    const result = await handler(event)
    res.status(result.statusCode || 200).json(JSON.parse(result.body || "{}"))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "healthy", service: "billing-service" })
})

app.listen(PORT, () => {
  console.log(`[billing-service] Listening on http://localhost:${PORT}`)
})
