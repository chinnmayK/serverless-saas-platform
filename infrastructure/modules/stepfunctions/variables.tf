variable "environment" {}

variable "create_tenant_lambda_arn" {}
variable "create_user_lambda_arn" {}
variable "setup_subscription_lambda_arn" {}
variable "enable_features_lambda_arn" {}
variable "send_email_lambda_arn" {}

variable "list_tenants_lambda_arn" {
  type    = string
  default = ""
}
variable "calculate_billing_lambda_arn" {
  type    = string
  default = ""
}
variable "generate_invoice_lambda_arn" {
  type    = string
  default = ""
}
variable "process_payment_lambda_arn" {
  type    = string
  default = ""
}

# Onboarding workflow definition
variable "definition_file" {
  description = "Absolute path to the onboard-user.json Step Functions definition file"
  type        = string
}

variable "template_vars" {
  description = "Map of template variables to interpolate into the onboarding definition file"
  type        = map(string)
  default     = {}
}

# Billing cycle workflow definition (optional)
variable "billing_definition_file" {
  description = "Absolute path to billing-cycle.json. Leave empty to skip creating billing state machine."
  type        = string
  default     = ""
}

variable "billing_template_vars" {
  description = "Map of template variables for the billing cycle definition file"
  type        = map(string)
  default     = {}
}

variable "aws_region" {
  type    = string
  default = "us-east-1"
}

variable "project_name" {
  type    = string
  default = "flowdesk"
}
