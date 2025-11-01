/**
 * Simple fuzzy search implementation for district names
 * Matches partial strings, handles typos, and ranks by relevance
 */

export interface FuzzyMatch<T> {
  item: T;
  score: number;
  matched: boolean;
}

/**
 * Calculate similarity score between two strings (0-1)
 */
function similarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();
  
  // Exact match
  if (s1 === s2) return 1.0;
  
  // One contains the other
  if (s1.includes(s2) || s2.includes(s1)) return 0.8;
  
  // Check character overlap
  let matches = 0;
  const minLength = Math.min(s1.length, s2.length);
  
  for (let i = 0; i < minLength; i++) {
    if (s1[i] === s2[i]) matches++;
  }
  
  // Base score on character matches
  let score = matches / Math.max(s1.length, s2.length);
  
  // Boost if starts with query
  if (s2.startsWith(s1.substring(0, Math.min(3, s1.length)))) {
    score += 0.2;
  }
  
  return Math.min(score, 1.0);
}

/**
 * Fuzzy search in an array of items
 */
export function fuzzySearch<T>(
  query: string,
  items: T[],
  getText: (item: T) => string,
  threshold: number = 0.3
): FuzzyMatch<T>[] {
  if (!query.trim()) {
    return items.map(item => ({ item, score: 1, matched: true }));
  }

  const queryLower = query.toLowerCase().trim();
  const results: FuzzyMatch<T>[] = [];

  for (const item of items) {
    const text = getText(item);
    const score = similarity(queryLower, text.toLowerCase());
    
    if (score >= threshold) {
      results.push({
        item,
        score,
        matched: true,
      });
    }
  }

  // Sort by score (highest first)
  results.sort((a, b) => b.score - a.score);

  return results;
}

