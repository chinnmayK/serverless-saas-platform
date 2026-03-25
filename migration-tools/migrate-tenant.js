const { exportTenantData } = require('./export-data');
const { restoreTenantData } = require('./restore-data');

/**
 * Migrates a tenant from source to destination environment
 */
async function migrateTenant(tenantId, options = {}) {
  const tempFile = `./temp_migration_${tenantId}.json`;

  try {
    console.log(`[Migration] Starting migration for ${tenantId}`);
    
    // 1. Export from source
    await exportTenantData(tenantId, tempFile);

    // 2. Transfrom data if versioning/mapping changed
    if (options.transform) {
      console.log('[Migration] Transforming data...');
    }

    // 3. Restore to destination
    await restoreTenantData(tempFile);

    console.log(`[Migration] Successfully migrated tenant ${tenantId}`);
  } catch (err) {
    console.error(`[Migration] Migration failed: ${err.message}`);
    throw err;
  } finally {
    // Cleanup
    // fs.unlinkSync(tempFile);
  }
}

migrateTenant('tenant_example_123').catch(err => console.error(err));
