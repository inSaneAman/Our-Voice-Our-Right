// Load environment variables FIRST before any other imports
require('dotenv').config();

import { DataGovClient } from '@/lib/etl/client';

async function testAPI() {
  console.log('[Test] Testing data.gov.in API...\n');
  
  const client = new DataGovClient();
  
  try {
    // Test 1: Basic fetch with small limit - check raw response
    console.log('[Test] Fetching first 5 records...');
    const result = await client.fetchRecords(0, 5);
    
    console.log(`[Test] Raw response structure:`);
    console.log(JSON.stringify(result.data, null, 2));
    console.log('\n');
    
    // Check for error messages
    if ((result.data as any).status === 'error') {
      console.error(`[Test] ❌ API Error: ${(result.data as any).message}`);
      console.error(`[Test] This might indicate:`);
      console.error(`  - Invalid resource ID`);
      console.error(`  - API key issues`);
      console.error(`  - Resource not accessible`);
      console.error(`\n[Test] Attempting direct API call to verify endpoint...`);
      
      // Try direct fetch to see raw response
      const testUrl = `https://api.data.gov.in/resource/ee03643a-ee4c-48c2-ac30-9f2ff26ab722?api-key=${process.env.DATA_GOV_API_KEY || '579b464db66ec23bdd000001fd61dbdb5c0546544f3c5ba9bf1d71ba'}&format=json&limit=1&offset=0`;
      console.log(`[Test] Testing URL: ${testUrl.replace(/api-key=[^&]+/, 'api-key=***')}`);
      
      try {
        const directResponse = await fetch(testUrl);
        const directData = await directResponse.json();
        console.log(`[Test] Direct API Response:`, JSON.stringify(directData, null, 2));
      } catch (e: any) {
        console.error(`[Test] Direct fetch failed:`, e.message);
      }
      return;
    }
    
    console.log(`[Test] Total records available: ${result.data.total}`);
    console.log(`[Test] Records in this batch: ${result.data.records?.length || 0}\n`);
    
    // Check if response has different structure
    const records = result.data.records || (result.data as any).data || [];
    
    if (records.length > 0) {
      console.log('[Test] First record structure:');
      console.log(JSON.stringify(records[0], null, 2));
      console.log('\n');
      
      // Test 2: Parse the record
      console.log('[Test] Parsed record:');
      const parsed = client.parseRecords(records);
      if (parsed.length > 0) {
        console.log(JSON.stringify(parsed[0], null, 2));
      }
    } else {
      console.log('[Test] ⚠️  No records found in response');
      console.log('[Test] Response keys:', Object.keys(result.data));
    }
    
    // Test 3: Try with state filter (Uttar Pradesh)  
    console.log('\n[Test] Testing with state_name filter (Uttar Pradesh)...');
    const filteredResult = await client.fetchRecords(0, 2, { state_name: 'Uttar Pradesh' });
    const filteredRecords = filteredResult.data.records || [];
    console.log(`[Test] Filtered records: ${filteredRecords.length}`);
    if (filteredRecords.length > 0) {
      console.log('[Test] First filtered record:');
      console.log(JSON.stringify(filteredRecords[0], null, 2));
    } else {
      console.log('[Test] ⚠️  No records found with filter');
      console.log('[Test] Trying different state name formats...');
      
      // Try different variations
      const variations = ['UP', 'Uttar Pradesh', 'uttar pradesh', 'UTTAR PRADESH'];
      for (const stateName of variations) {
        console.log(`\n[Test] Trying: "${stateName}"`);
        const testResult = await client.fetchRecords(0, 1, { state_name: stateName });
        const testRecords = testResult.data.records || [];
        console.log(`[Test] Results: ${testRecords.length} records`);
        if (testRecords.length > 0) {
          console.log('[Test] Sample record keys:', Object.keys(testRecords[0]));
          break;
        }
      }
    }
    
    console.log('\n[Test] ✅ API test completed successfully!');
    process.exit(0);
  } catch (error: any) {
    console.error('[Test] ❌ API test failed:');
    console.error(error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

testAPI();

