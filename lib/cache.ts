import { LRUCache } from 'lru-cache';

// In-memory LRU cache with ~500 entries and 10 minute TTL
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

const cache = new LRUCache<string, any>({
  max: 500,
  ttl: CACHE_TTL_MS,
});

export function getCache(key: string): any {
  return cache.get(key);
}

export function setCache(key: string, value: any, ttl?: number): void {
  cache.set(key, value, { ttl: ttl || CACHE_TTL_MS });
}

export function deleteCache(key: string): void {
  cache.delete(key);
}

export function clearCache(): void {
  cache.clear();
}

export function hasCache(key: string): boolean {
  return cache.has(key);
}

// Get cache stats for debugging
export function getCacheStats() {
  return {
    size: cache.size,
    calculatedSize: cache.calculatedSize || 0,
    max: cache.max,
  };
}
