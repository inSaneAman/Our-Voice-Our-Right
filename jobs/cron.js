/**
 * Cron job entry point (Node.js, not TypeScript)
 * This file is used by Docker cron service
 */

const cron = require('node-cron');
const { runETL } = require('./etl');

// IST is UTC+5:30, so 02:00 IST = 20:30 UTC (previous day)
// Schedule: Run nightly at 02:00 IST (20:30 UTC)
cron.schedule('30 20 * * *', () => {
  console.log('[Cron] Scheduled ETL sync triggered at 02:00 IST (nightly)');
  
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  
  // Calculate start date (24 months ago)
  let startYear = currentYear - 2;
  let startMonth = currentMonth;
  
  if (currentMonth > 1) {
    startMonth = currentMonth - 1;
  } else {
    startYear = currentYear - 2;
    startMonth = 12;
  }
  
  const options = {
    stateCode: 'UP', // Uttar Pradesh (default)
    startYear,
    startMonth,
    endYear: currentYear,
    endMonth: currentMonth,
  };
  
  console.log('[Cron] Fetching last 24 months for UP state:', options);
  
  runETL(options)
    .then(() => {
      console.log('[Cron] ETL completed successfully');
    })
    .catch((error) => {
      console.error('[Cron] ETL failed:', error);
      // Don't exit - keep cron running for next schedule
    });
});

console.log('[Cron] Scheduler initialized (runs nightly at 02:00 IST for UP state, last 24 months)');

// Keep process alive
setInterval(() => {}, 1000);

