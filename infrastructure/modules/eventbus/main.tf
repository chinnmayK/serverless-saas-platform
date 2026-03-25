resource "aws_cloudwatch_event_bus" "flowdesk" {
  name = "flowdesk-events"
}

# Route all flowdesk events to webhook dispatcher
resource "aws_cloudwatch_event_rule" "webhook_rule" {
  name           = "flowdesk-webhook-dispatcher"
  event_bus_name = aws_cloudwatch_event_bus.flowdesk.name

  event_pattern = jsonencode({
    source = [{ prefix = "flowdesk." }]
  })
}

resource "aws_cloudwatch_event_target" "webhook_lambda" {
  rule           = aws_cloudwatch_event_rule.webhook_rule.name
  event_bus_name = aws_cloudwatch_event_bus.flowdesk.name
  target_id      = "webhook-dispatcher"
  arn            = var.module_webhook_dispatcher.function_arn
}

# Route audit logs to Kinesis Firehose
resource "aws_cloudwatch_event_rule" "audit_rule" {
  name           = "flowdesk-audit-logs"
  event_bus_name = aws_cloudwatch_event_bus.flowdesk.name

  event_pattern = jsonencode({
    source = ["flowdesk.audit"]
  })
}

resource "aws_cloudwatch_event_target" "audit_firehose" {
  rule           = aws_cloudwatch_event_rule.audit_rule.name
  event_bus_name = aws_cloudwatch_event_bus.flowdesk.name
  target_id      = "audit-firehose"
  arn            = var.aws_kinesis_firehose_delivery_stream_audit_logs.arn
  role_arn       = var.aws_iam_role_eventbridge_firehose_role.arn
}
