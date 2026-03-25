# No content defined yet

output "aws_lambda_function_pre_token" { value = aws_lambda_function.pre_token }
output "aws_lambda_permission_cognito_invoke" { value = aws_lambda_permission.cognito_invoke }
output "aws_cognito_user_pool_flowdesk" { value = aws_cognito_user_pool.flowdesk }
output "aws_cognito_user_pool_client_web_client" { value = aws_cognito_user_pool_client.web_client }
