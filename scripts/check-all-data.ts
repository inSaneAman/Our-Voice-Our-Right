require('dotenv').config();
import { getDb } from '@/lib/db';

async function checkAllData() {
  const db = await getDb();
  
  // Check districts
  const districts = await db.collection('districts').find({ state_code: 'HP' }).toArray();
  console.log(`\n📊 Districts in HP: ${districts.length}`);
  districts.forEach(d => console.log(`  - ${d.district_code}: ${d.district_name}`));
  
  // Check metrics
  const metricsCount = await db.collection('mgnrega_metrics').countDocuments({ state_code: 'HP' });
  console.log(`\n📈 Total metrics in HP: ${metricsCount}`);
  
  if (metricsCount > 0) {
    const sampleMetrics = await db.collection('mgnrega_metrics')
      .find({ state_code: 'HP' })
      .limit(10)
      .toArray();
    
    console.log('\n📋 Sample metrics:');
    sampleMetrics.forEach(m => {
      console.log(`  - ${m.district_code} (${m.district_name}): Year ${m.year}, Month ${m.month}`);
    });
    
    // Group by district
    const byDistrict = await db.collection('mgnrega_metrics').aggregate([
      { $match: { state_code: 'HP' } },
      { $group: { _id: '$district_code', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]).toArray();
    
    console.log('\n📊 Metrics per district:');
    byDistrict.forEach(d => console.log(`  - ${d._id}: ${d.count} metrics`));
  } else {
    console.log('\n❌ NO METRICS FOUND FOR HP!');
    console.log('   The ETL either failed or no data was stored.');
  }
  
  process.exit(0);
}

checkAllData().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});

