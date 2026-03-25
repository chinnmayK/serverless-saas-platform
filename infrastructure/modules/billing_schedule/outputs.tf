# No content defined yet

output "aws_cloudwatch_event_rule_monthly_billing" { value = aws_cloudwatch_event_rule.monthly_billing }
output "aws_cloudwatch_event_target_billing_lambda" { value = aws_cloudwatch_event_target.billing_lambda }
output "aws_lambda_permission_allow_eventbridge" { value = aws_lambda_permission.allow_eventbridge }
