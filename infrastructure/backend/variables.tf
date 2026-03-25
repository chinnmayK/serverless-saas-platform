################################################################################
# Backend Infrastructure Variables
# Define variables for backend infrastructure (state management, monitoring)
################################################################################

variable "aws_region" {
  description = "AWS region for all resources"
  type        = string
  default     = "us-east-1"
}

variable "aws_account_id" {
  description = "AWS account ID"
  type        = string
  sensitive   = true
}

variable "environment" {
  description = "Environment name (dev, staging, prod)"
  type        = string
  default     = "dev"

  validation {
    condition     = contains(["dev", "staging", "prod"], var.environment)
    error_message = "Environment must be dev, staging, or prod."
  }
}

variable "project_name" {
  description = "Project name used for resource naming"
  type        = string
  default     = "flowdesk"
}

variable "state_bucket_name" {
  description = "S3 bucket name for Terraform state (must be globally unique)"
  type        = string
  default     = "flowdesk-terraform-state-202533520289"

  validation {
    condition     = can(regex("^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$", var.state_bucket_name))
    error_message = "S3 bucket name must be globally unique and follow naming rules."
  }
}

variable "state_lock_table_name" {
  description = "DynamoDB table name for Terraform state locking"
  type        = string
  default     = "flowdesk-terraform-lock"
}

variable "state_encryption_enabled" {
  description = "Enable encryption for Terraform state"
  type        = bool
  default     = true
}

variable "state_versioning_enabled" {
  description = "Enable versioning on state bucket"
  type        = bool
  default     = true
}

variable "state_public_access_blocked" {
  description = "Block all public access to state bucket"
  type        = bool
  default     = true
}

variable "tags" {
  description = "Common tags applied to all resources"
  type        = map(string)
  default = {
    Project   = "flowdesk"
    ManagedBy = "terraform"
    CreatedAt = "2024-03-17"
  }
}

variable "enable_logging" {
  description = "Enable CloudWatch logging for audit trail"
  type        = bool
  default     = true
}

variable "log_retention_days" {
  description = "CloudWatch log retention in days"
  type        = number
  default     = 30
}

variable "state_backup_enabled" {
  description = "Enable automated backups of state bucket"
  type        = bool
  default     = true
}

variable "mfa_delete_enabled" {
  description = "Require MFA to delete state bucket objects (requires root account)"
  type        = bool
  default     = false
  # Set to true in production with root MFA
}

variable "glacier_transition_days" {
  description = "Days before transitioning to Glacier for cost optimization"
  type        = number
  default     = 90
}
