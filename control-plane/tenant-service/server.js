// control-plane/tenant-service/server.js
require("dotenv").config({ path: require("path").resolve(__dirname, "../../.env.local") })

const express = require("express")
const { signup } = require("./service")

const app = express()
app.use(express.json())

const PORT = process.env.TENANT_SERVICE_PORT || 3003

app.post('/signup', async (req, res) => {
  try {
    console.log("BODY:", req.body);   // 👈 add this

    const result = await signup(req.body);

    res.json({ success: true, data: result });
  } catch (err) {
    console.error("ERROR:", err);     // 👈 IMPORTANT
    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
});

app.listen(PORT, () => {
  console.log(`\n[tenant-service] http://localhost:${PORT}`)
  console.log(`  POST /signup          — create tenant (no auth)`)
  console.log(`  GET  /tenants/me      — get own tenant (x-tenant-id header)`)
  console.log(`  PATCH /tenants/me     — update tenant  (x-tenant-id header)\n`)
})
