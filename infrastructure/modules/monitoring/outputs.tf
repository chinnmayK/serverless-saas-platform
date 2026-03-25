# No content defined yet

output "aws_cloudwatch_metric_alarm_lambda_errors" { value = aws_cloudwatch_metric_alarm.lambda_errors }
output "aws_cloudwatch_metric_alarm_api_5xx" { value = aws_cloudwatch_metric_alarm.api_5xx }
output "aws_sns_topic_alerts" { value = aws_sns_topic.alerts }
output "aws_cloudwatch_log_group_services" { value = aws_cloudwatch_log_group.services }
