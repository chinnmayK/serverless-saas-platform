resource "aws_kms_key" "flowdesk" {
  description             = "FlowDesk data encryption key"
  deletion_window_in_days = 30
  enable_key_rotation     = true
}


