resource "aws_secretsmanager_secret" "flowdesk_config" {
  name = "flowdesk/${var.environment}/config"
}

resource "aws_secretsmanager_secret_version" "config" {
  secret_id = aws_secretsmanager_secret.flowdesk_config.id
  secret_string = jsonencode({
    ses_from_email         = "noreply@flowdesk.io"
    webhook_signing_secret = "generate-a-strong-secret-here"
  })
}

# In Lambda: read at cold start, cache in memory
# Never put secrets in Lambda environment variables
