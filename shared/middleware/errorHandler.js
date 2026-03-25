const { error } = require("../utils/response")
const { log } = require("../utils/logger")

function errorHandler(handler) {
    return async (event, context) => {
        try {
            return await handler(event, context)
        } catch (err) {
            log("error", "system", "errorHandler", { 
                message: err.message, 
                stack: err.stack,
                requestId: context.awsRequestId
            })

            const statusCode = err.statusCode || 500
            const message = statusCode === 500 ? "Internal Server Error" : err.message
            
            return error(message, statusCode)
        }
    }
}

module.exports = errorHandler
