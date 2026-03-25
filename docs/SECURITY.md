# FlowDesk - Security Guide

## Authentication

### Cognito User Pool

```
Features:
├── Password policies (min 12 chars, complexity)
├── Multi-factor authentication (optional)
├── Account lockout after 3 failed attempts
├── Session timeout (1 hour)
├── OAuth 2.0 integration
└── Social login (Google, GitHub)

Configuration:
├── User attributes: email, phone, name, custom:tenant_id
├── Password policy: 
│   ├── Minimum length: 12
│   ├── Require uppercase
│   ├── Require lowercase
│   ├── Require numbers
│   └── Require symbols
└── Account lockout:
    ├── Lockout threshold: 3 attempts
    └── Lockout duration: 15 minutes
```

### JWT Token Claims

```json
{
  "iss": "https://cognito-idp.us-east-1.amazonaws.com/us-east-1_xxx",
  "sub": "user-id-uuid",
  "aud": "client-id",
  "exp": 1710838800,
  "iat": 1710752400,
  "email": "user@example.com",
  "email_verified": true,
  "custom:tenant_id": "tenant_abc123",
  "custom:role": "admin"
}
```

## Authorization

### Role-Based Access Control (RBAC)

```
Roles:
├── Admin
│   ├── Can manage users
│   ├── Can change plan
│   ├── Can view all data
│   └── Can configure webhooks
├── Editor
│   ├── Can create/edit tasks
│   ├── Can upload files
│   ├── Can assign tasks
│   └── Can invite users
└── Member
    ├── Can view own tasks
    ├── Can upload files
    ├── Can view team data (read-only)
    └── Cannot manage users
```

### Feature-Based Entitlements

```
Free Plan:
├── 3 users
├── 1 GB storage
├── Basic task management
├── No analytics
└── No webhooks

Pro Plan:
├── Unlimited users
├── 50 GB storage
├── Advanced task management
├── Analytics dashboard
└── Webhooks enabled

Enterprise Plan:
├── Unlimited everything
├── Custom features
├── Dedicated support
├── SLA guarantee
└── Custom integrations
```

## Encryption

### Data at Rest

```
DynamoDB:
├── AWS-managed keys (default)
├── Or: KMS customer-managed keys (recommended)
└── Algorithm: AES-256

S3:
├── AWS-managed keys (default)
├── Or: KMS customer-managed keys (recommended)
└── Algorithm: AES-256

RDS:
├── AWS-managed encryption
├── Algorithm: AES-256
└── Backup encryption: enabled

Secrets Manager:
├── AWS-managed keys
├── Automatic rotation
└── Never return plaintext
```

### Data in Transit

```
HTTPS/TLS 1.2+
├── Enforced on all endpoints
├── Certificate: AWS ACM
├── Auto-renewal: enabled
└── HSTS header: enabled (1 year)

VPC Endpoints
├── DynamoDB: private access
├── S3: private access
├── Secrets Manager: private access
└── CloudWatch Logs: private access
```

## Network Security

### VPC Architecture

```
Internet Gateway
        │
        ▼
┌─────────────────┐
│  Public Subnets │  (ALB, NAT Gateway)
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Private Subnets │  (ECS tasks, RDS)
└─────────────────┘
```

### Security Groups

```
ALB Security Group:
├── Inbound:
│   ├── Port 80 (HTTP) from 0.0.0.0/0
│   └── Port 443 (HTTPS) from 0.0.0.0/0
└── Outbound: All traffic

ECS Tasks Security Group:
├── Inbound:
│   ├── Port 3000 from ALB SG only
│   └── Port 3306 (RDS)
└── Outbound: All traffic (for AWS API calls)

RDS Security Group:
├── Inbound:
│   └── Port 3306 from ECS SG only
└── Outbound: None (no egress needed)
```

## Secrets Management

### Stored in AWS Secrets Manager

```
Secrets:
├── database_password
├── stripe_api_key
├── sendgrid_api_key
├── github_token
└── oauth_client_secret

Access Control:
├── Only specific IAM roles can read
├── Automatic rotation (90 days)
├── Audit logging in CloudTrail
└── Encryption with KMS
```

### Rotation Policy

```bash
# Automatic rotation every 90 days
aws secretsmanager rotate-secret \
  --secret-id database_password \
  --rotation-rules AutomaticallyAfterDays=90

# Lambda function handles rotation
# 1. Create new password
# 2. Update database
# 3. Test connection
# 4. Update secret
# 5. Finalize rotation
```

## Compliance

### GDPR

```
Requirements:
├── Right to access: ✓ User can download data
├── Right to be forgotten: ✓ Can delete all data
├── Data portability: ✓ Can export data
├── Breach notification: ✓ 72-hour reporting
└── Privacy by design: ✓ Encryption everywhere

Implementation:
├── Data retention: Configurable (default 90 days)
├── Data deletion: Hard delete from all systems
├── Export format: JSON/CSV
└── Encryption: KMS by default
```

### SOC 2 Type II

```
Commitments:
├── Security: Encryption, access control, monitoring
├── Availability: 99.99% uptime SLA
├── Processing Integrity: Validation, error handling
├── Confidentiality: Tenant isolation
└── Privacy: Data protection, compliance

Audits:
├── Annual SOC 2 audit
├── Quarterly security assessments
├── Continuous monitoring
└── Incident response testing
```

## Audit Logging

### CloudTrail (AWS API Calls)

```
Captures:
├── User logins
├── Infrastructure changes
├── Permission changes
├── Data access
└── All AWS API calls

Retention: 90 days in CloudWatch
Backup: Stored in S3 (indefinite)
Encryption: KMS-encrypted
```

### Application Audit Logs

```
Captures:
├── Task creation/modification
├── File uploads/downloads
├── User invitations
├── Permission changes
├── Webhook events
└── API calls

Example Entry:
{
  "timestamp": "2024-03-17T10:30:00Z",
  "tenant_id": "tenant_abc123",
  "user_id": "user_xyz",
  "action": "create_task",
  "resource": "task_001",
  "result": "success",
  "ip_address": "192.168.1.1",
  "user_agent": "Mozilla/5.0..."
}
```

## Vulnerability Management

### Dependency Scanning

```bash
# Daily scan with npm audit
npm audit

# Weekly scan with Snyk
snyk test

# CI/CD scan before deployment
docker scan flowdesk-task-service:latest
```

### Regular Security Testing

```
Schedule:
├── Daily: Automated dependency scans
├── Weekly: SAST (static analysis)
├── Monthly: DAST (penetration testing)
└── Quarterly: Full security audit

Tools:
├── npm audit (dependencies)
├── SonarQube (code quality)
├── OWASP ZAP (vulnerability scanning)
└── Manual penetration testing
```

## Incident Response

### Detection

```
Monitoring:
├── CloudWatch alerts for anomalies
├── Failed login rate > threshold
├── Unusual API activity
├── Large data transfer
└── Permission changes
```

### Response Procedure

```
1. Detect & Alert (automatic)
2. Investigate (5 minutes)
   ├── Check CloudTrail
   ├── Review logs
   └── Determine scope
3. Contain (15 minutes)
   ├── Disable compromised account
   ├── Revoke API keys
   └── Isolate affected tenant
4. Eradicate (1 hour)
   ├── Rotate credentials
   ├── Patch vulnerabilities
   └── Update security rules
5. Recover (2 hours)
   ├── Restore from backup if needed
   ├── Re-enable services
   └── Verify integrity
6. Notify (within 72 hours)
   ├── Customer notification
   ├── Regulatory bodies
   └── Public disclosure if needed
```
