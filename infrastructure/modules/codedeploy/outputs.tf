
output "aws_codedeploy_deployment_group_services" { value = aws_codedeploy_deployment_group.services }

output "aws_codedeploy_app_services" { value = aws_codedeploy_app.services }

output "aws_cloudwatch_metric_alarm_ecs_5xx" { value = aws_cloudwatch_metric_alarm.ecs_5xx }
