-- Athena Data Definition Language (DDL) for Audit Logs
-- Run this in the Athena console to create the table structure

CREATE EXTERNAL TABLE IF NOT EXISTS flowdesk_audit_logs (
  audit_id string,
  tenant_id string,
  action string,
  actor_id string,
  entity_type string,
  entity_id string,
  details string,
  ip_address string,
  timestamp string,
  status string
)
PARTITIONED BY (
  year string,
  month string,
  day string
)
ROW FORMAT SERDE 'org.openx.data.jsonserde.JsonSerDe'
WITH SERDEPROPERTIES (
  'ignore.malformed.json' = 'true'
)
LOCATION 's3://flowdesk-data-lake-${environment}-${account_id}/audit-logs/'
TBLPROPERTIES ('has_encrypted_data'='true');

-- To load partitions, run:
-- MSCK REPAIR TABLE flowdesk_audit_logs;
