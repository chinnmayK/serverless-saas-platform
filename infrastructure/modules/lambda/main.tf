
resource "aws_lambda_function" "this" {
  function_name = var.function_name
  handler       = var.handler
  runtime       = var.runtime
  filename      = var.filename
  role          = var.role_arn

  source_code_hash = filebase64sha256(var.filename)

  environment {
    variables = var.environment_vars
  }

  tracing_config {
    mode = "Active" # Enables X-Ray tracing
  }
}

output "function_arn" { value = aws_lambda_function.this.arn }
output "function_name" { value = aws_lambda_function.this.function_name }
