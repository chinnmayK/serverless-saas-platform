
variable "data_aws_caller_identity_current" {}

variable "aws_iam_role_codebuild" {}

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
