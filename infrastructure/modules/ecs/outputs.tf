
output "aws_ecs_cluster_flowdesk" { value = aws_ecs_cluster.flowdesk }

output "aws_ecs_cluster_capacity_providers_fargate" { value = aws_ecs_cluster_capacity_providers.fargate }
output "aws_cloudwatch_log_group_ecs" { value = aws_cloudwatch_log_group.ecs }
output "aws_ecs_task_definition_services" { value = aws_ecs_task_definition.services }
output "aws_ecs_service_services" { value = aws_ecs_service.services }
output "aws_appautoscaling_target_ecs" { value = aws_appautoscaling_target.ecs }
output "aws_appautoscaling_policy_cpu" { value = aws_appautoscaling_policy.cpu }
