# One CodeDeploy app per ECS service
resource "aws_codedeploy_app" "services" {
  for_each         = var.ecs_services
  name             = "flowdesk-${each.key}-${var.environment}"
  compute_platform = "ECS"
}

resource "aws_codedeploy_deployment_group" "services" {
  for_each              = var.ecs_services
  app_name              = aws_codedeploy_app.services[each.key].name
  deployment_group_name = "flowdesk-${each.key}-dg-${var.environment}"
  service_role_arn      = var.aws_iam_role_codedeploy.arn

  deployment_style {
    deployment_option = "WITH_TRAFFIC_CONTROL"
    deployment_type   = "BLUE_GREEN"
  }

  blue_green_deployment_config {
    deployment_ready_option {
      action_on_timeout = "CONTINUE_DEPLOYMENT"
      # For manual approval before switching traffic, use:
      # action_on_timeout    = "STOP_DEPLOYMENT"
      # wait_time_in_minutes = 10
    }

    terminate_blue_instances_on_deployment_success {
      action                           = "TERMINATE"
      termination_wait_time_in_minutes = 5 # Keep blue running 5 min after green goes live
    }
  }

  ecs_service {
    cluster_name = var.aws_ecs_cluster_flowdesk.name
    service_name = "flowdesk-${each.key}-${var.environment}"
  }

  load_balancer_info {
    target_group_pair_info {
      prod_traffic_route {
        listener_arns = [var.aws_lb_listener_https.arn]
      }

      target_group {
        name = var.aws_lb_target_group_blue[each.key].name
      }

      target_group {
        name = var.aws_lb_target_group_green[each.key].name
      }
    }
  }

  auto_rollback_configuration {
    enabled = true
    events  = ["DEPLOYMENT_FAILURE", "DEPLOYMENT_STOP_ON_ALARM"]
  }

  # Alarm that triggers rollback if 5xx errors spike after deploy
  alarm_configuration {
    alarms  = [aws_cloudwatch_metric_alarm.ecs_5xx[each.key].alarm_name]
    enabled = true
  }
}

# 5xx error alarm per service — triggers auto-rollback
resource "aws_cloudwatch_metric_alarm" "ecs_5xx" {
  for_each = var.ecs_services

  alarm_name          = "flowdesk-${each.key}-5xx-${var.environment}"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 2
  metric_name         = "HTTPCode_Target_5XX_Count"
  namespace           = "AWS/ApplicationELB"
  period              = 60
  statistic           = "Sum"
  threshold           = 10

  dimensions = {
    LoadBalancer = var.aws_lb_flowdesk.arn_suffix
    TargetGroup  = var.aws_lb_target_group_blue[each.key].arn_suffix
  }
}
