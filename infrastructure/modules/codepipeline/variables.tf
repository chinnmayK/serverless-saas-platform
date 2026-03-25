
variable "data_aws_caller_identity_current" {}

variable "aws_codedeploy_deployment_group_services" {}

variable "aws_codebuild_project_flowdesk" {}

variable "aws_codedeploy_app_services" {}

variable "aws_kms_key_flowdesk" {}

variable "aws_iam_role_codepipeline" {}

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
