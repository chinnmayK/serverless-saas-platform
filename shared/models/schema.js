/**
 * Shared schemas for FlowDesk entities.
 * Can be used for validation or documentation.
 */
const schemas = {
    tenant: {
        type: 'object',
        required: ['name', 'adminEmail'],
        properties: {
            name: { type: 'string', minLength: 3 },
            adminEmail: { type: 'string', format: 'email' },
            plan: { enum: ['free', 'pro', 'enterprise'] }
        }
    },
    user: {
        type: 'object',
        required: ['email', 'role'],
        properties: {
            email: { type: 'string', format: 'email' },
            role: { enum: ['admin', 'user', 'viewer'] }
        }
    }
}

module.exports = schemas
