/**
 * Storage Migration Utility
 * Auto-clear old localStorage data when app version changes
 */

const MIGRATION_VERSION_KEY = 'panenku_migration_version';
const CURRENT_VERSION = '2.0.0'; // Update this when you want to trigger migration

const KEYS_TO_CLEAR = [
  'panenku_cart_items',
  'panenku_buyer_transactions',
  'panenku_buyer_stats',
  'panenku_seller_products',
  'panenku_seller_waste',
  'panenku_seller_orders',
  'panenku_orders',
];

export function runStorageMigration(): void {
  try {
    const currentVersion = localStorage.getItem(MIGRATION_VERSION_KEY);
    
    // If version doesn't match, clear old data
    if (currentVersion !== CURRENT_VERSION) {
      console.log(`[Panenku] Running storage migration from ${currentVersion || 'legacy'} to ${CURRENT_VERSION}`);
      
      let clearedCount = 0;
      KEYS_TO_CLEAR.forEach(key => {
        if (localStorage.getItem(key) !== null) {
          localStorage.removeItem(key);
          clearedCount++;
        }
      });
      
      // Mark migration as complete
      localStorage.setItem(MIGRATION_VERSION_KEY, CURRENT_VERSION);
      
      console.log(`[Panenku] Migration complete. Cleared ${clearedCount} keys.`);
      console.log('[Panenku] All data will now load from Supabase database.');
    }
  } catch (error) {
    console.error('[Panenku] Migration error:', error);
  }
}
