resource "aws_secretsmanager_secret_rotation" "flowdesk_config_rotation" {
  secret_id           = aws_secretsmanager_secret.flowdesk_config.id
  rotation_lambda_arn = aws_lambda_function.secret_rotation_lambda.arn

  rotation_rules {
    automatically_after_days = 30
  }
}

data "archive_file" "dummy_rotation" {
  type        = "zip"
  output_path = "${path.module}/dummy.zip"
  source {
    content  = "exports.handler = async (event) => { console.log('Dummy rotation'); return; };"
    filename = "index.js"
  }
}

resource "aws_lambda_function" "secret_rotation_lambda" {
  function_name = "flowdesk-secret-rotation-${var.environment}"
  role          = aws_iam_role.secret_rotation_role.arn
  handler       = "index.handler"
  runtime       = "nodejs20.x"

  filename         = data.archive_file.dummy_rotation.output_path
  source_code_hash = data.archive_file.dummy_rotation.output_base64sha256

  environment {
    variables = {
      SECRETS_MANAGER_ENDPOINT = "https://secretsmanager.${var.aws_region}.amazonaws.com"
    }
  }
}

resource "aws_iam_role" "secret_rotation_role" {
  name = "flowdesk-secret-rotation-role-${var.environment}"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "lambda.amazonaws.com"
        }
      }
    ]
  })
}

resource "aws_iam_role_policy" "secret_rotation_policy" {
  name = "flowdesk-secret-rotation-policy-${var.environment}"
  role = aws_iam_role.secret_rotation_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = [
          "secretsmanager:DescribeSecret",
          "secretsmanager:GetSecretValue",
          "secretsmanager:PutSecretValue",
          "secretsmanager:UpdateSecretVersionStage"
        ]
        Effect   = "Allow"
        Resource = aws_secretsmanager_secret.flowdesk_config.arn
      },
      {
        Action = [
          "secretsmanager:GetRandomPassword"
        ]
        Effect   = "Allow"
        Resource = "*"
      },
      {
        Action = [
          "logs:CreateLogGroup",
          "logs:CreateLogStream",
          "logs:PutLogEvents"
        ]
        Effect   = "Allow"
        Resource = "arn:aws:logs:*:*:*"
      }
    ]
  })
}

resource "aws_lambda_permission" "allow_secretsmanager_rotation" {
  statement_id  = "AllowExecutionFromSecretsManager"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.secret_rotation_lambda.function_name
  principal     = "secretsmanager.amazonaws.com"
}
