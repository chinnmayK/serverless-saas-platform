
# Tenants table
resource "aws_dynamodb_table" "tenants" {
  name         = "flowdesk-tenants"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "tenant_id"

  attribute {
    name = "tenant_id"
    type = "S"
  }

  server_side_encryption {
    enabled     = true
    kms_key_arn = var.kms_key_arn
  }
}

# Users table with GSI for email lookup
resource "aws_dynamodb_table" "users" {
  name         = "flowdesk-users"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "tenant_id"
  range_key    = "user_id"

  attribute {
    name = "tenant_id"
    type = "S"
  }

  attribute {
    name = "user_id"
    type = "S"
  }

  attribute {
    name = "email"
    type = "S"
  }

  global_secondary_index {
    name            = "email-index"
    hash_key        = "email"
    projection_type = "ALL"
  }

  server_side_encryption {
    enabled     = true
    kms_key_arn = var.kms_key_arn
  }
}

# Tasks table
resource "aws_dynamodb_table" "tasks" {
  name         = "flowdesk-tasks"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "tenant_id"
  range_key    = "task_id"

  attribute {
    name = "tenant_id"
    type = "S"
  }

  attribute {
    name = "task_id"
    type = "S"
  }

  server_side_encryption {
    enabled     = true
    kms_key_arn = var.kms_key_arn
  }
}

# Files table
resource "aws_dynamodb_table" "files" {
  name         = "flowdesk-files"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "tenant_id"
  range_key    = "file_id"

  attribute {
    name = "tenant_id"
    type = "S"
  }

  attribute {
    name = "file_id"
    type = "S"
  }

  server_side_encryption {
    enabled     = true
    kms_key_arn = var.kms_key_arn
  }
}

# Usage tracking table
resource "aws_dynamodb_table" "usage" {
  name         = "flowdesk-usage"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "tenant_id"
  range_key    = "period_api"

  attribute {
    name = "tenant_id"
    type = "S"
  }

  attribute {
    name = "period_api"
    type = "S"
  }

  server_side_encryption {
    enabled     = true
    kms_key_arn = var.kms_key_arn
  }
}


# Subscriptions table
resource "aws_dynamodb_table" "subscriptions" {
  name         = "flowdesk-subscriptions"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "tenant_id"
  range_key    = "subscription_id"

  attribute {
    name = "tenant_id"
    type = "S"
  }

  attribute {
    name = "subscription_id"
    type = "S"
  }

  server_side_encryption {
    enabled     = true
    kms_key_arn = var.kms_key_arn
  }
}

# Webhooks registered by tenants
resource "aws_dynamodb_table" "webhooks" {
  name         = "flowdesk-webhooks"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "tenant_id"
  range_key    = "webhook_id"

  attribute {
    name = "tenant_id"
    type = "S"
  }

  attribute {
    name = "webhook_id"
    type = "S"
  }

  server_side_encryption {
    enabled     = true
    kms_key_arn = var.kms_key_arn
  }
}

# Installed plugins per tenant
resource "aws_dynamodb_table" "plugins" {
  name         = "flowdesk-plugins"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "tenant_id"
  range_key    = "plugin_name"

  attribute {
    name = "tenant_id"
    type = "S"
  }

  attribute {
    name = "plugin_name"
    type = "S"
  }

  server_side_encryption {
    enabled     = true
    kms_key_arn = var.kms_key_arn
  }
}
