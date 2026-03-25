output "aws_iam_role_firehose_role" { value = aws_iam_role.firehose_role }

output "aws_iam_role_eventbridge_firehose_role" { value = aws_iam_role.eventbridge_firehose_role }

output "lambda_exec_role_arn" {
  value = aws_iam_role.lambda_exec.arn
}

output "aws_iam_role_lambda_exec" { value = aws_iam_role.lambda_exec }
output "aws_iam_role_policy_attachment_lambda_basic" { value = aws_iam_role_policy_attachment.lambda_basic }
output "aws_iam_role_policy_attachment_xray" { value = aws_iam_role_policy_attachment.xray }
output "aws_iam_policy_lambda_custom" { value = aws_iam_policy.lambda_custom }
output "aws_iam_role_policy_attachment_lambda_custom" { value = aws_iam_role_policy_attachment.lambda_custom }
output "aws_iam_policy_firehose_policy" { value = aws_iam_policy.firehose_policy }
output "aws_iam_role_policy_attachment_firehose_policy" { value = aws_iam_role_policy_attachment.firehose_policy }
output "aws_iam_policy_eb_firehose_policy" { value = aws_iam_policy.eb_firehose_policy }
output "aws_iam_role_policy_attachment_eb_firehose" { value = aws_iam_role_policy_attachment.eb_firehose }
