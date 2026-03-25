resource "aws_kinesis_stream" "analytics" {
  name             = "flowdesk-analytics"
  shard_count      = 1  # Scale up for production
  retention_period = 24 # Hours
}

resource "aws_kinesis_firehose_delivery_stream" "analytics" {
  name        = "flowdesk-analytics-firehose"
  destination = "extended_s3"

  kinesis_source_configuration {
    kinesis_stream_arn = aws_kinesis_stream.analytics.arn
    role_arn           = var.aws_iam_role_firehose_role.arn
  }

  extended_s3_configuration {
    role_arn            = var.aws_iam_role_firehose_role.arn
    bucket_arn          = var.aws_s3_bucket_data_lake.arn
    prefix              = "events/year=!{timestamp:yyyy}/month=!{timestamp:MM}/"
    error_output_prefix = "events-errors/!{firehose:error-output-type}/year=!{timestamp:yyyy}/month=!{timestamp:MM}/"
    compression_format  = "GZIP"
  }
}
