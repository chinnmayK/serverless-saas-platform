output "bucket_name" {
  value = aws_s3_bucket.flowdesk_files.bucket
}

output "aws_s3_bucket_flowdesk_files" {
  value = aws_s3_bucket.flowdesk_files
}

output "aws_s3_bucket_server_side_encryption_configuration_files" {
  value     = aws_s3_bucket_server_side_encryption_configuration.files
  sensitive = true
}

output "aws_s3_bucket_public_access_block_block" {
  value = aws_s3_bucket_public_access_block.block
}

output "aws_s3_bucket_cors_configuration_cors" {
  value     = aws_s3_bucket_cors_configuration.cors
  sensitive = true
}
