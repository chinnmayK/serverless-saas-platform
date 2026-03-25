################################################################################
# Local variables for computed values
################################################################################

locals {
  # Resource naming convention
  resource_prefix = "${var.project_name}-${var.environment}"

  # Common tags for all resources
  common_tags = merge(
    var.tags,
    {
      Environment = var.environment
      ManagedBy   = "terraform"
      Module      = "backend"
    }
  )

  # S3 bucket configuration
  state_bucket_config = {
    name            = var.state_bucket_name
    versioning      = var.state_versioning_enabled
    encryption      = var.state_encryption_enabled
    public_access   = var.state_public_access_blocked
    mfa_delete      = var.mfa_delete_enabled
    logging_enabled = var.enable_logging
    backup_enabled  = var.state_backup_enabled
  }

  # DynamoDB table configuration
  state_lock_config = {
    name                   = var.state_lock_table_name
    billing_mode           = "PAY_PER_REQUEST" # On-demand pricing
    point_in_time_recovery = true
    ttl_enabled            = false # Don't auto-delete lock items
  }
}

provider "aws" {
  region = var.aws_region
}

# S3 bucket to store Terraform state files
resource "aws_s3_bucket" "terraform_state" {
  bucket = local.state_bucket_config.name

  lifecycle {
    prevent_destroy = true
  }

  tags = local.common_tags
}

# Enable versioning so you can recover old state files
resource "aws_s3_bucket_versioning" "versioning" {
  bucket = aws_s3_bucket.terraform_state.id
  versioning_configuration {
    status = local.state_bucket_config.versioning ? "Enabled" : "Suspended"
  }
}

# Block all public access to state bucket
resource "aws_s3_bucket_public_access_block" "block" {
  bucket                  = aws_s3_bucket.terraform_state.id
  block_public_acls       = local.state_bucket_config.public_access
  block_public_policy     = local.state_bucket_config.public_access
  ignore_public_acls      = local.state_bucket_config.public_access
  restrict_public_buckets = local.state_bucket_config.public_access
}

# Server-side encryption on state bucket
resource "aws_s3_bucket_server_side_encryption_configuration" "sse" {
  bucket = aws_s3_bucket.terraform_state.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = local.state_bucket_config.encryption ? "AES256" : null
    }
  }
}

# DynamoDB table for state locking
resource "aws_dynamodb_table" "terraform_lock" {
  name         = local.state_lock_config.name
  billing_mode = local.state_lock_config.billing_mode
  hash_key     = "LockID"

  attribute {
    name = "LockID"
    type = "S"
  }

  point_in_time_recovery {
    enabled = local.state_lock_config.point_in_time_recovery
  }

  tags = local.common_tags
}