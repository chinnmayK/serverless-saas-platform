resource "aws_api_gateway_usage_plan" "free" {
  name = "flowdesk-free"
  throttle_settings {
    burst_limit = 20 # Max concurrent requests
    rate_limit  = 50 # Requests per second
  }
  quota_settings {
    limit  = 1000 # Total requests per month
    period = "MONTH"
  }
}

resource "aws_api_gateway_usage_plan" "pro" {
  name = "flowdesk-pro"
  throttle_settings {
    burst_limit = 100
    rate_limit  = 500
  }
  quota_settings {
    limit  = 100000
    period = "MONTH"
  }
}

resource "aws_api_gateway_usage_plan" "enterprise" {
  name = "flowdesk-enterprise"
  throttle_settings {
    burst_limit = 1000
    rate_limit  = 5000
  }
  # No quota limit for enterprise
}
