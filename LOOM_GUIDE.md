# Loom Walkthrough Guide - Our Voice, Our Rights

A quick 2-minute demo script for your video walkthrough.

## Opening (10 seconds)

"Hi! I'm demoing **Our Voice, Our Rights**, a citizen-facing dashboard for MGNREGA metrics. It's built to work offline, in Hindi and English, and handles unreliable government APIs gracefully."

## Homepage Demo (30 seconds)

1. **Show homepage**: "Here's the homepage. Notice the large, tappable district cards - designed for low-literacy users."
2. **Language toggle**: "Click the language button in the top-right. The entire interface switches to Hindi instantly."
3. **Geolocation**: "There's a 'Use My Location' button that attempts to detect your district. Let me click it..."
   - (If it works) "Great! It detected the district and asks for confirmation."
   - (If blocked) "It would ask for location permission and then confirm the district."

## District Selection (20 seconds)

1. **State selector**: "You can select any state from the dropdown. By default, it's set to Uttar Pradesh."
2. **District grid**: "All districts appear as large cards - easy to tap on mobile."
3. **Click a district**: "Let's click on a district to view its dashboard."

## Dashboard Demo (40 seconds)

1. **District header**: "Here's the dashboard for [District Name]. Notice the clear state name at the top."
2. **Metrics cards**: "Three key metrics are displayed prominently: Persons Worked, Households Worked, and Person Days - with large icons for clarity."
3. **Year filter**: "You can filter by year to see historical data."
4. **Historical table**: "Scroll down to see a detailed table of all monthly data."
5. **Language persistence**: "The language preference is saved and persists across pages."

## Technical Highlights (20 seconds)

1. **Offline mode**: "If you go offline and refresh, the service worker serves the cached version - crucial for areas with unreliable internet."
2. **Back button**: "Easy navigation back to district selection."
3. **Mobile responsiveness**: "Everything is fully responsive - works great on phones."

## Closing (10 seconds)

"This is a production-ready app running on a VPS, with background data sync every 6 hours, resilient error handling, and designed specifically for citizen access to government data. Thanks for watching!"

## Key Points to Emphasize

- ✅ Large, tappable cards (accessibility)
- ✅ Hindi/English toggle (bilingual)
- ✅ Geolocation feature
- ✅ Offline support (PWA)
- ✅ Clear metrics display
- ✅ Mobile-first design

## Tips for Recording

1. Use a phone for part of the demo to show mobile experience
2. Turn off WiFi briefly to demonstrate offline mode
3. Switch languages multiple times to show speed
4. Click through 2-3 different districts
5. Show the year filter in action
6. Keep it under 2 minutes - be concise!

## Quick Test Checklist Before Recording

- [ ] App is running and accessible
- [ ] Language toggle works
- [ ] Geolocation button is visible
- [ ] Districts load properly
- [ ] Dashboard shows data
- [ ] Year filter works
- [ ] Historical table displays
- [ ] Mobile view is responsive
- [ ] Offline mode works (service worker)

