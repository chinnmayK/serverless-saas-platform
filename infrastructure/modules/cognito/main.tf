resource "aws_cognito_user_pool" "flowdesk" {
  name = "flowdesk-user-pool-${var.environment}"

  auto_verified_attributes = ["email"]

  password_policy {
    minimum_length    = 8
    require_uppercase = true
    require_numbers   = true
    require_symbols   = false
  }

  # Custom attribute: tenant_id is stored in the JWT
  schema {
    name                = "tenant_id"
    attribute_data_type = "String"
    mutable             = true
    required            = false
    string_attribute_constraints {
      min_length = 1
      max_length = 128
    }
  }

  schema {
    name                = "role"
    attribute_data_type = "String"
    mutable             = true
    required            = false
    string_attribute_constraints {
      min_length = 1
      max_length = 64
    }
  }

  schema {
    name                = "plan"
    attribute_data_type = "String"
    mutable             = true
    required            = false
    string_attribute_constraints {
      min_length = 1
      max_length = 32
    }
  }

  schema {
    name                = "roles"
    attribute_data_type = "String"
    mutable             = true
    required            = false
    string_attribute_constraints {
      min_length = 1
      max_length = 256
    }
  }

  lambda_config {
    # Pre-token generation: inject custom claims into every JWT
    pre_token_generation = aws_lambda_function.pre_token.arn
  }
}

# Lambda for pre-token generation trigger
resource "aws_lambda_function" "pre_token" {
  function_name = "flowdesk-pre-token-${var.environment}"
  handler       = "preTokenHandler.handler"
  runtime       = "nodejs18.x"
  filename      = var.pre_token_lambda_zip
  role          = var.lambda_exec_role_arn

  source_code_hash = filebase64sha256(var.pre_token_lambda_zip)
}

# Allow Cognito to invoke the pre-token Lambda
resource "aws_lambda_permission" "cognito_invoke_pre_token" {
  statement_id  = "AllowCognitoInvokePreToken"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.pre_token.function_name
  principal     = "cognito-idp.amazonaws.com"
  source_arn    = aws_cognito_user_pool.flowdesk.arn
}

resource "aws_cognito_user_pool_client" "web_client" {
  name         = "flowdesk-web-client"
  user_pool_id = aws_cognito_user_pool.flowdesk.id

  generate_secret = false

  explicit_auth_flows = [
    "ALLOW_USER_SRP_AUTH",
    "ALLOW_REFRESH_TOKEN_AUTH",
    "ALLOW_USER_PASSWORD_AUTH"
  ]

  token_validity_units {
    access_token  = "hours"
    refresh_token = "days"
  }
  access_token_validity  = 1
  refresh_token_validity = 30
}

output "user_pool_id" { value = aws_cognito_user_pool.flowdesk.id }
output "user_pool_arn" { value = aws_cognito_user_pool.flowdesk.arn }
output "client_id" { value = aws_cognito_user_pool_client.web_client.id }
