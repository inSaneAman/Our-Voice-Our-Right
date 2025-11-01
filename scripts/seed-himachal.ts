// Load environment variables FIRST before any other imports
require('dotenv').config();

import { createState, createDistrict, initializeIndexes } from '@/lib/db';
import { runETL } from '@/jobs/etl';

/**
 * Seed Himachal Pradesh state and districts, then run ETL
 */

// Himachal Pradesh districts list
const HP_DISTRICTS = [
  'Bilaspur',
  'Chamba',
  'Hamirpur',
  'Kangra',
  'Kinnaur',
  'Kullu',
  'Lahaul and Spiti',
  'Mandi',
  'Shimla',
  'Sirmaur',
  'Solan',
  'Una',
];

async function seedHimachal() {
  console.log('[SeedHP] Starting Himachal Pradesh seed...\n');
  
  try {
    await initializeIndexes();
    console.log('[SeedHP] Indexes initialized\n');
    
    // Create Himachal Pradesh state
    console.log('[SeedHP] Creating Himachal Pradesh state...');
    try {
      await createState({
        state_code: 'HP',
        state_name: 'Himachal Pradesh',
        state_name_hi: 'हिमाचल प्रदेश',
      });
      console.log('[SeedHP] ✓ State created\n');
    } catch (error: any) {
      if (error.message?.includes('duplicate') || error.message?.includes('E11000')) {
        console.log('[SeedHP] ✓ State already exists\n');
      } else {
        throw error;
      }
    }
    
    // Create districts
    console.log('[SeedHP] Creating districts...');
    let created = 0;
    let existing = 0;
    
    for (const districtName of HP_DISTRICTS) {
      // Generate district code (usually first 3-4 letters uppercase)
      const districtCode = districtName
        .replace(/\s+/g, '')
        .substring(0, 4)
        .toUpperCase();
      
      try {
        await createDistrict({
          state_code: 'HP',
          district_code: districtCode,
          district_name: districtName,
          district_name_hi: districtName, // Add Hindi names later if needed
        });
        console.log(`[SeedHP] ✓ Created district: ${districtName} (${districtCode})`);
        created++;
      } catch (error: any) {
        if (error.message?.includes('duplicate') || error.message?.includes('E11000')) {
          console.log(`[SeedHP] - District already exists: ${districtName}`);
          existing++;
        } else {
          console.error(`[SeedHP] ✗ Failed to create ${districtName}:`, error.message);
        }
      }
    }
    
    console.log(`\n[SeedHP] Districts: ${created} created, ${existing} already existed\n`);
    
    // Run ETL for Himachal Pradesh
    console.log('[SeedHP] Running ETL sync for Himachal Pradesh...');
    console.log('[SeedHP] This may take a few minutes...\n');
    
    await runETL({
      stateCode: 'HP',
      // Get last 24 months of data
      startYear: new Date().getFullYear() - 2,
      startMonth: 1,
      endYear: new Date().getFullYear(),
      endMonth: new Date().getMonth() + 1,
    });
    
    console.log('\n[SeedHP] ✅ Seed complete!');
    console.log('[SeedHP] Himachal Pradesh data is now available in the app.');
    process.exit(0);
  } catch (error: any) {
    console.error('\n[SeedHP] ❌ Seed failed:');
    console.error(error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

seedHimachal();

