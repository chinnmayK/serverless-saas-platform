

# One ECR repo per service
resource "aws_ecr_repository" "services" {
  for_each = toset(keys(var.ecs_services))

  name                 = "flowdesk/${each.key}"
  image_tag_mutability = "MUTABLE"

  image_scanning_configuration {
    scan_on_push = true # Automatically scan images for CVEs on push
  }

  encryption_configuration {
    encryption_type = "KMS"
    kms_key         = var.aws_kms_key_flowdesk
  }

  tags = {
    Service = each.key
  }
}

# Lifecycle policy — keep only last 10 images to control storage costs
resource "aws_ecr_lifecycle_policy" "services" {
  for_each   = aws_ecr_repository.services
  repository = each.value.name

  policy = jsonencode({
    rules = [
      {
        rulePriority = 1
        description  = "Keep last 10 images"
        selection = {
          tagStatus   = "any"
          countType   = "imageCountMoreThan"
          countNumber = 10
        }
        action = { type = "expire" }
      }
    ]
  })
}

output "ecr_repo_urls" {
  value = { for k, v in aws_ecr_repository.services : k => v.repository_url }
}
