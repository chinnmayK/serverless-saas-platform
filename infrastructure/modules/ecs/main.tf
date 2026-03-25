# ECS Cluster — Fargate so no EC2 instances to manage
resource "aws_ecs_cluster" "flowdesk" {
  name = "flowdesk-${var.environment}"

  setting {
    name  = "containerInsights"
    value = "enabled" # Enables CloudWatch Container Insights
  }
}

resource "aws_ecs_cluster_capacity_providers" "fargate" {
  cluster_name       = aws_ecs_cluster.flowdesk.name
  capacity_providers = ["FARGATE", "FARGATE_SPOT"]

  default_capacity_provider_strategy {
    base              = 1
    weight            = 100
    capacity_provider = "FARGATE"
  }
}

# CloudWatch log group for all ECS tasks
resource "aws_cloudwatch_log_group" "ecs" {
  name              = "/ecs/flowdesk-${var.environment}"
  retention_in_days = 30
}

# ---- Task Definition per service ----

resource "aws_ecs_task_definition" "services" {
  for_each = var.ecs_services

  family                   = "flowdesk-${each.key}-${var.environment}"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = each.value.cpu
  memory                   = each.value.memory
  execution_role_arn       = var.aws_iam_role_ecs_execution.arn
  task_role_arn            = var.aws_iam_role_ecs_task.arn

  container_definitions = jsonencode([
    {
      name      = each.key
      image     = "${var.aws_ecr_repository_services[each.key].repository_url}:latest"
      essential = true

      portMappings = [
        {
          containerPort = each.value.port
          protocol      = "tcp"
        }
      ]

      environment = [
        { name = "NODE_ENV", value = "production" },
        { name = "PORT", value = tostring(each.value.port) },
        { name = "AWS_REGION", value = var.aws_region },
        { name = "TASKS_TABLE", value = "flowdesk-tasks" },
        { name = "FILES_TABLE", value = "flowdesk-files" },
        { name = "USERS_TABLE", value = "flowdesk-users" },
        { name = "TENANTS_TABLE", value = "flowdesk-tenants" },
        { name = "FEATURES_TABLE", value = "flowdesk-features" },
        { name = "USAGE_TABLE", value = "flowdesk-usage" },
        { name = "FILES_BUCKET", value = var.module_s3.bucket_name },
        { name = "EVENT_BUS_NAME", value = "flowdesk-events" },
        { name = "ANALYTICS_STREAM", value = "flowdesk-analytics" }
      ]

      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = aws_cloudwatch_log_group.ecs.name
          "awslogs-region"        = var.aws_region
          "awslogs-stream-prefix" = each.key
        }
      }

      healthCheck = {
        command     = ["CMD-SHELL", "node -e \"require('http').get('http://localhost:${each.value.port}/health', r => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))\""]
        interval    = 30
        timeout     = 5
        retries     = 3
        startPeriod = 10
      }
    }
  ])
}

# ECS Services — one per task definition
# These maintain desired count and restart failed tasks
resource "aws_ecs_service" "services" {
  for_each = var.ecs_services

  name            = "flowdesk-${each.key}-${var.environment}"
  cluster         = aws_ecs_cluster.flowdesk.id
  task_definition = aws_ecs_task_definition.services[each.key].arn
  desired_count   = 1
  launch_type     = "FARGATE"

  # Blue/green deployment — controlled by CodeDeploy
  deployment_controller {
    type = "CODE_DEPLOY"
  }

  network_configuration {
    subnets          = var.module_vpc.public_subnet_ids
    security_groups  = [var.module_vpc.ecs_tasks_sg_id]
    assign_public_ip = true # Needed for Fargate to pull ECR images without NAT gateway
  }

  load_balancer {
    target_group_arn = var.aws_lb_target_group_blue[each.key].arn
    container_name   = each.key
    container_port   = each.value.port
  }

  depends_on = [var.aws_lb_listener_https]

  lifecycle {
    # CodeDeploy manages task definition and target group — ignore Terraform drift
    ignore_changes = [task_definition, load_balancer]
  }
}

# Auto-scaling for each ECS service
resource "aws_appautoscaling_target" "ecs" {
  for_each = var.ecs_services

  max_capacity       = 10
  min_capacity       = 1
  resource_id        = "service/${aws_ecs_cluster.flowdesk.name}/flowdesk-${each.key}-${var.environment}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

resource "aws_appautoscaling_policy" "cpu" {
  for_each = var.ecs_services

  name               = "flowdesk-${each.key}-cpu-scaling"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.ecs[each.key].resource_id
  scalable_dimension = aws_appautoscaling_target.ecs[each.key].scalable_dimension
  service_namespace  = aws_appautoscaling_target.ecs[each.key].service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
    target_value = 70.0 # Scale up when CPU hits 70%
  }
}
