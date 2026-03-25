resource "aws_codebuild_project" "flowdesk" {
  name          = "flowdesk-build-${var.environment}"
  description   = "Build Docker images for FlowDesk services and push to ECR"
  build_timeout = 20 # minutes
  service_role  = var.aws_iam_role_codebuild.arn

  artifacts {
    type = "CODEPIPELINE"
  }

  cache {
    type  = "LOCAL"
    modes = ["LOCAL_DOCKER_LAYER_CACHE", "LOCAL_SOURCE_CACHE"]
  }

  environment {
    compute_type                = "BUILD_GENERAL1_SMALL"
    image                       = "aws/codebuild/standard:7.0"
    type                        = "LINUX_CONTAINER"
    image_pull_credentials_type = "CODEBUILD"
    privileged_mode             = true # Required for Docker builds

    environment_variable {
      name  = "AWS_ACCOUNT_ID"
      value = var.data_aws_caller_identity_current.account_id
    }

    environment_variable {
      name  = "AWS_DEFAULT_REGION"
      value = var.aws_region
    }

    environment_variable {
      name  = "ENVIRONMENT"
      value = var.environment
    }

    environment_variable {
      name  = "ECR_REGISTRY"
      value = "${var.data_aws_caller_identity_current.account_id}.dkr.ecr.${var.aws_region}.amazonaws.com"
    }

    environment_variable {
      name  = "ECS_CLUSTER"
      value = var.aws_ecs_cluster_flowdesk.name
    }
  }

  source {
    type      = "CODEPIPELINE"
    buildspec = "buildspec.yml"
  }

  logs_config {
    cloudwatch_logs {
      group_name  = "/aws/codebuild/flowdesk-${var.environment}"
      stream_name = "build-logs"
    }
  }
}

resource "aws_cloudwatch_log_group" "codebuild" {
  name              = "/aws/codebuild/flowdesk-${var.environment}"
  retention_in_days = 14
}
