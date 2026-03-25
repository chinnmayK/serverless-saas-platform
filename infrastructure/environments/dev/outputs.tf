# Root Environment Outputs

# --- vpc (vpc) ---
output "vpc_aws_vpc_flowdesk" { value = module.vpc.aws_vpc_flowdesk }
output "vpc_aws_subnet_public" { value = module.vpc.aws_subnet_public }
output "vpc_aws_internet_gateway_igw" { value = module.vpc.aws_internet_gateway_igw }
output "vpc_aws_route_table_public" { value = module.vpc.aws_route_table_public }
output "vpc_aws_route_table_association_public" { value = module.vpc.aws_route_table_association_public }
output "vpc_aws_security_group_alb" { value = module.vpc.aws_security_group_alb }
output "vpc_aws_security_group_ecs_tasks" { value = module.vpc.aws_security_group_ecs_tasks }

# --- dynamodb (dynamodb) ---
output "dynamodb_aws_dynamodb_table_tenants" { value = module.dynamodb.aws_dynamodb_table_tenants }
output "dynamodb_aws_dynamodb_table_users" { value = module.dynamodb.aws_dynamodb_table_users }
output "dynamodb_aws_dynamodb_table_tasks" { value = module.dynamodb.aws_dynamodb_table_tasks }
output "dynamodb_aws_dynamodb_table_files" { value = module.dynamodb.aws_dynamodb_table_files }
output "dynamodb_aws_dynamodb_table_usage" { value = module.dynamodb.aws_dynamodb_table_usage }
output "dynamodb_aws_dynamodb_table_features" { value = module.dynamodb.aws_dynamodb_table_features }
output "dynamodb_aws_dynamodb_table_subscriptions" { value = module.dynamodb.aws_dynamodb_table_subscriptions }
output "dynamodb_aws_dynamodb_table_webhooks" { value = module.dynamodb.aws_dynamodb_table_webhooks }
output "dynamodb_aws_dynamodb_table_plugins" { value = module.dynamodb.aws_dynamodb_table_plugins }

# --- s3 (s3) ---
output "s3_aws_s3_bucket_flowdesk_files" { value = module.s3.aws_s3_bucket_flowdesk_files }
output "s3_aws_s3_bucket_server_side_encryption_configuration_files" {
  value     = module.s3.aws_s3_bucket_server_side_encryption_configuration_files
  sensitive = true
}
output "s3_aws_s3_bucket_public_access_block_block" { value = module.s3.aws_s3_bucket_public_access_block_block }
output "s3_aws_s3_bucket_cors_configuration_cors" {
  value     = module.s3.aws_s3_bucket_cors_configuration_cors
  sensitive = true
}

# --- cognito (cognito) ---
output "cognito_aws_lambda_function_pre_token" {
  value     = module.cognito.aws_lambda_function_pre_token
  sensitive = true
}
output "cognito_aws_lambda_permission_cognito_invoke" { value = module.cognito.aws_lambda_permission_cognito_invoke }
output "cognito_aws_cognito_user_pool_flowdesk" { value = module.cognito.aws_cognito_user_pool_flowdesk }
output "cognito_aws_cognito_user_pool_client_web_client" {
  value     = module.cognito.aws_cognito_user_pool_client_web_client
  sensitive = true
}

# --- tenant_service (lambda) ---
output "tenant_service_aws_lambda_function_this" { value = module.tenant_service.aws_lambda_function_this }

# --- billing_service (lambda) ---
output "billing_service_aws_lambda_function_this" { value = module.billing_service.aws_lambda_function_this }

# --- feature_service (lambda) ---
output "feature_service_aws_lambda_function_this" { value = module.feature_service.aws_lambda_function_this }

# --- task_service (lambda) ---
output "task_service_aws_lambda_function_this" { value = module.task_service.aws_lambda_function_this }

# --- file_service (lambda) ---
output "file_service_aws_lambda_function_this" { value = module.file_service.aws_lambda_function_this }

# --- user_service (lambda) ---
output "user_service_aws_lambda_function_this" { value = module.user_service.aws_lambda_function_this }

# --- analytics_service (lambda) ---
output "analytics_service_aws_lambda_function_this" { value = module.analytics_service.aws_lambda_function_this }

# --- webhook_dispatcher (lambda) ---
output "webhook_dispatcher_aws_lambda_function_this" { value = module.webhook_dispatcher.aws_lambda_function_this }

# --- provisioning_service (lambda) ---
output "provisioning_service_aws_lambda_function_this" { value = module.provisioning_service.aws_lambda_function_this }

# --- plugin_service (lambda) ---
output "plugin_service_aws_lambda_function_this" { value = module.plugin_service.aws_lambda_function_this }

# --- cp_user_service (lambda) ---
output "cp_user_service_aws_lambda_function_this" { value = module.cp_user_service.aws_lambda_function_this }

# --- onboarding_workflow (stepfunctions) ---
output "onboarding_workflow_state_machine_arn" { value = module.onboarding_workflow.onboarding_state_machine_arn }
output "billing_workflow_state_machine_arn" { value = module.onboarding_workflow.billing_state_machine_arn }
output "onboarding_workflow_aws_sfn_state_machine_tenant_onboarding" { value = module.onboarding_workflow.aws_sfn_state_machine_tenant_onboarding }
output "onboarding_workflow_aws_iam_role_sfn_role" { value = module.onboarding_workflow.aws_iam_role_sfn_role }
output "onboarding_workflow_aws_iam_role_policy_sfn_policy" { value = module.onboarding_workflow.aws_iam_role_policy_sfn_policy }

# --- control_plane_api (apigateway) ---
output "control_plane_api_aws_apigatewayv2_api_flowdesk" { value = module.control_plane_api.aws_apigatewayv2_api_flowdesk }
output "control_plane_api_aws_apigatewayv2_authorizer_cognito" { value = module.control_plane_api.aws_apigatewayv2_authorizer_cognito }
output "control_plane_api_aws_apigatewayv2_stage_default" { value = module.control_plane_api.aws_apigatewayv2_stage_default }
output "control_plane_api_aws_cloudwatch_log_group_api_logs" { value = module.control_plane_api.aws_cloudwatch_log_group_api_logs }

# --- data_plane_api (apigateway) ---
output "data_plane_api_aws_apigatewayv2_api_flowdesk" { value = module.data_plane_api.aws_apigatewayv2_api_flowdesk }
output "data_plane_api_aws_apigatewayv2_authorizer_cognito" { value = module.data_plane_api.aws_apigatewayv2_authorizer_cognito }
output "data_plane_api_aws_apigatewayv2_stage_default" { value = module.data_plane_api.aws_apigatewayv2_stage_default }
output "data_plane_api_aws_cloudwatch_log_group_api_logs" { value = module.data_plane_api.aws_cloudwatch_log_group_api_logs }

# --- alb (alb) ---
output "alb_aws_lb_target_group_blue" { value = module.alb.aws_lb_target_group_blue }
output "alb_aws_lb_target_group_green" { value = module.alb.aws_lb_target_group_green }
output "alb_aws_lb_listener_https" { value = module.alb.aws_lb_listener_https }
output "alb_aws_lb_flowdesk" { value = module.alb.aws_lb_flowdesk }
output "alb_aws_lb_listener_http" { value = module.alb.aws_lb_listener_http }
output "alb_aws_lb_listener_rule_tasks" { value = module.alb.aws_lb_listener_rule_tasks }
output "alb_aws_lb_listener_rule_files" { value = module.alb.aws_lb_listener_rule_files }
output "alb_aws_lb_listener_rule_users" { value = module.alb.aws_lb_listener_rule_users }
output "alb_aws_lb_listener_rule_analytics" { value = module.alb.aws_lb_listener_rule_analytics }

# --- analytics_pipeline (analytics_pipeline) ---
output "analytics_pipeline_aws_kinesis_stream_analytics" { value = module.analytics_pipeline.aws_kinesis_stream_analytics }
output "analytics_pipeline_aws_kinesis_firehose_delivery_stream_analytics" { value = module.analytics_pipeline.aws_kinesis_firehose_delivery_stream_analytics }

# --- cloudfront (cloudfront) ---
output "cloudfront_aws_cloudfront_distribution_flowdesk" { value = module.cloudfront.aws_cloudfront_distribution_flowdesk }

# --- codebuild (codebuild) ---
output "codebuild_aws_codebuild_project_flowdesk" { value = module.codebuild.aws_codebuild_project_flowdesk }
output "codebuild_aws_cloudwatch_log_group_codebuild" { value = module.codebuild.aws_cloudwatch_log_group_codebuild }

# --- codedeploy (codedeploy) ---
output "codedeploy_aws_codedeploy_deployment_group_services" { value = module.codedeploy.aws_codedeploy_deployment_group_services }
output "codedeploy_aws_codedeploy_app_services" { value = module.codedeploy.aws_codedeploy_app_services }
output "codedeploy_aws_cloudwatch_metric_alarm_ecs_5xx" { value = module.codedeploy.aws_cloudwatch_metric_alarm_ecs_5xx }

# --- codepipeline (codepipeline) ---
output "codepipeline_aws_codestarconnections_connection_github" { value = module.codepipeline.aws_codestarconnections_connection_github }
output "codepipeline_aws_s3_bucket_pipeline_artifacts" { value = module.codepipeline.aws_s3_bucket_pipeline_artifacts }
output "codepipeline_aws_s3_bucket_versioning_pipeline" { value = module.codepipeline.aws_s3_bucket_versioning_pipeline }
output "codepipeline_aws_s3_bucket_public_access_block_pipeline" { value = module.codepipeline.aws_s3_bucket_public_access_block_pipeline }
output "codepipeline_aws_codepipeline_flowdesk" { value = module.codepipeline.aws_codepipeline_flowdesk }

# --- ecr (ecr) ---
output "ecr_aws_ecr_repository_services" { value = module.ecr.aws_ecr_repository_services }
output "ecr_aws_ecr_lifecycle_policy_services" { value = module.ecr.aws_ecr_lifecycle_policy_services }

# --- ecs (ecs) ---
output "ecs_aws_ecs_cluster_flowdesk" { value = module.ecs.aws_ecs_cluster_flowdesk }
output "ecs_aws_ecs_cluster_capacity_providers_fargate" { value = module.ecs.aws_ecs_cluster_capacity_providers_fargate }
output "ecs_aws_cloudwatch_log_group_ecs" { value = module.ecs.aws_cloudwatch_log_group_ecs }
output "ecs_aws_ecs_task_definition_services" { value = module.ecs.aws_ecs_task_definition_services }
output "ecs_aws_ecs_service_services" { value = module.ecs.aws_ecs_service_services }
output "ecs_aws_appautoscaling_target_ecs" { value = module.ecs.aws_appautoscaling_target_ecs }
output "ecs_aws_appautoscaling_policy_cpu" { value = module.ecs.aws_appautoscaling_policy_cpu }

# --- encryption (encryption) ---
output "encryption_kms_key_arn" {
  value     = module.encryption.kms_key_arn
  sensitive = true
}
output "encryption_aws_kms_key_flowdesk" {
  value     = module.encryption.aws_kms_key_flowdesk
  sensitive = true
}

# --- eventbus (eventbus) ---
output "eventbus_aws_cloudwatch_event_bus_flowdesk" { value = module.eventbus.aws_cloudwatch_event_bus_flowdesk }
output "eventbus_aws_cloudwatch_event_rule_webhook_rule" { value = module.eventbus.aws_cloudwatch_event_rule_webhook_rule }
output "eventbus_aws_cloudwatch_event_target_webhook_lambda" { value = module.eventbus.aws_cloudwatch_event_target_webhook_lambda }
output "eventbus_aws_cloudwatch_event_rule_audit_rule" { value = module.eventbus.aws_cloudwatch_event_rule_audit_rule }
output "eventbus_aws_cloudwatch_event_target_audit_firehose" { value = module.eventbus.aws_cloudwatch_event_target_audit_firehose }

# --- github_oidc (github_oidc) ---
output "github_oidc_aws_iam_openid_connect_provider_github" { value = module.github_oidc.aws_iam_openid_connect_provider_github }
output "github_oidc_aws_iam_role_github_deploy" { value = module.github_oidc.aws_iam_role_github_deploy }
output "github_oidc_aws_iam_role_policy_attachment_github_deploy" { value = module.github_oidc.aws_iam_role_policy_attachment_github_deploy }

# --- iam (iam) ---
output "iam_aws_iam_role_firehose_role" { value = module.iam.aws_iam_role_firehose_role }
output "iam_aws_iam_role_eventbridge_firehose_role" { value = module.iam.aws_iam_role_eventbridge_firehose_role }
output "iam_lambda_exec_role_arn" { value = module.iam.lambda_exec_role_arn }
output "iam_aws_iam_role_lambda_exec" { value = module.iam.aws_iam_role_lambda_exec }
output "iam_aws_iam_role_policy_attachment_lambda_basic" { value = module.iam.aws_iam_role_policy_attachment_lambda_basic }
output "iam_aws_iam_role_policy_attachment_xray" { value = module.iam.aws_iam_role_policy_attachment_xray }
output "iam_aws_iam_policy_lambda_custom" { value = module.iam.aws_iam_policy_lambda_custom }
output "iam_aws_iam_role_policy_attachment_lambda_custom" { value = module.iam.aws_iam_role_policy_attachment_lambda_custom }
output "iam_aws_iam_policy_firehose_policy" { value = module.iam.aws_iam_policy_firehose_policy }
output "iam_aws_iam_role_policy_attachment_firehose_policy" { value = module.iam.aws_iam_role_policy_attachment_firehose_policy }
output "iam_aws_iam_policy_eb_firehose_policy" { value = module.iam.aws_iam_policy_eb_firehose_policy }
output "iam_aws_iam_role_policy_attachment_eb_firehose" { value = module.iam.aws_iam_role_policy_attachment_eb_firehose }

# --- kinesis (kinesis) ---
output "kinesis_aws_kinesis_firehose_delivery_stream_audit_logs" { value = module.kinesis.aws_kinesis_firehose_delivery_stream_audit_logs }

# --- monitoring (monitoring) ---
output "monitoring_aws_cloudwatch_metric_alarm_lambda_errors" { value = module.monitoring.aws_cloudwatch_metric_alarm_lambda_errors }
output "monitoring_aws_cloudwatch_metric_alarm_api_5xx" { value = module.monitoring.aws_cloudwatch_metric_alarm_api_5xx }
output "monitoring_aws_sns_topic_alerts" { value = module.monitoring.aws_sns_topic_alerts }
output "monitoring_aws_cloudwatch_log_group_services" { value = module.monitoring.aws_cloudwatch_log_group_services }

# --- pipeline_iam (pipeline_iam) ---
output "pipeline_iam_aws_iam_role_codebuild" { value = module.pipeline_iam.aws_iam_role_codebuild }
output "pipeline_iam_aws_iam_role_codedeploy" { value = module.pipeline_iam.aws_iam_role_codedeploy }
output "pipeline_iam_aws_iam_role_codepipeline" { value = module.pipeline_iam.aws_iam_role_codepipeline }
output "pipeline_iam_aws_iam_role_ecs_execution" { value = module.pipeline_iam.aws_iam_role_ecs_execution }
output "pipeline_iam_aws_iam_role_ecs_task" { value = module.pipeline_iam.aws_iam_role_ecs_task }
output "pipeline_iam_aws_iam_role_policy_codepipeline" { value = module.pipeline_iam.aws_iam_role_policy_codepipeline }
output "pipeline_iam_aws_iam_role_policy_codebuild" { value = module.pipeline_iam.aws_iam_role_policy_codebuild }
output "pipeline_iam_aws_iam_role_policy_attachment_codedeploy_ecs" { value = module.pipeline_iam.aws_iam_role_policy_attachment_codedeploy_ecs }
output "pipeline_iam_aws_iam_role_policy_attachment_ecs_execution" { value = module.pipeline_iam.aws_iam_role_policy_attachment_ecs_execution }
output "pipeline_iam_aws_iam_role_policy_ecs_execution_ecr" { value = module.pipeline_iam.aws_iam_role_policy_ecs_execution_ecr }
output "pipeline_iam_aws_iam_role_policy_ecs_task" { value = module.pipeline_iam.aws_iam_role_policy_ecs_task }

# --- s3_data_lake (s3_data_lake) ---
output "s3_data_lake_aws_s3_bucket_data_lake" { value = module.s3_data_lake.aws_s3_bucket_data_lake }
output "s3_data_lake_aws_s3_bucket_server_side_encryption_configuration_data_lake" {
  value     = module.s3_data_lake.aws_s3_bucket_server_side_encryption_configuration_data_lake
  sensitive = true
}

# --- secrets (secrets) ---
output "secrets_aws_secretsmanager_secret_flowdesk_config" {
  value     = module.secrets.aws_secretsmanager_secret_flowdesk_config
  sensitive = true
}
output "secrets_aws_secretsmanager_secret_version_config" {
  value     = module.secrets.aws_secretsmanager_secret_version_config
  sensitive = true
}

# --- waf (waf) ---
output "waf_aws_wafv2_web_acl_flowdesk" { value = module.waf.aws_wafv2_web_acl_flowdesk }
