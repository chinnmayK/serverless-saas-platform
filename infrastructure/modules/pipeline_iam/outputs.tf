
output "aws_iam_role_codebuild" { value = aws_iam_role.codebuild }

output "aws_iam_role_codedeploy" { value = aws_iam_role.codedeploy }

output "aws_iam_role_codepipeline" { value = aws_iam_role.codepipeline }

output "aws_iam_role_ecs_execution" { value = aws_iam_role.ecs_execution }

output "aws_iam_role_ecs_task" { value = aws_iam_role.ecs_task }

output "aws_iam_role_policy_codepipeline" { value = aws_iam_role_policy.codepipeline }
output "aws_iam_role_policy_codebuild" { value = aws_iam_role_policy.codebuild }
output "aws_iam_role_policy_attachment_codedeploy_ecs" { value = aws_iam_role_policy_attachment.codedeploy_ecs }
output "aws_iam_role_policy_attachment_ecs_execution" { value = aws_iam_role_policy_attachment.ecs_execution }
output "aws_iam_role_policy_ecs_execution_ecr" { value = aws_iam_role_policy.ecs_execution_ecr }
output "aws_iam_role_policy_ecs_task" { value = aws_iam_role_policy.ecs_task }
