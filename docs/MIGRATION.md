# FlowDesk - Data Migration Guide

## Pre-Migration Checklist

- [ ] Backup all existing data
- [ ] Notify users of maintenance window
- [ ] Schedule during low-traffic period
- [ ] Have rollback plan documented
- [ ] Test migration in staging first
- [ ] Verify data integrity before cutover
- [ ] Document migration timeline

## Migration Strategy

### Phase 1: Preparation

```
Duration: 1-2 days

Tasks:
1. Create migration user account
2. Set up migration IAM role with DynamoDB access
3. Export current data to S3
4. Create DynamoDB tables in AWS
5. Setup data validation scripts
6. Create rollback procedures
```

### Phase 2: Test Migration (Staging)

```
Duration: 1 day

Steps:
1. Take snapshot of production data
2. Restore to staging environment
3. Run migration script
4. Validate data integrity
5. Test all application features
6. Measure migration time
7. Document any issues
```

### Phase 3: Cutover (Production)

```
Duration: 2-4 hours

Steps:
1. Stop all writes (read-only mode)
2. Backup current production data
3. Export data from old system
4. Run migration script
5. Validate data in new system
6. Run smoke tests
7. Switch traffic to new system
8. Monitor for 1 hour
9. Re-enable writes
```

## Migration Scripts

### Export from Old System

```python
# migrate_export.py
import json
import boto3
from datetime import datetime

# Connect to old database
old_db = connect_to_old_db()

# Export to S3
s3 = boto3.client('s3')
migration_id = datetime.now().isoformat()

tables_to_migrate = [
    'users',
    'tasks',
    'files',
    'projects',
    'teams'
]

for table_name in tables_to_migrate:
    print(f"Exporting {table_name}...")
    
    # Query all data
    cursor = old_db.query(f"SELECT * FROM {table_name}")
    records = cursor.fetchall()
    
    # Write to S3
    s3_key = f"migration/{migration_id}/{table_name}.json"
    s3.put_object(
        Bucket='migration-bucket',
        Key=s3_key,
        Body=json.dumps(records)
    )
    
    print(f"  Exported {len(records)} records")
```

### Import to DynamoDB

```python
# migrate_import.py
import json
import boto3

dynamodb = boto3.resource('dynamodb')
s3 = boto3.client('s3')

migration_id = 'migration-id-here'

# Mapping old table structure to new
table_mapping = {
    'users': 'flowdesk-users',
    'tasks': 'flowdesk-tasks',
    'files': 'flowdesk-files'
}

for old_table, new_table in table_mapping.items():
    print(f"Importing {old_table} to {new_table}...")
    
    # Read from S3
    s3_key = f"migration/{migration_id}/{old_table}.json"
    response = s3.get_object(
        Bucket='migration-bucket',
        Key=s3_key
    )
    records = json.loads(response['Body'].read())
    
    # Write to DynamoDB
    table = dynamodb.Table(new_table)
    
    with table.batch_writer(
        batch_size=100,
        overwrite_by_pkeys=['tenant_id', 'id']
    ) as batch:
        for record in records:
            # Transform if needed
            item = transform_record(old_table, record)
            batch.put_item(Item=item)
    
    print(f"  Imported {len(records)} records")

def transform_record(table_name, record):
    """Transform old format to new format"""
    if table_name == 'users':
        return {
            'tenant_id': record['org_id'],
            'user_id': record['id'],
            'email': record['email'],
            'role': record['permission_level'],
            'created_at': int(record['created'].timestamp())
        }
    # Add other table transformations
    return record
```

### Validation Script

```python
# migrate_validate.py
import boto3

dynamodb = boto3.resource('dynamodb')

def validate_migration():
    """Verify data integrity after migration"""
    
    issues = []
    
    # Check row counts
    old_counts = {
        'users': 1500,
        'tasks': 45000,
        'files': 8000
    }
    
    table_mapping = {
        'users': 'flowdesk-users',
        'tasks': 'flowdesk-tasks',
        'files': 'flowdesk-files'
    }
    
    for old_table, new_table in table_mapping.items():
        table = dynamodb.Table(new_table)
        
        # Count items (expensive, use for small tables only)
        response = table.scan()
        count = response['Count']
        
        if count != old_counts[old_table]:
            issues.append(
                f"{new_table}: Expected {old_counts[old_table]}, "
                f"got {count}"
            )
    
    # Spot check data
    table = dynamodb.Table('flowdesk-users')
    response = table.get_item(
        Key={'tenant_id': 'test_tenant', 'user_id': 'test_user'}
    )
    if 'Item' not in response:
        issues.append("Sample user not found")
    
    # Check no orphaned records
    response = dynamodb.Table('flowdesk-tasks').scan(
        FilterExpression='attribute_not_exists(tenant_id)'
    )
    if response['Count'] > 0:
        issues.append(f"Found {response['Count']} tasks without tenant_id")
    
    if issues:
        print("MIGRATION VALIDATION FAILED:")
        for issue in issues:
            print(f"  ✗ {issue}")
        return False
    else:
        print("✓ Migration validation passed")
        return True

if __name__ == '__main__':
    validate_migration()
```

## Rollback Procedure

### If Migration Fails

```bash
# 1. Stop application
docker-compose stop

# 2. Restore from backup
aws dynamodb restore-table-from-backup \
  --target-table-name flowdesk-users \
  --backup-arn arn:aws:dynamodb:us-east-1:...

# 3. Wait for restore
aws dynamodb describe-table --table-name flowdesk-users \
  --query 'Table.TableStatus'

# 4. Restart application
docker-compose up -d

# 5. Run smoke tests
bash tests/smoke-test.sh
```

### Fallback to Old System

```bash
# 1. Update DNS to point to old system
aws route53 change-resource-record-sets \
  --hosted-zone-id Z123 \
  --change-batch '{
    "Changes": [{
      "Action": "UPSERT",
      "ResourceRecordSet": {
        "Name": "api.flowdesk.com",
        "Type": "A",
        "AliasTarget": {
          "DNSName": "old-api.elb.amazonaws.com"
        }
      }
    }]
  }'

# 2. Notify users
echo "Temporary issue resolved - using fallback system"

# 3. Investigate root cause
# 4. Fix and test again
# 5. Retry migration
```

## Tenant-Specific Migration

### Migrate Single Tenant to New System

```bash
# Use case: Tenant requests data export, then re-import elsewhere

# 1. Export tenant data
aws dynamodb query \
  --table-name flowdesk-tasks \
  --key-condition-expression "tenant_id = :tid" \
  --expression-attribute-values "{\":tid\": {\"S\": \"tenant_xyz\"}}" \
  --output json > tenant_xyz_tasks.json

# 2. Export all related tenant data
for table in users files projects teams; do
  aws dynamodb query \
    --table-name flowdesk-$table \
    --key-condition-expression "tenant_id = :tid" \
    --expression-attribute-values "{\":tid\": {\"S\": \"tenant_xyz\"}}" \
    --output json > tenant_xyz_$table.json
done

# 3. Provide to tenant
# 4. They can import to their system or backup
```

## Zero-Downtime Migration

### Using Shadow Writes

```javascript
// 1. During transition period, write to BOTH old and new systems
async function createTask(tenantId, task) {
  // Write to old system (primary)
  await oldDb.insert('tasks', task);
  
  // Write to new system (shadow)
  try {
    await dynamodb.put({
      TableName: 'flowdesk-tasks',
      Item: task
    });
  } catch (err) {
    // Log but don't fail - old system is source of truth
    console.error('Shadow write failed:', err);
  }
}

// 2. After migration period, switch to read from new system
// 3. Keep writing to both for safety
// 4. After validation, stop writing to old system
```

## Post-Migration

### Verification

```bash
# Run full test suite
npm test

# Run integration tests
npm run test:integration

# Run e2e tests
npm run test:e2e

# Check application logs for errors
docker logs flowdesk-task-service | grep ERROR

# Verify Cognito users migrated
aws cognito-idp list-users --user-pool-id us-east-1_xxx
```

### Cleanup

```bash
# Backup old system (archive)
aws s3 cp migration-export/ \
  s3://backup-bucket/production-2024-03-17/ \
  --recursive

# Delete temporary migration tables
aws dynamodb delete-table --table-name flowdesk-tasks-temp

# Update documentation
echo "Migration completed on 2024-03-17" >> CHANGELOG.md

# Notify team
echo "Migration complete! Old system backed up and deleted."
```
