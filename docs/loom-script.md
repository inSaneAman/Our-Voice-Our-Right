# Loom Video Script: "Our Voice, Our Rights" Demo

**Duration: 90-120 seconds**

---

## Narration Script

[Start screen: Homepage with language toggle visible]

**"In rural India, accessing government work data is a real challenge. Citizens struggle to find clear information about MGNREGA employment metrics in their districts. Today I'm showing you 'Our Voice, Our Rights' - a citizen-focused dashboard that makes this data accessible to everyone, especially those with low literacy."**

[Click to select district, demonstrate search]

**"Here's how it works: Pick your state, search for your district - we support fuzzy search so typos are okay - and instantly see key numbers: average days of work per household, total expenditure, person-days generated, and households provided work. All numbers are formatted in lakhs and crores, which is how people actually think about money."**

[Show trends charts]

**"But it's not just about one month. Scroll down to see trends - line charts showing how metrics change over the last 12 to 24 months. You can see if work provision is improving or declining in your area. There's also a comparison feature - pick another district to see side-by-side how your district stacks up."**

[Toggle to Hindi]

**"This app speaks two languages. One click and everything switches to Hindi - district names, metrics, explanations. It's designed for citizens who are more comfortable reading Hindi, with simple, plain-language explanations."**

[Go offline, demonstrate offline mode]

**"Since internet connectivity is unreliable in rural areas, this is a Progressive Web App that works offline. Let me turn off Wi-Fi - see, the page still loads, showing the last viewed district's data with a banner indicating you're offline. When you come back online, it quietly refreshes in the background."**

[Show geolocation prompt on homepage]

**"If you're on mobile, we ask for location permission. Grant it, and we'll automatically detect your district using reverse geocoding and take you straight to your dashboard. No typing, no searching - just instant access to your local data."**

[Switch to admin panel briefly]

**"On the backend, we have an admin panel for running manual data syncs. We fetch data from data.gov.in's API with smart throttling, exponential backoff, and caching. The system handles API outages gracefully and keeps serving cached data when the source is down."**

[Show deployment slide or mention]

**"For deployment, we use MongoDB for the database with in-memory LRU caching for fast responses. A nightly cron job runs the ETL process automatically, keeping data fresh. The whole stack runs in Docker containers with Nginx as a reverse proxy, making it easy to deploy on any VPS."**

[End screen: Show app URL and GitHub repo]

**"This is 'Our Voice, Our Rights' - making government work data transparent and accessible. Check it out at [your-app-url], and the full source code is available on GitHub at [your-repo-url]. Thank you for watching!"**

---

## Visual Cues / Screen Transitions

1. **0:00-0:15** - Homepage, language toggle, hero section
2. **0:15-0:30** - District selection and search, instant metrics display
3. **0:30-0:45** - Trends charts, comparison feature
4. **0:45-0:55** - Hindi toggle demonstration
5. **0:55-1:05** - Offline mode demonstration
6. **1:05-1:15** - Geolocation prompt and auto-detection
7. **1:15-1:25** - Admin panel overview (brief)
8. **1:25-1:35** - Deployment architecture mention
9. **1:35-1:40** - Final screen with URL and repo

---

## Key Talking Points Summary

✅ **Problem**: Hard to access government work data, especially for low-literacy users  
✅ **Solution**: Simple district search → instant numbers  
✅ **Features**: Trends, comparison, Hindi support  
✅ **Resilience**: Offline mode, geolocation  
✅ **Backend**: Admin sync, API throttling, caching  
✅ **Deployment**: Docker, MongoDB, cron jobs  

---

## Notes for Recording

- Speak clearly and at a moderate pace (~150 words/min for 90-120 sec script)
- Pause briefly at major feature transitions
- Use screen highlights/cursor movements to guide viewer attention
- Keep demo smooth - avoid long loading waits (use cached data if possible)
- Emphasize the "low-literacy user" angle - this is the key differentiator

