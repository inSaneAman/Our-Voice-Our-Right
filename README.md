# Our Voice, Our Rights

A production-ready MGNREGA metrics dashboard for low-literacy users in India. Built with Next.js 14, TypeScript, MongoDB, and Tailwind CSS.

## Problem Statement

Low-literacy citizens struggle to access and understand government employment data. Complex dashboards, technical jargon, and lack of offline access create barriers to transparency.

**This app solves:**
- ✅ **Plain language** metrics (6th-grade reading level, Hindi/English)
- ✅ **Visual icons** and big numbers instead of complex tables
- ✅ **Offline-first** PWA with cached district data
- ✅ **Mobile-optimized** with 44px tap targets
- ✅ **Geolocation** to auto-detect user's district
- ✅ **Glossary** explaining what metrics mean
- ✅ **Shareable** dashboards via WhatsApp/Copy link

## Architecture

### Data Pipeline

```
data.gov.in API
    ↓
[ETL Job - runs nightly 02:00 IST]
    ↓
MongoDB (transform & store)
    ↓
[LRU Cache - 10min TTL]
    ↓
Next.js API Routes
    ↓
[Service Worker Cache]
    ↓
PWA (Offline-capable)
```

**Caching Strategy:**
1. **LRU Cache** (in-memory): 500 entries, 10min TTL, faster than DB hits
2. **Static Snapshots** (`public/snapshots/`): Fallback when MongoDB is down
3. **Service Worker**: Caches API responses, shell assets (CSS/JS), fonts, icons
4. **IndexedDB**: Stores last viewed dashboard for offline replay
5. **Next.js Revalidation**: `revalidate: 600` (10min) with `stale-while-revalidate`

**Resilience:**
- Partial data → renders with warnings
- MongoDB down → serves static snapshots
- API throttling → exponential backoff, QPS clamping (3 req/sec)
- ETag/Last-Modified → avoids re-fetching unchanged data

### Database Schema

```
┌─────────────────┐
│     states      │
├─────────────────┤
│ _id: ObjectId   │
│ state_code: str │ ─┐
│ state_name: str │  │
│ created_at      │  │
│ updated_at      │  │
└─────────────────┘  │
                     │ 1:N
┌─────────────────┐  │
│    districts    │  │
├─────────────────┤  │
│ _id: ObjectId   │  │
│ state_code: str │◄─┘
│ district_code:  │
│ district_name:  │
│ created_at      │
│ updated_at      │
└─────────────────┘
         │
         │ 1:N
         ▼
┌──────────────────────────────┐
│    mgnrega_metrics            │
├──────────────────────────────┤
│ _id: ObjectId                │
│ state_code: str              │
│ district_code: str           │
│ district_name: str           │
│ year: int                    │
│ month: int (1-12)            │
│ metrics: {                   │
│   persondays_generated: num  │
│   households_provided: num   │
│   avg_days_employment: num    │
│   total_expenditure: num      │
│   wage_expenditure: num       │
│   households_demanded: num    │
│ }                            │
│ source_meta: {               │
│   fetched_at: Date           │
│   etag: str                  │
│   last_modified: str         │
│ }                            │
│ created_at: Date             │
│ updated_at: Date             │
│                              │
│ Indexes:                     │
│ - {state_code, district_code}│
│ - {year: -1, month: -1}      │
│ - {state_code, district_code,│
│    year, month} (unique)      │
└──────────────────────────────┘

┌─────────────────┐
│   etl_runs      │
├─────────────────┤
│ _id: ObjectId   │
│ started_at      │
│ finished_at     │
│ duration_ms     │
│ status: enum    │ (success|partial|failed)
│ error: str      │ (nullable)
│ notes: str      │ (nullable)
│ counts: {       │ (optional)
│   inserted: int│
│   updated: int  │
│ }              │
│ state_code: str │ (optional)
└─────────────────┘

┌─────────────────┐
│   analytics     │
├─────────────────┤
│ _id: ObjectId   │
│ path: str       │
│ referrer: str   │
│ user_agent: str │
│ country: str    │ (optional)
│ timestamp: Date │
└─────────────────┘
```

## Local Development

### Prerequisites
- Node.js 20+
- MongoDB (local or Docker)
- Data.gov.in API key

### Setup

```bash
# Clone repository
git clone <repo-url>
cd our-voice-rights

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your values
nano .env
```

### Required Environment Variables

```env
# MongoDB
MONGODB_URI=mongodb://localhost:27017/our_voice_rights

# Data.gov.in API
DATA_GOV_API_KEY=your_api_key_here
DATA_GOV_DATASET_ID_MGNREGA_MONTHLY=your_dataset_id

# Next.js
NEXT_PUBLIC_APP_NAME=Our Voice, Our Rights
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development

# Optional
ADMIN_SYNC_TOKEN=your_secure_token
```

### Getting Data.gov.in API Credentials

1. **Register**: Visit https://data.gov.in/user/register
2. **Generate API Key**: Go to Profile → My APIs → Generate API Key
3. **Find Dataset ID**:
   - Search: "MGNREGA Monthly"
   - Open dataset → View API → Copy "Resource ID" (e.g., `3b01bcb8-0b14-4abf-b6f2-c0e5cbf74321`)
   - Use this as `DATA_GOV_DATASET_ID_MGNREGA_MONTHLY`

### Run

```bash
# Start MongoDB (Docker)
docker run -d -p 27017:27017 --name mongo mongo:7.0

# Or use local MongoDB
mongod

# Seed database (states and districts)
npm run seed

# Run initial ETL backfill
npm run backfill

# Start development server
npm run dev
```

Visit http://localhost:3000

## Docker Deployment

### Quick Start

```bash
# Build images
make build

# Start services
make up

# View logs
make logs

# Seed database
make seed
```

### Full Deployment

See [DEPLOY.md](./DEPLOY.md) for complete Ubuntu 22.04 VPS setup.

### Docker Services

- **web**: Next.js app (port 3000)
- **mongo**: MongoDB (port 27017, localhost only)
- **cron**: ETL job (runs nightly 02:00 IST)
- **mongo-express**: DB UI (optional, port 8081)

### Makefile Commands

```bash
make build      # Build Docker images
make up         # Start services
make down       # Stop services
make logs       # View logs
make seed       # Seed database
make backfill   # Run ETL backfill
make etl        # Run ETL manually
make backup     # Backup MongoDB
make restore    # Restore backup
make status     # Show service status
```

## Features

### Core
- District-level MGNREGA metrics dashboard
- Time series trends (12/24 months)
- Year-over-year comparisons
- Month-over-month deltas
- Offline-capable PWA
- Bilingual (English/Hindi)

### Performance
- Lazy-loaded charts (Recharts)
- Code splitting
- Service worker caching
- Static asset optimization
- Lighthouse score: LCP < 2.5s, TBT < 200ms

### Resilience
- Partial data handling
- Snapshot fallback (MongoDB downtime)
- API throttling protection
- Error recovery with retry-after headers

### Analytics
- Cookie-less pageview tracking
- Server-side logging
- No personal data collection

## Known Limitations

### Current
- **Single state focus**: Defaults to Uttar Pradesh (UP)
- **English/Hindi only**: No other Indian languages
- **Manual district search**: No full-text search across all states
- **Limited comparisons**: Only district-to-district (no state-level)
- **Static snapshots**: Updated nightly (not real-time)
- **No SMS share**: Shareable links only (no SMS API integration)
- **No voice UI**: Text-only interface

### Technical
- MongoDB dependency (no PostgreSQL support)
- Node.js runtime only (no edge functions for API routes)
- ETL runs in single process (not distributed)
- Snapshot generation blocks ETL completion

## Future Improvements

### Phase 1: Multi-State
- [ ] State selector on homepage
- [ ] State-level comparison dashboard
- [ ] Map visualization (state/district boundaries)
- [ ] Cross-state district rankings

### Phase 2: Enhanced Sharing
- [ ] SMS share via Twilio/MessageBird
- [ ] WhatsApp deep linking with pre-filled message
- [ ] Email report generation (PDF)
- [ ] Social media cards (Twitter, Facebook)

### Phase 3: Accessibility
- [ ] Voice UI (text-to-speech, voice commands)
- [ ] High contrast mode
- [ ] Screen reader optimization
- [ ] Additional languages (Tamil, Telugu, Bengali, etc.)

### Phase 4: Advanced Features
- [ ] Real-time data updates (WebSocket)
- [ ] Custom date range selection
- [ ] Export to CSV/Excel
- [ ] Alerts/notifications (when district metrics change)
- [ ] Historical data archive (multi-year trends)

### Technical Debt
- [ ] PostgreSQL migration option
- [ ] Edge function support for API routes
- [ ] Distributed ETL (queue-based)
- [ ] Real-time snapshot generation (event-driven)

## Project Structure

```
├── app/                  # Next.js App Router
│   ├── api/             # API routes
│   ├── dashboard/       # Dashboard pages
│   ├── glossary/        # Glossary page
│   └── (public)/        # Public pages
├── components/          # React components
│   └── ui/             # Design system
├── lib/                # Utilities
│   ├── etl/           # ETL pipeline
│   ├── cache.ts       # LRU cache
│   ├── db.ts          # MongoDB helpers
│   └── snapshots.ts   # Snapshot management
├── jobs/              # Background jobs
│   ├── etl.ts         # ETL main
│   └── cron.ts        # Cron scheduler
├── models/            # Zod schemas + TypeScript types
├── scripts/           # CLI scripts
│   ├── seed.ts        # Database seeding
│   ├── backfill.ts    # Initial ETL
│   └── generate-snapshots.ts
├── public/            # Static assets
│   └── snapshots/     # Generated snapshots
├── docker-compose.yml # Docker services
├── Dockerfile         # Container definition
└── nginx/             # Nginx configs
```

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Database**: MongoDB (official driver)
- **Styling**: Tailwind CSS
- **Charts**: Recharts (lazy-loaded)
- **Validation**: Zod
- **Caching**: LRU Cache, Service Worker, IndexedDB
- **Deployment**: Docker, Nginx, PM2 (optional)
- **Analytics**: Self-hosted (MongoDB)

## License

MIT

## Contributing

Contributions welcome! Focus areas:
- Additional language translations
- Voice UI implementation
- SMS share integration
- Map visualizations

See issues for priority items.
