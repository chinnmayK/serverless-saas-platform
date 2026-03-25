module.exports = {
    APP_NAME: "FlowDesk",
    DEFAULT_REGION: "us-east-1",
    TABLES: {
        TENANTS: "flowdesk-tenants",
        USERS: "flowdesk-users",
        USAGE: "flowdesk-usage",
        FILES: "flowdesk-files",
        TASKS: "flowdesk-tasks"
    },
    LIMITS: {
        FREE_TIER_CALLS: 1000,
        MAX_PROJECTS_PER_TENANT: {
            free: 1,
            pro: 10,
            enterprise: 100
        }
    }
}
