#!/bin/bash
set -e
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
echo "Bootstrapping backend for account: $ACCOUNT_ID"
cd infrastructure/backend
terraform init
terraform apply -auto-approve -var="account_id=$ACCOUNT_ID"
echo "Backend ready. S3 bucket and DynamoDB lock table created."