# DynamoDB table for tenant-specific plugin installations
resource "aws_dynamodb_table" "tenant_plugins" {
  name         = "flowdesk-tenant-plugins"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "tenant_id"
  range_key    = "plugin_id"

  attribute {
    name = "tenant_id"
    type = "S"
  }

  attribute {
    name = "plugin_id"
    type = "S"
  }

  server_side_encryption {
    enabled     = true
    kms_key_arn = var.kms_key_arn
  }

  tags = {
    Name        = "flowdesk-tenant-plugins"
    Environment = var.environment
    Project     = var.project_name
  }
}
