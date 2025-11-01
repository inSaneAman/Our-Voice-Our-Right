import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';

const SNAPSHOTS_DIR = join(process.cwd(), 'public', 'snapshots');

/**
 * Ensure snapshots directory exists
 */
function ensureSnapshotsDir(stateCode: string) {
  const stateDir = join(SNAPSHOTS_DIR, stateCode);
  if (!existsSync(stateDir)) {
    mkdirSync(stateDir, { recursive: true });
  }
  return stateDir;
}

/**
 * Get snapshot file path for a district
 */
export function getSnapshotPath(stateCode: string, districtCode: string): string {
  const stateDir = ensureSnapshotsDir(stateCode);
  return join(stateDir, `${districtCode}.json`);
}

/**
 * Save snapshot for a district
 */
export function saveSnapshot(
  stateCode: string,
  districtCode: string,
  data: any
): void {
  try {
    const filePath = getSnapshotPath(stateCode, districtCode);
    const snapshot = {
      state_code: stateCode,
      district_code: districtCode,
      district_name: data.district_name || null,
      snapshot_date: new Date().toISOString(),
      data,
    };
    writeFileSync(filePath, JSON.stringify(snapshot, null, 2), 'utf-8');
    console.log(`[Snapshot] Saved snapshot for ${stateCode}/${districtCode}`);
  } catch (error: any) {
    console.error(`[Snapshot] Failed to save snapshot for ${stateCode}/${districtCode}:`, error.message);
  }
}

/**
 * Load snapshot for a district (fallback)
 */
export function loadSnapshot(
  stateCode: string,
  districtCode: string
): any | null {
  try {
    const filePath = getSnapshotPath(stateCode, districtCode);
    if (!existsSync(filePath)) {
      return null;
    }
    
    const content = readFileSync(filePath, 'utf-8');
    const snapshot = JSON.parse(content);
    
    // Check if snapshot is too old (more than 7 days)
    const snapshotDate = new Date(snapshot.snapshot_date);
    const daysOld = (Date.now() - snapshotDate.getTime()) / (1000 * 60 * 60 * 24);
    
    if (daysOld > 7) {
      console.warn(`[Snapshot] Snapshot for ${stateCode}/${districtCode} is ${daysOld.toFixed(1)} days old`);
    }
    
    return snapshot.data;
  } catch (error: any) {
    console.error(`[Snapshot] Failed to load snapshot for ${stateCode}/${districtCode}:`, error.message);
    return null;
  }
}

/**
 * Check if snapshot exists
 */
export function hasSnapshot(stateCode: string, districtCode: string): boolean {
  const filePath = getSnapshotPath(stateCode, districtCode);
  return existsSync(filePath);
}

