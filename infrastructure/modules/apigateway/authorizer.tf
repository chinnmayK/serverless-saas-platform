# JWT Authorizer — validates Cognito tokens
resource "aws_apigatewayv2_authorizer" "cognito" {
  api_id           = aws_apigatewayv2_api.flowdesk.id
  authorizer_type  = "JWT"
  identity_sources = ["$request.header.Authorization"]
  name             = "cognito-authorizer"

  jwt_configuration {
    audience = [var.cognito_client_id]
    issuer   = "https://cognito-idp.${var.aws_region}.amazonaws.com/${var.cognito_user_pool_id}"
  }
}

# Lambda Authorizer — custom validation logic
resource "aws_apigatewayv2_authorizer" "lambda" {
  count                             = var.lambda_authorizer_arn != "" ? 1 : 0
  api_id                            = aws_apigatewayv2_api.flowdesk.id
  authorizer_type                   = "REQUEST"
  authorizer_uri                    = var.lambda_authorizer_uri
  identity_sources                  = ["$request.header.Authorization"]
  name                              = "lambda-authorizer"
  authorizer_payload_format_version = "2.0"
  enable_simple_responses           = true
}

# Permission for API Gateway to invoke the Lambda authorizer
resource "aws_lambda_permission" "authorizer" {
  count         = var.lambda_authorizer_arn != "" ? 1 : 0
  statement_id  = "AllowAPIGatewayInvokeAuthorizer"
  action        = "lambda:InvokeFunction"
  function_name = var.lambda_authorizer_arn
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.flowdesk.execution_arn}/*/*"
}
