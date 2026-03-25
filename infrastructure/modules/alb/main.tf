# ALB sits in front of all ECS services
resource "aws_lb" "flowdesk" {
  name               = "flowdesk-alb-${var.environment}"
  internal           = false
  load_balancer_type = "application"
  security_groups    = [var.module_vpc.alb_sg_id]
  subnets            = var.module_vpc.public_subnet_ids

  enable_deletion_protection = false # Set to true in production
}

# For each service: one blue target group + one green target group
# CodeDeploy switches traffic between them during deployment

resource "aws_lb_target_group" "blue" {
  for_each = var.ecs_services

  name        = "fd-${substr(each.key, 0, 8)}-blue-${var.environment}"
  port        = each.value.port
  protocol    = "HTTP"
  vpc_id      = var.module_vpc.vpc_id
  target_type = "ip" # Required for Fargate

  health_check {
    path                = "/health"
    healthy_threshold   = 2
    unhealthy_threshold = 3
    timeout             = 5
    interval            = 30
    matcher             = "200"
  }
}

resource "aws_lb_target_group" "green" {
  for_each = var.ecs_services

  name        = "fd-${substr(each.key, 0, 8)}-grn-${var.environment}"
  port        = each.value.port
  protocol    = "HTTP"
  vpc_id      = var.module_vpc.vpc_id
  target_type = "ip"

  health_check {
    path                = "/health"
    healthy_threshold   = 2
    unhealthy_threshold = 3
    timeout             = 5
    interval            = 30
    matcher             = "200"
  }
}

# HTTP listener — redirects to HTTPS
resource "aws_lb_listener" "http" {
  load_balancer_arn = aws_lb.flowdesk.arn
  port              = 80
  protocol          = "HTTP"

  default_action {
    type = "redirect"
    redirect {
      port        = "443"
      protocol    = "HTTPS"
      status_code = "HTTP_301"
    }
  }
}

# HTTPS listener — routes by path to each service
# /tasks*   → task-service
# /files*   → file-service
# /users*   → user-service
# /analytics* → analytics-service
resource "aws_lb_listener" "https" {
  load_balancer_arn = aws_lb.flowdesk.arn
  port              = 443
  protocol          = "HTTPS"
  ssl_policy        = "ELBSecurityPolicy-TLS13-1-2-2021-06"
  certificate_arn   = var.acm_certificate_arn # Add your ACM cert ARN to variables

  default_action {
    type = "fixed-response"
    fixed_response {
      content_type = "application/json"
      message_body = "{\"error\": \"not found\"}"
      status_code  = "404"
    }
  }
}

resource "aws_lb_listener_rule" "tasks" {
  listener_arn = aws_lb_listener.https.arn
  priority     = 10

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.blue["task-service"].arn
  }

  condition {
    path_pattern { values = ["/tasks", "/tasks/*"] }
  }
}

resource "aws_lb_listener_rule" "files" {
  listener_arn = aws_lb_listener.https.arn
  priority     = 20

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.blue["file-service"].arn
  }

  condition {
    path_pattern { values = ["/files", "/files/*"] }
  }
}

resource "aws_lb_listener_rule" "users" {
  listener_arn = aws_lb_listener.https.arn
  priority     = 30

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.blue["user-service"].arn
  }

  condition {
    path_pattern { values = ["/users", "/users/*"] }
  }
}

resource "aws_lb_listener_rule" "analytics" {
  listener_arn = aws_lb_listener.https.arn
  priority     = 40

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.blue["analytics-service"].arn
  }

  condition {
    path_pattern { values = ["/analytics", "/analytics/*"] }
  }
}

output "alb_dns_name" { value = aws_lb.flowdesk.dns_name }
