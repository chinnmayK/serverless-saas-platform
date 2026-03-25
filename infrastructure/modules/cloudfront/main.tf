resource "aws_cloudfront_distribution" "flowdesk" {
  enabled         = true
  is_ipv6_enabled = true
  comment         = "FlowDesk API + Static Assets"
  web_acl_id      = var.aws_wafv2_web_acl_flowdesk.arn

  # API Gateway origin
  origin {
    domain_name = replace(var.module_data_plane_api.api_endpoint, "https://", "")
    origin_id   = "api-gateway"

    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "https-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
  }

  default_cache_behavior {
    target_origin_id       = "api-gateway"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"]
    cached_methods         = ["GET", "HEAD"]

    forwarded_values {
      query_string = true
      headers      = ["Authorization", "Content-Type"]
      cookies { forward = "none" }
    }

    # API responses should not be cached by default
    min_ttl     = 0
    default_ttl = 0
    max_ttl     = 0
  }

  restrictions {
    geo_restriction { restriction_type = "none" }
  }

  viewer_certificate {
    cloudfront_default_certificate = true
  }
}

output "cloudfront_domain" { value = aws_cloudfront_distribution.flowdesk.domain_name }
