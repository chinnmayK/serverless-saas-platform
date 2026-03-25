# Auth-protected routes
resource "aws_apigatewayv2_integration" "services" {
  for_each = var.routes

  api_id                 = aws_apigatewayv2_api.flowdesk.id
  integration_type       = "AWS_PROXY"
  integration_uri        = each.value
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_route" "routes" {
  for_each = var.routes

  api_id             = aws_apigatewayv2_api.flowdesk.id
  route_key          = each.key
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
  target             = "integrations/${aws_apigatewayv2_integration.services[each.key].id}"
}

# Public routes (no auth)
resource "aws_apigatewayv2_integration" "public" {
  for_each = var.public_routes

  api_id                 = aws_apigatewayv2_api.flowdesk.id
  integration_type       = "AWS_PROXY"
  integration_uri        = each.value
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_route" "public" {
  for_each = var.public_routes

  api_id    = aws_apigatewayv2_api.flowdesk.id
  route_key = each.key
  target    = "integrations/${aws_apigatewayv2_integration.public[each.key].id}"
}

output "api_endpoint" { value = aws_apigatewayv2_api.flowdesk.api_endpoint }

# Lambda permissions
resource "aws_lambda_permission" "invoke_services" {
  for_each      = var.routes
  statement_id  = "AllowAPIGatewayInvoke-${replace(each.key, "/[^a-zA-Z0-9-]/", "")}"
  action        = "lambda:InvokeFunction"
  function_name = each.value
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.flowdesk.execution_arn}/*/*"
}

resource "aws_lambda_permission" "invoke_public" {
  for_each      = var.public_routes
  statement_id  = "AllowAPIGatewayInvokePublic-${replace(each.key, "/[^a-zA-Z0-9-]/", "")}"
  action        = "lambda:InvokeFunction"
  function_name = each.value
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.flowdesk.execution_arn}/*/*"
}
