const FileService = require("./service");
const TenantContext = require("../../shared/utils/tenantContext");
const { getUsage } = require("../../shared/utils/usageMeter");

// Manual mock for dependencies that require real AWS credentials or table setup
const db = require("../../shared/utils/dynamodb");
// db.send = async () => ({ Items: [] }); // Simple mock

async function manualVerification() {
    process.env.AWS_REGION = "us-east-1";
    process.env.FILES_BUCKET = "test-bucket";

    console.log("Manual verification of FileService logic...");

    // Mocking usageMeter to test quota
    const usageMeter = require("../../shared/utils/usageMeter");
    const originalGetUsage = usageMeter.getUsage;
    usageMeter.getUsage = async (tid, api) => {
        if (tid === "over-quota") return 100; // QUOTA_LIMIT is 100 in service.js
        return 10;
    };

    try {
        await FileService.checkQuota("under-quota");
        console.log("✓ Under quota check passed");
    } catch (e) {
        console.error("✗ Under quota check failed:", e.message);
    }

    try {
        await FileService.checkQuota("over-quota");
        console.error("✗ Over quota check should have failed");
    } catch (e) {
        console.log("✓ Over quota check failed as expected:", e.message);
    }

    console.log("Manual verification complete!");
    // Restore
    usageMeter.getUsage = originalGetUsage;
}

manualVerification().catch(console.error);
