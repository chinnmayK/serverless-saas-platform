locals {
  ecs_services = {
    task-service = {
      cpu    = 256
      memory = 512
      port   = 3000
    }
    file-service = {
      cpu    = 256
      memory = 512
      port   = 3000
    }
    user-service = {
      cpu    = 256
      memory = 512
      port   = 3000
    }
    analytics-service = {
      cpu    = 256
      memory = 512
      port   = 3000
    }
  }
}

terraform {
  backend "s3" {
    bucket         = "flowdesk-terraform-state-202533520289"
    key            = "dev/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "flowdesk-terraform-lock"
    encrypt        = true
  }
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    archive = {
      source  = "hashicorp/archive"
      version = "~> 2.4"
    }
  }
  required_version = ">= 1.5"
}

provider "aws" {
  region = var.aws_region
  default_tags {
    tags = {
      Project     = "flowdesk"
      Environment = var.environment
      ManagedBy   = "terraform"
    }
  }
}

data "aws_caller_identity" "current" {}

# Create a dummy zip file for Lambda modules if real code isn't provided
data "archive_file" "dummy" {
  type        = "zip"
  output_path = "${path.module}/dummy.zip"
  source {
    content  = "exports.handler = async () => ({ statusCode: 200, body: 'dummy' });"
    filename = "index.js"
  }
}

module "vpc" {
  source       = "../../modules/vpc"
  environment  = var.environment
  aws_region   = var.aws_region
  project_name = var.project_name
}

module "dynamodb" {
  source       = "../../modules/dynamodb"
  kms_key_arn  = module.encryption.kms_key_arn
  environment  = var.environment
  aws_region   = var.aws_region
  project_name = var.project_name
}

module "s3" {
  source       = "../../modules/s3"
  environment  = var.environment
  account_id   = data.aws_caller_identity.current.account_id
  kms_key_arn  = module.encryption.kms_key_arn
  aws_region   = var.aws_region
  project_name = var.project_name
}

module "encryption" {
  source       = "../../modules/encryption"
  environment  = var.environment
  aws_region   = var.aws_region
  project_name = var.project_name
}

module "iam" {
  source       = "../../modules/iam"
  environment  = var.environment
  aws_region   = var.aws_region
  project_name = var.project_name
}

module "waf" {
  source       = "../../modules/waf"
  environment  = var.environment
  aws_region   = var.aws_region
  project_name = var.project_name
}

module "s3_data_lake" {
  source                           = "../../modules/s3_data_lake"
  data_aws_caller_identity_current = data.aws_caller_identity.current
  aws_kms_key_flowdesk             = module.encryption.kms_key_arn
  environment                      = var.environment
  aws_region                       = var.aws_region
  project_name                     = var.project_name
}

module "analytics_pipeline" {
  source                     = "../../modules/analytics_pipeline"
  aws_s3_bucket_data_lake    = module.s3_data_lake.aws_s3_bucket_data_lake
  aws_iam_role_firehose_role = module.iam.aws_iam_role_firehose_role
  environment                = var.environment
  aws_region                 = var.aws_region
  project_name               = var.project_name
}

module "kinesis" {
  source                     = "../../modules/kinesis"
  aws_s3_bucket_data_lake    = module.s3_data_lake.aws_s3_bucket_data_lake
  aws_iam_role_firehose_role = module.iam.aws_iam_role_firehose_role
  environment                = var.environment
  aws_region                 = var.aws_region
  project_name               = var.project_name
}

module "eventbus" {
  source                                          = "../../modules/eventbus"
  aws_iam_role_eventbridge_firehose_role          = module.iam.aws_iam_role_eventbridge_firehose_role
  module_webhook_dispatcher                       = module.webhook_dispatcher
  aws_kinesis_firehose_delivery_stream_audit_logs = module.kinesis.aws_kinesis_firehose_delivery_stream_audit_logs
  module_billing_service = {
    tenant_job_worker_arn  = module.tenant_job_worker.function_arn
    tenant_job_worker_name = module.tenant_job_worker.function_name
  }
  environment  = var.environment
  aws_region   = var.aws_region
  project_name = var.project_name
}

module "feature_service" {
  source           = "../../modules/lambda"
  function_name    = "flowdesk-feature-service-${var.environment}"
  project_name     = var.project_name
  environment      = var.environment
  aws_region       = var.aws_region
  handler          = "handler.handler"
  filename         = "${path.module}/feature-service.zip"
  role_arn         = module.iam.lambda_exec_role_arn
  environment_vars = {}
}

module "tenant_job_worker" {
  source        = "../../modules/lambda"
  function_name = "flowdesk-tenant-job-worker-${var.environment}"
  project_name  = var.project_name
  environment   = var.environment
  aws_region    = var.aws_region
  handler       = "tenantJobWorker.handler"
  filename      = "${path.module}/billing-service.zip"
  role_arn      = module.iam.lambda_exec_role_arn
  environment_vars = {
    EVENT_BUS_NAME = "flowdesk-events"
  }
}

module "webhook_dispatcher" {
  source        = "../../modules/lambda"
  function_name = "flowdesk-webhook-dispatcher-${var.environment}"
  project_name  = var.project_name
  environment   = var.environment
  aws_region    = var.aws_region
  handler       = "webhookDispatcher.handler"
  filename      = "${path.module}/billing-service.zip"
  role_arn      = module.iam.lambda_exec_role_arn
  environment_vars = {
    EVENT_BUS_NAME = "flowdesk-events"
  }
}

module "monitoring" {
  source       = "../../modules/monitoring"
  environment  = var.environment
  aws_region   = var.aws_region
  project_name = var.project_name
}

# Pipeline Resources
module "github_oidc" {
  source       = "../../modules/github_oidc"
  environment  = var.environment
  aws_region   = var.aws_region
  project_name = var.project_name
}

module "codebuild" {
  source                           = "../../modules/codebuild"
  data_aws_caller_identity_current = data.aws_caller_identity.current
  aws_iam_role_codebuild           = module.pipeline_iam.aws_iam_role_codebuild
  aws_ecs_cluster_flowdesk         = module.ecs.aws_ecs_cluster_flowdesk
  environment                      = var.environment
  aws_region                       = var.aws_region
  project_name                     = var.project_name
}

module "codedeploy" {
  source                    = "../../modules/codedeploy"
  aws_lb_target_group_blue  = module.alb.aws_lb_target_group_blue
  aws_iam_role_codedeploy   = module.pipeline_iam.aws_iam_role_codedeploy
  aws_lb_target_group_green = module.alb.aws_lb_target_group_green
  aws_lb_listener_https     = module.alb.aws_lb_listener_https
  aws_lb_flowdesk           = module.alb.aws_lb_flowdesk
  aws_ecs_cluster_flowdesk  = module.ecs.aws_ecs_cluster_flowdesk
  environment               = var.environment
  aws_region                = var.aws_region
  project_name              = var.project_name
  ecs_services              = local.ecs_services
}

module "codepipeline" {
  source                                   = "../../modules/codepipeline"
  aws_codedeploy_deployment_group_services = module.codedeploy.aws_codedeploy_deployment_group_services
  aws_codebuild_project_flowdesk           = module.codebuild.aws_codebuild_project_flowdesk
  aws_codedeploy_app_services              = module.codedeploy.aws_codedeploy_app_services
  aws_kms_key_flowdesk                     = module.encryption.kms_key_arn
  aws_iam_role_codepipeline                = module.pipeline_iam.aws_iam_role_codepipeline
  data_aws_caller_identity_current         = data.aws_caller_identity.current
  environment                              = var.environment
  aws_region                               = var.aws_region
  project_name                             = var.project_name
  ecs_services                             = local.ecs_services
}

module "pipeline_iam" {
  source                                    = "../../modules/pipeline_iam"
  aws_codestarconnections_connection_github = module.codepipeline.aws_codestarconnections_connection_github
  aws_s3_bucket_pipeline_artifacts          = module.codepipeline.aws_s3_bucket_pipeline_artifacts
  aws_kms_key_flowdesk                      = module.encryption.kms_key_arn
  aws_ecr_repository_services               = module.ecr.aws_ecr_repository_services
  aws_codebuild_project_flowdesk            = module.codebuild.aws_codebuild_project_flowdesk
  environment                               = var.environment
  aws_region                                = var.aws_region
  project_name                              = var.project_name
}

module "secrets" {
  source       = "../../modules/secrets"
  environment  = var.environment
  aws_region   = var.aws_region
  project_name = var.project_name
}
