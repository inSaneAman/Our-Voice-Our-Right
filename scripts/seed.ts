// Load environment variables FIRST before any other imports
// MUST use require() (not import) to ensure synchronous execution before module imports
const path = require('path');
const result = require('dotenv').config({ path: path.resolve(process.cwd(), '.env') });

if (result.error) {
  console.warn('[Seed] Warning: Could not load .env file:', result.error.message);
} else {
  console.log('[Seed] Loaded .env file');
}

// Verify MONGODB_URI is loaded BEFORE importing any modules that use it
if (!process.env.MONGODB_URI) {
  console.error('[Seed] ERROR: MONGODB_URI not found in environment variables');
  console.error('[Seed] Please ensure .env file exists and contains MONGODB_URI');
  process.exit(1);
}

import { initializeIndexes } from '@/lib/db';
import { runETL } from '@/jobs/etl';

async function seed() {
  console.log('[Seed] Initializing database...');
  
  try {
    await initializeIndexes();
    console.log('[Seed] Indexes initialized');
    
    console.log('[Seed] Running initial ETL sync...');
    await runETL();
    
    console.log('[Seed] Complete!');
    process.exit(0);
  } catch (error) {
    console.error('[Seed] Failed:', error);
    process.exit(1);
  }
}

seed();
