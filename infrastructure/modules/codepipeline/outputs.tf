
output "aws_codestarconnections_connection_github" { value = aws_codestarconnections_connection.github }

output "aws_s3_bucket_pipeline_artifacts" { value = aws_s3_bucket.pipeline_artifacts }

output "aws_s3_bucket_versioning_pipeline" { value = aws_s3_bucket_versioning.pipeline }
output "aws_s3_bucket_public_access_block_pipeline" { value = aws_s3_bucket_public_access_block.pipeline }
output "aws_codepipeline_flowdesk" { value = aws_codepipeline.flowdesk }
