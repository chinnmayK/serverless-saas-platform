
variable "aws_lb_target_group_blue" {}

variable "aws_iam_role_codedeploy" {}

variable "aws_lb_target_group_green" {}

variable "aws_lb_listener_https" {}

variable "aws_lb_flowdesk" {}

variable "aws_ecs_cluster_flowdesk" {}

variable "environment" {
  type    = string
  default = "dev"
}

variable "aws_region" {
  type    = string
  default = "us-east-1"
}

variable "project_name" {
  type    = string
  default = "flowdesk"
}

variable "ecs_services" { type = any }
