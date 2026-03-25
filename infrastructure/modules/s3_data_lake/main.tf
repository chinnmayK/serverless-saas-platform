resource "aws_s3_bucket" "data_lake" {
  bucket = "flowdesk-data-lake-${var.environment}-${var.data_aws_caller_identity_current.account_id}"
}

resource "aws_s3_bucket_server_side_encryption_configuration" "data_lake" {
  bucket = aws_s3_bucket.data_lake.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm     = "aws:kms"
      kms_master_key_id = var.aws_kms_key_flowdesk
    }
  }
}
