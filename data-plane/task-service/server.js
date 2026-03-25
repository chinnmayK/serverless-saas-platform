require('dotenv').config();
const express = require('express');
const { createTask } = require('./handler');

const app = express();
app.use(express.json());

// Add tenant middleware
const { extractTenant } = require('../../shared/middleware/tenantMiddleware');
app.use(extractTenant);

app.post('/tasks', createTask);
app.get('/tasks', (req, res) => {
  // TODO: Implement listTasks
  res.json({ success: true, data: [] });
});

const PORT = process.env.PORT || 3002;

app.listen(PORT, () => {
  console.log(`[task-service] Listening on http://localhost:${PORT}`);
});
