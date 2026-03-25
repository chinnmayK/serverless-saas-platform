output "kms_key_arn" {
  value = aws_kms_key.flowdesk.arn
}

output "aws_kms_key_flowdesk" { value = aws_kms_key.flowdesk }
