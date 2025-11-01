# QA Checklist - "Our Voice, Our Rights"

**Date:** [Date]  
**Tester:** [Name]  
**Browser:** [Browser/Version]  
**Environment:** Local Development / Production

---

## Test Checklist

### ✅ 1. Load UP → Lucknow; numbers render; trends show

**Steps:**
1. Navigate to homepage
2. Select "Uttar Pradesh" as state
3. Search for "Lucknow"
4. Click on Lucknow district
5. Verify metrics render (avg days, expenditure, person-days, households)
6. Scroll to trends section
7. Verify trend charts display for last 12-24 months

**Expected Result:**
- District dashboard loads with latest month's metrics
- All 4 key metric tiles show numbers with proper formatting (lakhs/crores)
- Trend line charts display for each metric
- Charts are interactive (hover shows values)

**Screenshot:** `docs/screenshots/01-homepage-search.png`

**Status:** ✅ API Updated - Database seeding required

**Notes:**
- ✅ ETL client updated to use official resource ID: `ee03643a-ee4c-48c2-ac30-9f2ff26ab722`
- ✅ API endpoint format corrected
- ⚠️ Database needs to be seeded with districts data
- ⚠️ Run ETL sync to populate metrics before testing dashboard

---

### ✅ 2. Switch Hindi; verify labels

**Steps:**
1. On dashboard page, click language toggle (top right)
2. Verify all text switches to Hindi:
   - Page title
   - Metric labels
   - District name
   - Button text
   - Chart labels
3. Click toggle again to return to English

**Expected Result:**
- All UI text changes to Hindi instantly
- Numbers remain in same format
- No layout breaking or text overflow
- Toggle back to English works smoothly

**Screenshot:** `screenshots/02-hindi-toggle.png`

**Status:** ⬜ Pending

---

### ✅ 3. Turn on Offline; reload; last data shows

**Steps:**
1. On dashboard page (with Lucknow loaded)
2. Open browser DevTools → Network tab
3. Enable "Offline" mode (throttle to offline in Network tab)
4. Reload the page
5. Verify offline banner appears
6. Verify last viewed dashboard data is displayed

**Expected Result:**
- Page loads even without internet
- "Offline" banner visible at top
- Last viewed district's metrics are shown
- Data is from service worker cache
- Navigation still works for cached routes

**Screenshot:** `screenshots/03-offline-mode.png`

**Status:** ⬜ Pending

---

### ✅ 4. Use geolocation simulation; confirmation works

**Steps:**
1. Navigate to homepage
2. Open browser DevTools → Sensors → Location
3. Set custom location (e.g., Lucknow coordinates: 26.8467, 80.9462)
4. Click "Use My Location" button
5. Verify location permission prompt appears (if first time)
6. Grant permission
7. Verify redirect to detected district dashboard

**Expected Result:**
- Geolocation API called
- Reverse geocoding identifies district
- User redirected to correct district dashboard
- Or shows banner "We found [District, State] — Use this?" with confirmation

**Screenshot:** `screenshots/04-geolocation.png`

**Status:** ⬜ Pending

---

### ✅ 5. Compare Lucknow vs Kanpur

**Steps:**
1. On Lucknow dashboard page
2. Find comparison panel or "Compare with another district" section
3. Open comparison dialog/panel
4. Search for "Kanpur"
5. Select Kanpur
6. Verify side-by-side comparison displays:
   - Key metrics for both districts
   - Spark lines or mini charts
   - Percentage differences highlighted

**Expected Result:**
- Comparison panel opens
- Can search and select second district
- Metrics displayed side-by-side
- Visual comparison aids (sparklines, delta indicators) visible
- Both districts' data loads correctly

**Screenshot:** `screenshots/05-comparison.png`

**Status:** ⬜ Pending

---

### ✅ 6. Admin sync for last month works; ETLRun logged

**Steps:**
1. Navigate to `/admin`
2. Enter admin sync token (from `.env` file: `ADMIN_SYNC_TOKEN`)
3. Authenticate
4. Select last month's date range
5. Select state (UP)
6. Click "Run Manual Sync"
7. Verify sync runs and completes
8. Check "ETL Runs" section for new entry
9. Verify ETLRun document shows:
   - Status: success/partial/failed
   - Counts: inserted/updated
   - Duration
   - Timestamp

**Expected Result:**
- Admin authentication works
- Manual sync triggers ETL job
- Progress/status updates during sync
- ETLRun logged in database
- Can view last 10 ETL runs with details

**Screenshot:** `screenshots/06-admin-sync.png`

**Status:** ⬜ Pending

---

### ✅ 7. Nginx serves compressed assets; OG image renders

**Steps:**
1. If testing locally with Nginx:
   - Check Network tab in DevTools
   - Verify static assets (JS, CSS, fonts) have `Content-Encoding: gzip` or `br`
   - Check response headers show compression
2. If testing production:
   - Navigate to district page (e.g., `/dashboard/UP/Lucknow`)
   - Check `<meta property="og:image">` tag in page source
   - Verify OG image URL is accessible
   - Test sharing on social media (Twitter/Facebook) to verify OG image

**Expected Result:**
- Static assets served with gzip/brotli compression
- Response headers show `Content-Encoding: gzip` or `br`
- OG image meta tag present in page source
- OG image URL returns valid image (1200x630)
- Image includes district name and key metrics

**Screenshot:** `screenshots/07-nginx-compression.png`  
**Screenshot:** `screenshots/07-og-image.png`

**Status:** ⬜ Pending

---

## Test Results Summary

| Test | Status | Notes |
|------|--------|-------|
| 1. Load UP → Lucknow | ⬜ | |
| 2. Switch Hindi | ⬜ | |
| 3. Offline Mode | ⬜ | |
| 4. Geolocation | ⬜ | |
| 5. Compare Districts | ⬜ | |
| 6. Admin Sync | ⬜ | |
| 7. Nginx/OG Image | ⬜ | |

**Overall Status:** ⬜ Pass / ⬜ Fail / ⬜ Needs Review

**Critical Issues Found:**
- [List any blocking issues]

**Minor Issues Found:**
- [List any non-blocking issues]

**Recommendations:**
- [Any improvements or follow-up items]

---

## Environment Details

- **Next.js Version:** [Version]
- **Node Version:** [Version]
- **MongoDB:** [Connection status]
- **Nginx:** [Version/Status]
- **Service Worker:** Registered / Not Registered

