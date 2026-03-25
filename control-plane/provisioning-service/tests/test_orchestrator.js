const Module = require("module");
const originalRequire = Module.prototype.require;

// Mock AWS SDK
const mockSFN = {
    send: async (command) => {
        console.log(`[Mock SFN] Received command: ${command.constructor.name}`);
        return { executionArn: "arn:aws:states:us-east-1:123456789012:execution:onboarding:123" };
    }
};

const mockEventBridge = {
    send: async (command) => {
        console.log(`[Mock EventBridge] Received command: ${command.constructor.name}`);
        return { FailedEntryCount: 0 };
    }
};

Module.prototype.require = function (path) {
    if (path === "@aws-sdk/client-sfn") return { SFNClient: function() { return mockSFN; }, StartExecutionCommand: class { constructor(p) { this.params = p; } } };
    if (path === "@aws-sdk/client-eventbridge") return { EventBridgeClient: function() { return mockEventBridge; }, PutEventsCommand: class { constructor(p) { this.params = p; } } };
    return originalRequire.apply(this, arguments);
};

// Start Verification
async function runTests() {
    console.log("Starting Provisioning Orchestrator Verification...");

    const Orchestrator = require("../provisioningOrchestrator");

    const tenantData = {
        tenantId: "tenant_new_456",
        adminEmail: "admin@newtenant.com",
        plan: "enterprise"
    };

    console.log("\n1. Testing startProvisioning...");
    const result = await Orchestrator.startProvisioning(tenantData);
    console.log("Result:", JSON.stringify(result, null, 2));

    if (result.status === "STARTED" && result.executionArn.includes("execution:onboarding")) {
        console.log("✓ Orchestrator successfully triggered Step Function and EventBridge");
    }

    // 2. Test User Model updates
    console.log("\n2. Testing User Model Updates...");
    const UserModel = require("../../user-service/models/user");
    
    const adminUser = UserModel.formatUser("admin@flowdesk.com", "system", "SYSTEM_ADMIN");
    console.log("Admin User:", JSON.stringify(adminUser, null, 2));
    
    if (adminUser.role === "SYSTEM_ADMIN" && adminUser.is_control_plane === true) {
        console.log("✓ User Model correctly handles control plane roles");
    }

    try {
        UserModel.validateUser({ email: "test@test.com", tenant_id: "123", role: "INVALID_ROLE" });
    } catch (err) {
        console.log("✓ User Model correctly validates roles:", err.message);
    }

    console.log("\nProvisioning and Control Plane verification complete!");
}

runTests().catch(console.error);
