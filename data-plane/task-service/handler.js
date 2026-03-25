const { createTask } = require('./service');

async function createTaskHandler(req, res) {
  try {
    const tenantId = req.tenantId;

    const result = await createTask({
      tenantId,
      ...req.body,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
}

exports.listTasks = async (req, res) => {
  try {
    // TODO: Implement listTasks
    res.json({ success: true, data: [] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
}

module.exports = { createTask: createTaskHandler };
