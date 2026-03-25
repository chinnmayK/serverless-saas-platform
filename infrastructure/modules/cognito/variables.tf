variable "environment" {}
variable "pre_token_lambda_zip" {}
variable "lambda_exec_role_arn" {}

variable "aws_region" {
  type    = string
  default = "us-east-1"
}

variable "project_name" {
  type    = string
  default = "flowdesk"
}
