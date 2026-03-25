data "aws_iam_policy_document" "task_service_policy" {
  statement {
    actions = [
      "dynamodb:GetItem",
      "dynamodb:PutItem",
      "dynamodb:UpdateItem",
      "dynamodb:DeleteItem",
      "dynamodb:Query",
      "dynamodb:Scan"
    ]
    resources = [
      "arn:aws:dynamodb:${var.aws_region}:${data.aws_caller_identity.current.account_id}:table/flowdesk-tasks-${var.environment}"
    ]
  }
}

data "aws_iam_policy_document" "file_service_policy" {
  statement {
    actions = [
      "s3:GetObject",
      "s3:PutObject",
      "s3:DeleteObject",
      "s3:ListMultipartUploadParts",
      "s3:AbortMultipartUpload"
    ]
    resources = [
      "arn:aws:s3:::flowdesk-files-${var.environment}/*"
    ]
  }

  statement {
    actions = [
      "dynamodb:GetItem",
      "dynamodb:PutItem",
      "dynamodb:UpdateItem",
      "dynamodb:DeleteItem"
    ]
    resources = [
      "arn:aws:dynamodb:${var.aws_region}:${data.aws_caller_identity.current.account_id}:table/flowdesk-files-${var.environment}"
    ]
  }
}

data "aws_iam_policy_document" "analytics_service_policy" {
  statement {
    actions = [
      "firehose:PutRecord",
      "firehose:PutRecordBatch"
    ]
    resources = [
      "arn:aws:firehose:${var.aws_region}:${data.aws_caller_identity.current.account_id}:deliverystream/flowdesk-analytics-${var.environment}"
    ]
  }
}

resource "aws_iam_policy" "task_service" {
  name        = "flowdesk-task-service-policy-${var.environment}"
  description = "Least privilege policy for Task Service"
  policy      = data.aws_iam_policy_document.task_service_policy.json
}

resource "aws_iam_policy" "file_service" {
  name        = "flowdesk-file-service-policy-${var.environment}"
  description = "Least privilege policy for File Service"
  policy      = data.aws_iam_policy_document.file_service_policy.json
}

resource "aws_iam_policy" "analytics_service" {
  name        = "flowdesk-analytics-service-policy-${var.environment}"
  description = "Least privilege policy for Analytics Service"
  policy      = data.aws_iam_policy_document.analytics_service_policy.json
}
