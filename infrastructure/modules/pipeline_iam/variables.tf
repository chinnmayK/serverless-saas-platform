
variable "aws_ecr_repository_services" {}

variable "aws_codestarconnections_connection_github" {}

variable "aws_codebuild_project_flowdesk" {}

variable "aws_s3_bucket_pipeline_artifacts" {}

variable "aws_kms_key_flowdesk" {}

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
