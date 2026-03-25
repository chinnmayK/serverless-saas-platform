# Control Plane Stack
# This stack contains management, tenant onboarding, and billing resources

module "cognito" {
  source               = "../../modules/cognito"
  environment          = var.environment
  pre_token_lambda_zip = "${path.root}/../../../control-plane/tenant-service/preTokenHandler.zip"
  lambda_exec_role_arn = module.iam.lambda_exec_role_arn
  aws_region           = var.aws_region
  project_name         = var.project_name
}

module "tenant_service" {
  source        = "../../modules/lambda"
  function_name = "flowdesk-tenant-service-${var.environment}"
  project_name  = var.project_name
  environment   = var.environment
  aws_region    = var.aws_region
  handler       = "handler.handler"
  filename      = "${path.module}/tenant-service.zip"
  role_arn      = module.iam.lambda_exec_role_arn
  environment_vars = {
    ONBOARDING_STATE_MACHINE_ARN = "arn:aws:states:${var.aws_region}:${data.aws_caller_identity.current.account_id}:stateMachine:flowdesk-tenant-onboarding-${var.environment}"
  }
}

module "billing_service" {
  source        = "../../modules/lambda"
  function_name = "flowdesk-billing-service-${var.environment}"
  project_name  = var.project_name
  environment   = var.environment
  aws_region    = var.aws_region
  handler       = "billing.handler"
  filename      = "${path.module}/billing-service.zip"
  role_arn      = module.iam.lambda_exec_role_arn
  environment_vars = {
    FILES_BUCKET = module.s3.bucket_name
  }
}

module "provisioning_service" {
  source        = "../../modules/lambda"
  function_name = "flowdesk-provisioning-service-${var.environment}"
  project_name  = var.project_name
  environment   = var.environment
  aws_region    = var.aws_region
  handler       = "handler.provisionTenant"
  filename      = "${path.module}/provisioning-service.zip"
  role_arn      = module.iam.lambda_exec_role_arn
  environment_vars = {
    ONBOARDING_STATE_MACHINE_ARN = "arn:aws:states:${var.aws_region}:${data.aws_caller_identity.current.account_id}:stateMachine:flowdesk-tenant-onboarding-${var.environment}"
    EVENT_BUS_NAME               = "flowdesk-events"
  }
}

module "cp_user_service" {
  source           = "../../modules/lambda"
  function_name    = "flowdesk-cp-user-service-${var.environment}"
  project_name     = var.project_name
  environment      = var.environment
  aws_region       = var.aws_region
  handler          = "handler.handler"
  filename         = "${path.module}/user-service.zip"
  role_arn         = module.iam.lambda_exec_role_arn
  environment_vars = {}
}

module "plugin_service" {
  source           = "../../modules/lambda"
  function_name    = "flowdesk-plugin-service-${var.environment}"
  project_name     = var.project_name
  environment      = var.environment
  aws_region       = var.aws_region
  handler          = "pluginExecutor.handler"
  filename         = "${path.module}/plugin-service.zip"
  role_arn         = module.iam.lambda_exec_role_arn
  environment_vars = {}
}

module "onboarding_workflow" {
  source      = "../../modules/stepfunctions"
  environment = var.environment

  definition_file = "${path.root}/../../../workflows/deployment/onboard-user.json"
  template_vars = {
    create_tenant_lambda_arn      = module.tenant_service.function_arn
    setup_subscription_lambda_arn = module.billing_service.function_arn
    enable_features_lambda_arn    = module.feature_service.function_arn
  }

  create_tenant_lambda_arn      = module.tenant_service.function_arn
  create_user_lambda_arn        = module.cp_user_service.function_arn
  setup_subscription_lambda_arn = module.billing_service.function_arn
  enable_features_lambda_arn    = module.feature_service.function_arn
  send_email_lambda_arn         = module.tenant_service.function_arn # Placeholder

  # Billing Cycle
  list_tenants_lambda_arn      = module.billing_service.function_arn
  calculate_billing_lambda_arn = module.billing_service.function_arn
  generate_invoice_lambda_arn  = module.billing_service.function_arn
  process_payment_lambda_arn   = module.billing_service.function_arn

  aws_region   = var.aws_region
  project_name = var.project_name
}

module "control_plane_api" {
  source      = "../../modules/apigateway"
  environment = var.environment
  aws_region  = var.aws_region

  name         = "flowdesk-control-plane-${var.environment}"
  project_name = var.project_name
  description  = "Internal management API — not exposed to customers"

  routes = {
    "POST /admin/tenants"          = module.tenant_service.function_arn
    "PUT /admin/tenants/{id}/plan" = module.billing_service.function_arn
    "POST /admin/features"         = module.feature_service.function_arn
  }

  public_routes = {
    "POST /signup" = module.tenant_service.function_arn
  }

  cognito_user_pool_id = module.cognito.user_pool_id
  cognito_client_id    = module.cognito.client_id
}
