# No content defined yet

output "aws_cloudwatch_event_bus_flowdesk" { value = aws_cloudwatch_event_bus.flowdesk }
output "aws_cloudwatch_event_rule_webhook_rule" { value = aws_cloudwatch_event_rule.webhook_rule }
output "aws_cloudwatch_event_target_webhook_lambda" { value = aws_cloudwatch_event_target.webhook_lambda }
output "aws_cloudwatch_event_rule_audit_rule" { value = aws_cloudwatch_event_rule.audit_rule }
output "aws_cloudwatch_event_target_audit_firehose" { value = aws_cloudwatch_event_target.audit_firehose }
