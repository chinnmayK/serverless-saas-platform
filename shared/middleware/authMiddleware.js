const { extractTenant } = require("./tenantMiddleware")
const { error } = require("../utils/response")

/**
 * Higher-order function to wrap handlers with authentication logic
 */
function withAuth(handler) {
    return async (event, context) => {
        try {
            const context = extractTenant(event)
            event.tenantContext = context
            return await handler(event, context)
        } catch (err) {
            return error(err.message, 401)
        }
    }
}

module.exports = { withAuth }
