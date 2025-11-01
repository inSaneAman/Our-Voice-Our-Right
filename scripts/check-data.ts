require('dotenv').config();
import { getDb } from '@/lib/db';

async function checkData() {
  const db = await getDb();
  const result = await db.collection('mgnrega_metrics')
    .find({ state_code: 'HP', district_code: 'BILA' })
    .sort({ year: -1, month: -1 })
    .limit(10)
    .toArray();
  
  console.log('Latest metrics for HP/BILA:');
  result.forEach(m => console.log(`  Year: ${m.year}, Month: ${m.month}`));
  
  if (result.length === 0) {
    // Check any HP district
    const anyResult = await db.collection('mgnrega_metrics')
      .find({ state_code: 'HP' })
      .sort({ year: -1, month: -1 })
      .limit(5)
      .toArray();
    console.log('\nAny HP district data:');
    anyResult.forEach(m => console.log(`  ${m.district_code}: Year ${m.year}, Month ${m.month}`));
  }
  
  process.exit(0);
}

checkData().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});

