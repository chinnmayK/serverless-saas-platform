class UserModel {
    static validateInvitation(data) {
        const { email, role } = data
        if (!email) {
            throw new Error("Email is required for invitation")
        }
        const validRoles = ['admin', 'user', 'viewer']
        if (role && !validRoles.includes(role)) {
            throw new Error(`Invalid role: ${role}`)
        }
        return true
    }

    static formatInvitation(tenantId, inviterId, data) {
        return {
            tenant_id: tenantId,
            email: data.email,
            role: data.role || 'user',
            invited_by: inviterId,
            status: 'invited',
            invited_at: new Date().toISOString()
        }
    }
}

module.exports = UserModel
