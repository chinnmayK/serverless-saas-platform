class UserModel {
    static ROLES = {
        SYSTEM_ADMIN: 'SYSTEM_ADMIN',    // FlowDesk superuser
        TENANT_ADMIN: 'TENANT_ADMIN',    // Customer admin
        SUPPORT_STAFF: 'SUPPORT_STAFF',  // FlowDesk support
        USER: 'USER'                     // Regular customer user
    }

    static validateUser(user) {
        const required = ['email', 'tenant_id', 'role']
        for (const field of required) {
            if (!user[field]) {
                throw new Error(`Missing required field: ${field}`)
            }
        }
        
        const validRoles = Object.values(this.ROLES)
        if (!validRoles.includes(user.role)) {
            throw new Error(`Invalid role: ${user.role}`)
        }
        return true
    }

    static formatUser(email, tenantId, role = 'USER', name = '') {
        return {
            email,
            tenant_id: tenantId,
            role: role.toUpperCase(),
            name,
            status: 'active',
            is_control_plane: [this.ROLES.SYSTEM_ADMIN, this.ROLES.SUPPORT_STAFF].includes(role.toUpperCase()),
            created_at: new Date().toISOString()
        }
    }
}

module.exports = UserModel
