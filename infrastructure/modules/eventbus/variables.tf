
variable "aws_iam_role_eventbridge_firehose_role" {}

variable "module_billing_service" {
  type = object({
    tenant_job_worker_arn  = string
    tenant_job_worker_name = string
  })
}

variable "module_webhook_dispatcher" {}

variable "aws_kinesis_firehose_delivery_stream_audit_logs" {}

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
