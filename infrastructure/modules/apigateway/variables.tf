variable "name" {
  type = string
}

variable "description" {
  type = string
}

variable "routes" {
  type = map(any)
}

variable "environment" {
  type = string
}

variable "aws_region" {
  type = string
}

variable "cognito_user_pool_id" {
  type = string
}

variable "cognito_client_id" {
  type = string
}

variable "public_routes" {
  type    = map(string)
  default = {}
}

variable "project_name" {
  type    = string
  default = "flowdesk"
}

variable "lambda_authorizer_arn" {
  type    = string
  default = ""
}

variable "lambda_authorizer_uri" {
  type    = string
  default = ""
}

variable "throttle_burst" {
  description = "API Gateway stage throttling burst limit (requests per second)"
  type        = number
  default     = 500
}

variable "throttle_rate" {
  description = "API Gateway stage throttling rate limit (requests per second, steady state)"
  type        = number
  default     = 1000
}
