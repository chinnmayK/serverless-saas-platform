resource "aws_vpc" "flowdesk" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = { Name = "flowdesk-vpc-${var.environment}" }
}

# Two public subnets across different AZs for ALB (requires at least 2)
resource "aws_subnet" "public" {
  count                   = 2
  vpc_id                  = aws_vpc.flowdesk.id
  cidr_block              = "10.0.${count.index}.0/24"
  availability_zone       = data.aws_availability_zones.available.names[count.index]
  map_public_ip_on_launch = true

  tags = { Name = "flowdesk-public-${count.index}-${var.environment}" }
}

data "aws_availability_zones" "available" {
  state = "available"
}

resource "aws_internet_gateway" "igw" {
  vpc_id = aws_vpc.flowdesk.id
  tags   = { Name = "flowdesk-igw-${var.environment}" }
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.flowdesk.id
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.igw.id
  }
}

resource "aws_route_table_association" "public" {
  count          = 2
  subnet_id      = aws_subnet.public[count.index].id
  route_table_id = aws_route_table.public.id
}

# Security group for ALB — accepts HTTP/HTTPS from internet
resource "aws_security_group" "alb" {
  name   = "flowdesk-alb-sg-${var.environment}"
  vpc_id = aws_vpc.flowdesk.id

  ingress {
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

# Security group for ECS tasks — only accepts traffic from ALB
resource "aws_security_group" "ecs_tasks" {
  name   = "flowdesk-ecs-sg-${var.environment}"
  vpc_id = aws_vpc.flowdesk.id

  ingress {
    from_port       = 3000
    to_port         = 3000
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id] # Only from ALB
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

output "vpc_id" { value = aws_vpc.flowdesk.id }
output "public_subnet_ids" { value = aws_subnet.public[*].id }
output "alb_sg_id" { value = aws_security_group.alb.id }
output "ecs_tasks_sg_id" { value = aws_security_group.ecs_tasks.id }
