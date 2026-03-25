# Data Plane Stack
# This stack contains the core product services and customer-facing APIs

module "task_service" {
  source           = "../../modules/lambda"
  function_name    = "flowdesk-task-service-${var.environment}"
  project_name     = var.project_name
  environment      = var.environment
  aws_region       = var.aws_region
  handler          = "handler.handler"
  filename         = "${path.module}/task-service.zip"
  role_arn         = module.iam.lambda_exec_role_arn
  environment_vars = {}
}

module "file_service" {
  source        = "../../modules/lambda"
  function_name = "flowdesk-file-service-${var.environment}"
  project_name  = var.project_name
  environment   = var.environment
  aws_region    = var.aws_region
  handler       = "handler.handler"
  filename      = "${path.module}/file-service.zip"
  role_arn      = module.iam.lambda_exec_role_arn
  environment_vars = {
    FILES_BUCKET = module.s3.bucket_name
  }
}

module "user_service" {
  source           = "../../modules/lambda"
  function_name    = "flowdesk-user-service-${var.environment}"
  project_name     = var.project_name
  environment      = var.environment
  aws_region       = var.aws_region
  handler          = "handler.handler"
  filename         = "${path.module}/user-service.zip"
  role_arn         = module.iam.lambda_exec_role_arn
  environment_vars = {}
}

module "analytics_service" {
  source           = "../../modules/lambda"
  function_name    = "flowdesk-analytics-service-${var.environment}"
  project_name     = var.project_name
  environment      = var.environment
  aws_region       = var.aws_region
  handler          = "handler.handler"
  filename         = "${path.module}/analytics-service.zip"
  role_arn         = module.iam.lambda_exec_role_arn
  environment_vars = {}
}

module "data_plane_api" {
  source      = "../../modules/apigateway"
  environment = var.environment
  aws_region  = var.aws_region

  name         = "flowdesk-data-plane-${var.environment}"
  project_name = var.project_name
  description  = "Customer-facing product API"

  routes = {
    "GET /tasks"         = module.task_service.function_arn
    "POST /tasks"        = module.task_service.function_arn
    "POST /files/upload" = module.file_service.function_arn
    "GET /users"         = module.user_service.function_arn
    "GET /analytics"     = module.analytics_service.function_arn
  }

  cognito_user_pool_id = module.cognito.user_pool_id
  cognito_client_id    = module.cognito.client_id
}

module "alb" {
  source              = "../../modules/alb"
  module_vpc          = module.vpc
  environment         = var.environment
  aws_region          = var.aws_region
  project_name        = var.project_name
  ecs_services        = local.ecs_services
  acm_certificate_arn = var.acm_certificate_arn
}

module "ecs" {
  source                      = "../../modules/ecs"
  aws_ecr_repository_services = module.ecr.aws_ecr_repository_services
  aws_iam_role_ecs_execution  = module.pipeline_iam.aws_iam_role_ecs_execution
  module_s3                   = module.s3
  aws_iam_role_ecs_task       = module.pipeline_iam.aws_iam_role_ecs_task
  module_vpc                  = module.vpc
  aws_lb_target_group_blue    = module.alb.aws_lb_target_group_blue
  aws_lb_listener_https       = module.alb.aws_lb_listener_https
  environment                 = var.environment
  aws_region                  = var.aws_region
  project_name                = var.project_name
  ecs_services                = local.ecs_services
}

module "ecr" {
  source               = "../../modules/ecr"
  aws_kms_key_flowdesk = module.encryption.kms_key_arn
  environment          = var.environment
  aws_region           = var.aws_region
  project_name         = var.project_name
  ecs_services         = local.ecs_services
}

module "cloudfront" {
  source                     = "../../modules/cloudfront"
  aws_wafv2_web_acl_flowdesk = module.waf.aws_wafv2_web_acl_flowdesk
  module_data_plane_api      = module.data_plane_api
  environment                = var.environment
  aws_region                 = var.aws_region
  project_name               = var.project_name
}
