require('dotenv').config();

import { getDb } from '@/lib/db';

async function cleanup() {
  const db = await getDb();
  
  // Delete states with numeric API codes (like '13') - keep only our codes (like 'HP')
  const result = await db.collection('states').deleteMany({
    state_code: { $regex: /^\d+$/ } // Matches numeric codes like '13'
  });
  
  console.log(`✓ Deleted ${result.deletedCount} duplicate state(s) with numeric API codes`);
  
  // Also clean up metrics that might have been stored with numeric codes
  const metricsResult = await db.collection('mgnrega_metrics').deleteMany({
    state_code: { $regex: /^\d+$/ }
  });
  
  console.log(`✓ Deleted ${metricsResult.deletedCount} metric(s) with numeric state codes`);
  
  process.exit(0);
}

cleanup().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});

