# Environment Variables Example

Copy this to `.env` and fill in your values:

```env
NODE_ENV=production
MONGODB_URI=mongodb://mongodb:27017
MONGODB_DB=our_voice_rights

# Application
NEXT_PUBLIC_APP_NAME=Our Voice, Our Rights
NEXT_PUBLIC_DEFAULT_STATE_CODE=UP
NEXT_PUBLIC_DEFAULT_STATE_NAME=Uttar Pradesh

# Data.gov.in API Configuration
# Get your API key from: https://data.gov.in/user/register
# After registration, generate an API key from your profile
DATA_GOV_API_KEY=your_api_key_here

# Dataset/Resource ID for MGNREGA Monthly Data
# Official Resource ID: ee03643a-ee4c-48c2-ac30-9f2ff26ab722
# From: https://data.gov.in/resource/district-wise-mgnrega-data-glance
# API Docs: https://data.gov.in/resource/district-wise-mgnrega-data-glance#api
# If not set, defaults to the official resource ID above
DATA_GOV_DATASET_ID_MGNREGA_MONTHLY=ee03643a-ee4c-48c2-ac30-9f2ff26ab722

# Geolocation
GEOCODE_BASE_URL=https://nominatim.openstreetmap.org

# Admin Sync Token (generate a long random string)
# Use: openssl rand -hex 32
ADMIN_SYNC_TOKEN=generate_long_random_string_here

# Cloudinary (optional - for image uploads)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

## Notes on Dataset/Resource ID

1. **Finding the Resource ID:**
   - Go to https://data.gov.in
   - Search for "MGNREGA monthly" or "MGNREGA"
   - Open the dataset page
   - Look at the URL or API documentation
   - The resource_id is typically found in:
     - URL path: `/resource/{resource_id}`
     - API endpoint documentation
     - Dataset metadata

2. **Common Resource ID formats:**
   - Numeric: `123456789`
   - Alphanumeric: `mgnrega-monthly-2024`
   - UUID-like: `abc123def-456-789`

3. **Testing the Resource ID:**
   ```bash
   curl "https://api.data.gov.in/resource/{RESOURCE_ID}?api-key={API_KEY}&format=json&limit=1"
   ```

