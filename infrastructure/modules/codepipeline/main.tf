# S3 bucket to store pipeline artifacts between stages
resource "aws_s3_bucket" "pipeline_artifacts" {
  bucket = "flowdesk-pipeline-artifacts-${var.environment}-${var.data_aws_caller_identity_current.account_id}"
}

resource "aws_s3_bucket_versioning" "pipeline" {
  bucket = aws_s3_bucket.pipeline_artifacts.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_s3_bucket_public_access_block" "pipeline" {
  bucket                  = aws_s3_bucket.pipeline_artifacts.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# CodeStar connection to GitHub (you authenticate this in the console once)
resource "aws_codestarconnections_connection" "github" {
  name          = "flowdesk-github"
  provider_type = "GitHub"
}

resource "aws_codepipeline" "flowdesk" {
  name     = "flowdesk-pipeline-${var.environment}"
  role_arn = var.aws_iam_role_codepipeline.arn

  artifact_store {
    location = aws_s3_bucket.pipeline_artifacts.bucket
    type     = "S3"

    encryption_key {
      id   = var.aws_kms_key_flowdesk
      type = "KMS"
    }
  }

  # ---- STAGE 1: Source ----
  # Triggers when you push to main branch
  stage {
    name = "Source"

    action {
      name             = "GitHub_Source"
      category         = "Source"
      owner            = "AWS"
      provider         = "CodeStarSourceConnection"
      version          = "1"
      output_artifacts = ["source_output"]

      configuration = {
        ConnectionArn        = aws_codestarconnections_connection.github.arn
        FullRepositoryId     = "YOUR_GITHUB_USERNAME/flowdesk" # Change this
        BranchName           = "main"
        OutputArtifactFormat = "CODE_ZIP"
        DetectChanges        = true
      }
    }
  }

  # ---- STAGE 2: Build ----
  # CodeBuild runs tests, builds Docker images, pushes to ECR
  stage {
    name = "Build"

    action {
      name             = "Build_and_Push_Images"
      category         = "Build"
      owner            = "AWS"
      provider         = "CodeBuild"
      version          = "1"
      input_artifacts  = ["source_output"]
      output_artifacts = ["build_output"]

      configuration = {
        ProjectName = var.aws_codebuild_project_flowdesk.name
      }
    }
  }

  # ---- STAGE 3: Deploy to each ECS service ----
  stage {
    name = "Deploy"

    # Deploy all 4 services in parallel
    dynamic "action" {
      for_each = var.ecs_services
      content {
        name            = "Deploy_${replace(action.key, "-", "_")}"
        category        = "Deploy"
        owner           = "AWS"
        provider        = "CodeDeployToECS"
        version         = "1"
        input_artifacts = ["build_output"]
        run_order       = 1

        configuration = {
          ApplicationName                = var.aws_codedeploy_app_services[action.key].name
          DeploymentGroupName            = var.aws_codedeploy_deployment_group_services[action.key].deployment_group_name
          TaskDefinitionTemplateArtifact = "build_output"
          TaskDefinitionTemplatePath     = "taskdef-${action.key}.json"
          AppSpecTemplateArtifact        = "build_output"
          AppSpecTemplatePath            = "appspec-${action.key}.yml"
          Image1ArtifactName             = "build_output"
          Image1ContainerName            = "IMAGE1_NAME"
        }
      }
    }
  }
}

output "pipeline_name" { value = aws_codepipeline.flowdesk.name }
output "codestar_connection" { value = aws_codestarconnections_connection.github.arn }
