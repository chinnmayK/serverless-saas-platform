const { SFNClient, StartExecutionCommand } = require("@aws-sdk/client-sfn");
const { EventBridgeClient, PutEventsCommand } = require("@aws-sdk/client-eventbridge");

const sfn = new SFNClient({ region: process.env.AWS_REGION || "us-east-1" });
const eventbridge = new EventBridgeClient({ region: process.env.AWS_REGION || "us-east-1" });

class ProvisioningOrchestrator {
    /**
     * Starts the tenant onboarding workflow
     */
    static async startProvisioning(tenantData) {
        const { tenantId, adminEmail, plan } = tenantData;

        console.log(`[Provisioning] Starting orchestration for tenant: ${tenantId}`);

        try {
            // 1. Trigger Step Function Workflow
            const sfnResult = await sfn.send(new StartExecutionCommand({
                stateMachineArn: process.env.ONBOARDING_STATE_MACHINE_ARN,
                input: JSON.stringify({
                    tenantId,
                    adminEmail,
                    plan,
                    timestamp: new Date().toISOString()
                }),
                name: `provision-${tenantId}-${Date.now()}`
            }));

            // 2. Publish initial event
            await eventbridge.send(new PutEventsCommand({
                Entries: [{
                    Source: "flowdesk.provisioning",
                    DetailType: "ProvisioningStarted",
                    Detail: JSON.stringify({
                        tenantId,
                        plan,
                        executionArn: sfnResult.executionArn
                    }),
                    EventBusName: process.env.EVENT_BUS_NAME || "flowdesk-events"
                }]
            }));

            return {
                status: "STARTED",
                executionArn: sfnResult.executionArn
            };
        } catch (err) {
            console.error(`[Provisioning] Failed to start orchestration: ${err.message}`);
            throw err;
        }
    }
}

module.exports = ProvisioningOrchestrator;
