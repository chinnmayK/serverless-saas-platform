const { error } = require("../utils/response")

function validate(schema) {
    return (handler) => {
        return async (event, context) => {
            try {
                const body = JSON.parse(event.body || "{}")
                // Simple validation logic — could use Joi/Zod if available
                for (const field of schema.required || []) {
                    if (body[field] === undefined) {
                        return error(`Missing required field: ${field}`, 400)
                    }
                }
                return await handler(event, context)
            } catch (err) {
                return error("Invalid JSON body", 400)
            }
        }
    }
}

module.exports = validate
