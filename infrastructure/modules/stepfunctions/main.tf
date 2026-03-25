resource "aws_sfn_state_machine" "tenant_onboarding" {
  name     = "flowdesk-tenant-onboarding-${var.environment}"
  role_arn = aws_iam_role.sfn_role.arn

  definition = templatefile(var.definition_file, var.template_vars)
}

resource "aws_sfn_state_machine" "billing_cycle" {
  count    = var.billing_definition_file != "" ? 1 : 0
  name     = "flowdesk-billing-cycle-${var.environment}"
  role_arn = aws_iam_role.sfn_role.arn

  definition = templatefile(var.billing_definition_file, var.billing_template_vars)
}

resource "aws_iam_role" "sfn_role" {
  name = "flowdesk-sfn-role-${var.environment}"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action    = "sts:AssumeRole"
      Effect    = "Allow"
      Principal = { Service = "states.amazonaws.com" }
    }]
  })
}

resource "aws_iam_role_policy" "sfn_policy" {
  name = "flowdesk-sfn-policy-${var.environment}"
  role = aws_iam_role.sfn_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["lambda:InvokeFunction"]
        Resource = "*" # Restrict to specific ARNs in production
      }
    ]
  })
}
