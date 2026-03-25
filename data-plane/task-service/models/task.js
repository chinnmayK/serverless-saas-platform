class TaskModel {
    static validateTask(task) {
        if (!task.title) {
            throw new Error("Task title is required")
        }
        return true
    }

    static validateStatus(status) {
        const validStatuses = ['todo', 'in-progress', 'done']
        if (!validStatuses.includes(status)) {
            throw new Error(`Invalid status: ${status}`)
        }
        return true
    }

    static formatTask(tenantId, userId, taskId, body) {
        return {
            tenant_id: tenantId,
            task_id: taskId,
            title: body.title,
            description: body.description || "",
            status: "todo",
            created_by: userId,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        }
    }
}

module.exports = TaskModel
