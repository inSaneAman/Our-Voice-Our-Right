export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'Our Voice, Our Rights';

export const DEFAULT_STATE_CODE = process.env.NEXT_PUBLIC_DEFAULT_STATE_CODE || 'HP';
export const DEFAULT_STATE_NAME = process.env.NEXT_PUBLIC_DEFAULT_STATE_NAME || 'Himachal Pradesh';

export const CACHE_TTL = {
  SHORT: 1000 * 60 * 5, // 5 minutes
  MEDIUM: 1000 * 60 * 10, // 10 minutes
  LONG: 1000 * 60 * 30, // 30 minutes
};

export const API_CONFIG = {
  RATE_LIMIT_DELAY: 100, // 100ms between requests (10 QPS)
  MAX_RETRIES: 5,
  INITIAL_DELAY: 1000,
  MAX_DELAY: 60000,
  BACKOFF_MULTIPLIER: 2,
};

export const PWA_CONFIG = {
  CACHE_NAME: 'our-voice-rights-v1',
  OFFLINE_PAGE: '/offline',
};

