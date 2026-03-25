# No content defined yet

output "aws_vpc_flowdesk" { value = aws_vpc.flowdesk }
output "aws_subnet_public" { value = aws_subnet.public }
output "aws_internet_gateway_igw" { value = aws_internet_gateway.igw }
output "aws_route_table_public" { value = aws_route_table.public }
output "aws_route_table_association_public" { value = aws_route_table_association.public }
output "aws_security_group_alb" { value = aws_security_group.alb }
output "aws_security_group_ecs_tasks" { value = aws_security_group.ecs_tasks }
