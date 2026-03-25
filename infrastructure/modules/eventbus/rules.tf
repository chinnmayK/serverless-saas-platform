# Hourly trigger for tenant jobs
resource "aws_cloudwatch_event_rule" "tenant_hourly" {
  name                = "flowdesk-tenant-hourly-jobs"
  description         = "Triggers hourly background tasks for all tenants"
  schedule_expression = "cron(0 * * * ? *)" # Every hour at minute 0
  state               = "ENABLED"
}

resource "aws_cloudwatch_event_target" "tenant_hourly_target" {
  rule      = aws_cloudwatch_event_rule.tenant_hourly.name
  target_id = "tenant-job-worker-hourly"
  arn       = var.module_billing_service.tenant_job_worker_arn

  input = jsonencode({
    jobType = "hourly_sync"
  })
}

# Daily trigger for tenant jobs
resource "aws_cloudwatch_event_rule" "tenant_daily" {
  name                = "flowdesk-tenant-daily-jobs"
  description         = "Triggers daily background tasks (like billing) for all tenants"
  schedule_expression = "cron(0 0 * * ? *)" # Every day at midnight UTC
  state               = "ENABLED"
}

resource "aws_cloudwatch_event_target" "tenant_daily_target" {
  rule      = aws_cloudwatch_event_rule.tenant_daily.name
  target_id = "tenant-job-worker-daily"
  arn       = var.module_billing_service.tenant_job_worker_arn

  input = jsonencode({
    jobType = "daily_billing_prep"
  })
}

# Permission for EventBridge to invoke the worker Lambda
resource "aws_lambda_permission" "allow_eventbridge_hourly" {
  statement_id  = "AllowExecutionFromEventBridgeHourly"
  action        = "lambda:InvokeFunction"
  function_name = var.module_billing_service.tenant_job_worker_name
  principal     = "events.amazonaws.com"
  source_arn    = aws_cloudwatch_event_rule.tenant_hourly.arn
}

resource "aws_lambda_permission" "allow_eventbridge_daily" {
  statement_id  = "AllowExecutionFromEventBridgeDaily"
  action        = "lambda:InvokeFunction"
  function_name = var.module_billing_service.tenant_job_worker_name
  principal     = "events.amazonaws.com"
  source_arn    = aws_cloudwatch_event_rule.tenant_daily.arn
}
