export interface GeolocationResult {
  district?: string;
  districtCode?: string;
  districtName?: string;
  state?: string;
  stateCode?: string;
  stateName?: string;
  lat?: number;
  lon?: number;
  error?: string;
  confidence?: 'high' | 'medium' | 'low';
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

    // Extract district and state from address (multiple possible field names)
    const district = address.county || address.state_district || address.district || address.suburb || '';
    const state = address.state || address.region || '';

    return {
      district,
      state,
      lat,
      lon,
      confidence: district && state ? 'high' : district || state ? 'medium' : 'low',
    };
  } catch (error: any) {
    return {
      error: error.message || 'Geocoding failed',
    };
  }
}

/**
 * State name mapping for common variations
 */
const STATE_NAME_MAP: Record<string, string[]> = {
  'Himachal Pradesh': ['Himachal Pradesh', 'HP', 'himachal pradesh', 'HIMACHAL PRADESH'],
  'Uttar Pradesh': ['Uttar Pradesh', 'UP', 'uttar pradesh', 'UTTAR PRADESH'],
  // Add more as needed
};

/**
 * Normalize district/state names for matching
 * Handles common variations, abbreviations, and formatting
 */
export function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/district/gi, '')
    .replace(/dist/gi, '')
    .replace(/\./g, '')
    .trim();
}

/**
 * Check if two names match (with fuzzy matching)
 */
export function namesMatch(name1: string, name2: string): boolean {
  const n1 = normalizeName(name1);
  const n2 = normalizeName(name2);
  
  // Exact match
  if (n1 === n2) return true;
  
  // Contains match (one contains the other)
  if (n1.includes(n2) || n2.includes(n1)) return true;
  
  // Common abbreviations/variants
  const variants: Record<string, string[]> = {
    'uttar pradesh': ['up', 'u.p.', 'u p'],
    'himachal pradesh': ['hp', 'h.p.', 'h p', 'himachal'],
    'maharastra': ['maharashtra'],
    'madhya pradesh': ['mp', 'm.p.', 'm p'],
    'tamil nadu': ['tn', 't.n.', 't n'],
    'west bengal': ['wb', 'w.b.', 'w b', 'bengal'],
  };
  
  for (const [key, values] of Object.entries(variants)) {
    if ((n1 === key || values.includes(n1)) && (n2 === key || values.includes(n2))) {
      return true;
    }
  }
  
  return false;
}
