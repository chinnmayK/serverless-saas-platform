module.exports = {
    PLANS: {
        free: { base: 0, overagePerCall: 0 },
        pro: { base: 49, overagePerCall: 0.001 },
        enterprise: { base: 199, overagePerCall: 0 }
    },
    TABLES: {
        TENANTS: process.env.TENANTS_TABLE || "flowdesk-tenants",
        USAGE: process.env.USAGE_TABLE || "flowdesk-usage"
    },
    S3: {
        BUCKET: process.env.FILES_BUCKET
    },
    REGION: process.env.AWS_REGION || "us-east-1"
}
