// Load environment variables FIRST before any other imports
require('dotenv').config();

import cron from 'node-cron';
import { runETL, ETLOptions } from './etl';

/**
 * Calculate date range for last 24 months from now
 */
function getLast24MonthsRange(): ETLOptions {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1; // 1-12
  
  // Calculate start date (24 months ago)
  let startYear = currentYear - 2;
  let startMonth = currentMonth;
  
  // Adjust if we're not at the start of a month
  if (currentMonth > 1) {
    startMonth = currentMonth - 1;
  } else {
    startYear = currentYear - 2;
    startMonth = 12;
  }
  
  return {
    stateCode: 'UP', // Uttar Pradesh
    startYear,
    startMonth,
    endYear: currentYear,
    endMonth: currentMonth,
  };
}

// Schedule: Run nightly at 02:00 IST (20:30 UTC previous day, or adjust based on server timezone)
// IST is UTC+5:30, so 02:00 IST = 20:30 UTC (previous day)
// Format: minute hour day month weekday
// Using 20:30 UTC to approximate 02:00 IST
// Note: Adjust the timezone based on where your server runs
cron.schedule('30 20 * * *', () => {
  console.log('[Cron] Scheduled ETL sync triggered at 02:00 IST (nightly)');
  const options = getLast24MonthsRange();
  console.log('[Cron] Fetching last 24 months for UP state:', options);
  runETL(options).catch((error) => {
    console.error('[Cron] ETL failed:', error);
  });
});

// Also allow manual trigger with different times if needed
// For testing: run every hour (uncomment if needed)
// cron.schedule('0 * * * *', () => {
//   console.log('[Cron] Hourly test run');
//   const options = getLast24MonthsRange();
//   runETL(options).catch(console.error);
// });

console.log('[Cron] Scheduler initialized (runs nightly at 02:00 IST for UP state, last 24 months)');

// Keep process alive
setInterval(() => {}, 1000);
