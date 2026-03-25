/**
 * Cognito Pre-Token Generation Lambda Trigger.
 * Cognito calls this before issuing every JWT.
 * Injects custom:tenant_id, custom:plan, and custom:roles
 * into token claims so all downstream services can read them.
 */
exports.handler = async (event) => {
  const { userAttributes } = event.request

  event.response = {
    claimsOverrideDetails: {
      claimsToAddOrOverride: {
        "custom:tenant_id": userAttributes["custom:tenant_id"] || "",
        "custom:plan":      userAttributes["custom:plan"]      || "free",
        "custom:roles":     userAttributes["custom:roles"]     || "member",
      },
    },
  }

  return event
}