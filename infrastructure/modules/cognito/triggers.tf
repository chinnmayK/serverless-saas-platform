resource "aws_lambda_function" "pre_token" {
  function_name = "flowdesk-pre-token-${var.environment}"
  role          = var.lambda_exec_role_arn
  handler       = "preTokenHandler.handler"
  runtime       = "nodejs18.x"
  filename      = var.pre_token_lambda_zip

  source_code_hash = filebase64sha256(var.pre_token_lambda_zip)
}

# Allows Cognito to invoke this Lambda
resource "aws_lambda_permission" "cognito_invoke" {
  statement_id  = "AllowCognitoInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.pre_token.function_name
  principal     = "cognito-idp.amazonaws.com"
  source_arn    = aws_cognito_user_pool.flowdesk.arn
}
