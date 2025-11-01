'use server';

export interface GeolocationResult {
  district?: string;
  districtCode?: string;
  state?: string;
  stateCode?: string;
  lat?: number;
  lon?: number;
  error?: string;
}

export async function reverseGeocode(lat: number, lon: number): Promise<GeolocationResult> {
  const baseUrl = process.env.GEOCODE_BASE_URL || 'https://nominatim.openstreetmap.org';
  
  try {
    const url = `${baseUrl}/reverse?format=json&lat=${lat}&lon=${lon}&addressdetails=1`;
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'OurVoiceOurRights/1.0',
      },
    });

    if (!response.ok) {
      throw new Error(`Geocoding failed: ${response.statusText}`);
    }

    const data = await response.json();
    const address = data.address;

    // Extract district and state from address
    // Nominatim format may vary, try common field names
    const district = address.county || address.state_district || address.district || '';
    const state = address.state || '';

    return {
      district,
      state,
      lat,
      lon,
    };
  } catch (error: any) {
    return {
      error: error.message || 'Geocoding failed',
    };
  }
}

