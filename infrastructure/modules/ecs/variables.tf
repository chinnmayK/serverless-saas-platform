
variable "aws_ecr_repository_services" {}

variable "aws_lb_target_group_blue" {}

variable "aws_iam_role_ecs_execution" {}

variable "module_s3" {}

variable "aws_iam_role_ecs_task" {}

variable "aws_lb_listener_https" {}

variable "module_vpc" {}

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
