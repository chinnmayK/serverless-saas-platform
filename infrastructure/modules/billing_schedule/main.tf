resource "aws_cloudwatch_event_rule" "monthly_billing" {
  name                = "flowdesk-monthly-billing"
  schedule_expression = "cron(0 0 1 * ? *)" # 1st of every month at midnight
  description         = "Trigger monthly billing calculation for all tenants"
}

resource "aws_cloudwatch_event_target" "billing_lambda" {
  rule      = aws_cloudwatch_event_rule.monthly_billing.name
  target_id = "billing-lambda"
  arn       = var.module_billing_service.function_arn
}

resource "aws_lambda_permission" "allow_eventbridge" {
  statement_id  = "AllowEventBridgeBilling"
  action        = "lambda:InvokeFunction"
  function_name = var.module_billing_service.function_name
  principal     = "events.amazonaws.com"
  source_arn    = aws_cloudwatch_event_rule.monthly_billing.arn
}
