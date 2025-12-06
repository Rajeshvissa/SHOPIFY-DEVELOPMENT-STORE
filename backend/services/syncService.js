const prisma = require('../config/database');
const ingestionService = require('./ingestionService');

async function syncAllTenantData() {
  try {
    // Get all tenants with Shopify credentials
    const tenants = await prisma.tenant.findMany({
      where: {
        AND: [
          { shopifyDomain: { not: null } },
          { accessToken: { not: null } }
        ]
      }
    });

    console.log(`Found ${tenants.length} tenants to sync`);

    for (const tenant of tenants) {
      try {
        console.log(`Syncing data for tenant: ${tenant.email}`);
        await ingestionService.ingestAllData(
          tenant.id,
          tenant.shopifyDomain,
          tenant.accessToken
        );
        console.log(`Successfully synced tenant: ${tenant.email}`);
      } catch (error) {
        console.error(`Failed to sync tenant ${tenant.email}:`, error.message);
      }
    }

    return { success: true, syncedTenants: tenants.length };
  } catch (error) {
    console.error('Error in syncAllTenantData:', error);
    throw error;
  }
}

module.exports = { syncAllTenantData };
