# Feature flags per tenant
resource "aws_dynamodb_table" "features" {
  name         = "flowdesk-features"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "tenant_id"
  range_key    = "feature_name"

  attribute {
    name = "tenant_id"
    type = "S"
  }

  attribute {
    name = "feature_name"
    type = "S"
  }

  server_side_encryption {
    enabled     = true
    kms_key_arn = var.kms_key_arn
  }
}
