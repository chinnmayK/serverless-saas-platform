# Alarm: Lambda error rate > 1%
resource "aws_cloudwatch_metric_alarm" "lambda_errors" {
  alarm_name          = "flowdesk-lambda-errors-${var.environment}"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 2
  metric_name         = "Errors"
  namespace           = "AWS/Lambda"
  period              = 300
  statistic           = "Sum"
  threshold           = 10
  alarm_description   = "Lambda error rate too high"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}

# Alarm: API Gateway 5xx errors
resource "aws_cloudwatch_metric_alarm" "api_5xx" {
  alarm_name          = "flowdesk-api-5xx-${var.environment}"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 1
  metric_name         = "5XXError"
  namespace           = "AWS/ApiGateway"
  period              = 60
  statistic           = "Sum"
  threshold           = 5
  alarm_actions       = [aws_sns_topic.alerts.arn]
}

resource "aws_sns_topic" "alerts" {
  name = "flowdesk-alerts-${var.environment}"
}

# Log group retention for all services
resource "aws_cloudwatch_log_group" "services" {
  for_each          = toset(["tenant-service", "task-service", "file-service", "billing-service"])
  name              = "/aws/lambda/flowdesk-${each.key}-${var.environment}"
  retention_in_days = 30
}
