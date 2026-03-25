resource "aws_cloudwatch_event_rule" "nightly_job" {
  name                = "flowdesk-nightly-job"
  schedule_expression = "cron(0 2 * * ? *)" # 2 AM UTC every night
}

resource "aws_cloudwatch_event_target" "job_lambda" {
  rule      = aws_cloudwatch_event_rule.nightly_job.name
  target_id = "background-jobs"
  arn       = var.module_background_jobs.function_arn
  input     = jsonencode({ jobType = "daily_digest" })
}
