resource "aws_kinesis_firehose_delivery_stream" "audit_logs" {
  name        = "flowdesk-audit-logs"
  destination = "extended_s3"

  extended_s3_configuration {
    role_arn   = var.aws_iam_role_firehose_role.arn
    bucket_arn = var.aws_s3_bucket_data_lake.arn

    # Partition logs by tenant/year/month/day for efficient Athena queries
    prefix              = "audit-logs/year=!{timestamp:yyyy}/month=!{timestamp:MM}/day=!{timestamp:dd}/"
    error_output_prefix = "audit-errors/!{firehose:error-output-type}/year=!{timestamp:yyyy}/month=!{timestamp:MM}/day=!{timestamp:dd}/"

    buffering_size     = 5 # MB — flush every 5MB or 60s
    buffering_interval = 60

    # Compress for cost savings in S3
    compression_format = "GZIP"
  }
}


