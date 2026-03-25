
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

variable "acm_certificate_arn" { type = string }
