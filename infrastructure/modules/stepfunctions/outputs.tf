output "onboarding_state_machine_arn" {
  value = aws_sfn_state_machine.tenant_onboarding.arn
}

output "billing_state_machine_arn" {
  value = length(aws_sfn_state_machine.billing_cycle) > 0 ? aws_sfn_state_machine.billing_cycle[0].arn : null
}

output "aws_sfn_state_machine_tenant_onboarding" { value = aws_sfn_state_machine.tenant_onboarding }
output "aws_iam_role_sfn_role" { value = aws_iam_role.sfn_role }
output "aws_iam_role_policy_sfn_policy" { value = aws_iam_role_policy.sfn_policy }
