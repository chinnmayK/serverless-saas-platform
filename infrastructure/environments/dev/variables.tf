variable "aws_region" {
  description = "AWS region"
  type        = string
  default     = "us-east-1"
}

variable "aws_account_id" {
  description = "AWS Account ID"
  type        = string
}

variable "environment" {
  description = "Deployment environment"
  type        = string
  default     = "dev"
}

variable "project_name" {
  description = "Project name"
  type        = string
  default     = "flowdesk"
}

variable "app_name" {
  description = "Application name"
  type        = string
  default     = "flowdesk"
}

variable "vpc_cidr_block" {
  description = "CIDR block for the VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "enable_nat_gateway" {
  description = "Enable NAT Gateway"
  type        = bool
  default     = false
}

variable "enable_vpn_gateway" {
  description = "Enable VPN Gateway"
  type        = bool
  default     = false
}

variable "enable_vpc_flow_logs" {
  description = "Enable VPC Flow Logs"
  type        = bool
  default     = true
}

variable "vpc_flow_logs_retention" {
  description = "Retention in days for VPC Flow Logs"
  type        = number
  default     = 7
}

variable "availability_zones" {
  description = "List of availability zones"
  type        = list(string)
  default     = ["us-east-1a", "us-east-1b"]
}

variable "public_subnet_cidrs" {
  description = "List of public subnet CIDRs"
  type        = list(string)
  default     = ["10.0.1.0/24", "10.0.2.0/24"]
}

variable "private_subnet_cidrs" {
  description = "List of private subnet CIDRs"
  type        = list(string)
  default     = ["10.0.11.0/24", "10.0.12.0/24"]
}

variable "database_instance_class" {
  description = "RDS instance class"
  type        = string
  default     = "db.t3.micro"
}

variable "database_allocated_storage" {
  description = "RDS allocated storage in GB"
  type        = number
  default     = 20
}

variable "database_engine" {
  description = "RDS engine"
  type        = string
  default     = "postgres"
}

variable "database_engine_version" {
  description = "RDS engine version"
  type        = string
  default     = "15.3"
}

variable "database_name" {
  description = "RDS database name"
  type        = string
  default     = "flowdesk_dev"
}

variable "database_username" {
  description = "RDS database username"
  type        = string
  default     = "flowdesk"
}

variable "skip_final_snapshot" {
  description = "Skip RDS final snapshot"
  type        = bool
  default     = true
}

variable "delete_automated_backups" {
  description = "Delete RDS automated backups"
  type        = bool
  default     = true
}

variable "dynamodb_billing_mode" {
  description = "DynamoDB billing mode"
  type        = string
  default     = "PAY_PER_REQUEST"
}

variable "dynamodb_point_in_time_recovery" {
  description = "Enable DynamoDB PITR"
  type        = bool
  default     = true
}

variable "lambda_timeout" {
  description = "Lambda timeout in seconds"
  type        = number
  default     = 60
}

variable "lambda_memory_size" {
  description = "Lambda memory size in MB"
  type        = number
  default     = 512
}

variable "lambda_ephemeral_storage" {
  description = "Lambda ephemeral storage in MB"
  type        = number
  default     = 512
}

variable "ecs_desired_count" {
  description = "ECS desired count"
  type        = number
  default     = 1
}

variable "ecs_cpu" {
  description = "ECS CPU units"
  type        = number
  default     = 256
}

variable "ecs_memory" {
  description = "ECS memory in MB"
  type        = number
  default     = 512
}

variable "alb_enable_deletion_protection" {
  description = "Enable ALB deletion protection"
  type        = bool
  default     = false
}

variable "alb_enable_http2" {
  description = "Enable ALB HTTP2"
  type        = bool
  default     = true
}

variable "alb_enable_cross_zone_load_balancing" {
  description = "Enable ALB cross-zone load balancing"
  type        = bool
  default     = true
}

variable "cloudwatch_log_retention" {
  description = "CloudWatch log retention in days"
  type        = number
  default     = 7
}

variable "enable_detailed_monitoring" {
  description = "Enable detailed monitoring"
  type        = bool
  default     = true
}

variable "alarm_evaluation_periods" {
  description = "Alarm evaluation periods"
  type        = number
  default     = 1
}

variable "s3_versioning_enabled" {
  description = "Enable S3 versioning"
  type        = bool
  default     = true
}

variable "s3_server_side_encryption" {
  description = "S3 server side encryption algorithm"
  type        = string
  default     = "AES256"
}

variable "s3_block_public_access" {
  description = "Block all public access to S3"
  type        = bool
  default     = true
}

variable "cognito_auto_verified_attributes" {
  description = "Cognito auto verified attributes"
  type        = list(string)
  default     = ["email"]
}

variable "cognito_password_policy_minimum_length" {
  description = "Cognito password policy minimum length"
  type        = number
  default     = 6
}

variable "cognito_password_policy_require_uppercase" {
  description = "Cognito password policy require uppercase"
  type        = bool
  default     = false
}

variable "cognito_password_policy_require_lowercase" {
  description = "Cognito password policy require lowercase"
  type        = bool
  default     = false
}

variable "cognito_password_policy_require_numbers" {
  description = "Cognito password policy require numbers"
  type        = bool
  default     = false
}

variable "cognito_password_policy_require_symbols" {
  description = "Cognito password policy require symbols"
  type        = bool
  default     = false
}

variable "enable_kms_key" {
  description = "Enable KMS key creation"
  type        = bool
  default     = true
}

variable "kms_enable_rotation" {
  description = "Enable KMS key rotation"
  type        = bool
  default     = false
}

variable "backup_retention_days" {
  description = "Backup retention in days"
  type        = number
  default     = 7
}

variable "backup_window" {
  description = "Backup window"
  type        = string
  default     = "03:00-04:00"
}

variable "cost_center" {
  description = "Cost center tag"
  type        = string
  default     = "engineering"
}

variable "owner" {
  description = "Owner tag"
  type        = string
  default     = "development-team"
}

variable "billing_type" {
  description = "Billing type tag"
  type        = string
  default     = "dev"
}

variable "enable_api_gateway_logging" {
  description = "Enable API Gateway logging"
  type        = bool
  default     = true
}

variable "enable_xray_tracing" {
  description = "Enable X-Ray tracing"
  type        = bool
  default     = true
}

variable "enable_vpc_endpoints" {
  description = "Enable VPC endpoints"
  type        = bool
  default     = false
}

variable "enable_aws_config" {
  description = "Enable AWS Config"
  type        = bool
  default     = false
}

variable "enable_cloudtrail" {
  description = "Enable CloudTrail"
  type        = bool
  default     = false
}

variable "enable_sns_notifications" {
  description = "Enable SNS notifications"
  type        = bool
  default     = true
}

variable "sns_email_endpoint" {
  description = "SNS email endpoint"
  type        = string
  default     = "dev-alerts@example.com"
}

variable "autoscaling_min_capacity" {
  description = "Autoscaling min capacity"
  type        = number
  default     = 1
}

variable "autoscaling_max_capacity" {
  description = "Autoscaling max capacity"
  type        = number
  default     = 2
}

variable "autoscaling_target_utilization" {
  description = "Autoscaling target utilization"
  type        = number
  default     = 50.0
}

variable "elasticache_enabled" {
  description = "Enable ElastiCache"
  type        = bool
  default     = false
}

variable "elasticache_node_type" {
  description = "ElastiCache node type"
  type        = string
  default     = "cache.t3.micro"
}

variable "create_dashboards" {
  description = "Create CloudWatch dashboards"
  type        = bool
  default     = true
}

variable "create_alarms" {
  description = "Create CloudWatch alarms"
  type        = bool
  default     = true
}

variable "alarm_sns_topic" {
  description = "SNS topic name for alarms"
  type        = string
  default     = "flowdesk-dev-alerts"
}

variable "route53_zone_enabled" {
  description = "Enable Route53 zone"
  type        = bool
  default     = false
}

variable "certificate_arn" {
  description = "ACM certificate ARN"
  type        = string
  default     = ""
}

variable "acm_certificate_arn" {
  description = "The ARN of the ACM certificate to use for the ALB HTTPS listener"
  type        = string
  default     = ""
}

variable "tags" {
  description = "Resource tags"
  type        = map(string)
  default     = {}
}
