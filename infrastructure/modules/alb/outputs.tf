
output "aws_lb_target_group_blue" { value = aws_lb_target_group.blue }

output "aws_lb_target_group_green" { value = aws_lb_target_group.green }

output "aws_lb_listener_https" { value = aws_lb_listener.https }

output "aws_lb_flowdesk" { value = aws_lb.flowdesk }

output "aws_lb_listener_http" { value = aws_lb_listener.http }
output "aws_lb_listener_rule_tasks" { value = aws_lb_listener_rule.tasks }
output "aws_lb_listener_rule_files" { value = aws_lb_listener_rule.files }
output "aws_lb_listener_rule_users" { value = aws_lb_listener_rule.users }
output "aws_lb_listener_rule_analytics" { value = aws_lb_listener_rule.analytics }
