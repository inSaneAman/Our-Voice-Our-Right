/**
 * Offline storage utility for saving dashboard data
 * Uses IndexedDB (preferred) with localStorage fallback
 */

interface DashboardSnapshot {
  stateCode: string;
  districtCode: string;
  districtName: string;
  timestamp: number;
  currentMetrics: any;
  trendsData: any;
  savedAt: string;
}

const DB_NAME = 'ourVoiceRights';
const DB_VERSION = 1;
const STORE_NAME = 'dashboardSnapshots';
const MAX_SNAPSHOTS = 10; // Keep last 10 dashboards

let db: IDBDatabase | null = null;

/**
 * Initialize IndexedDB
 */
function initDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (db) {
      resolve(db);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(STORE_NAME, {
          keyPath: 'id',
          autoIncrement: true,
        });
        store.createIndex('timestamp', 'timestamp', { unique: false });
        store.createIndex('districtKey', ['stateCode', 'districtCode'], { unique: false });
      }
    };
  });
}

/**
 * Save dashboard snapshot to IndexedDB
 */
export async function saveDashboardSnapshot(
  stateCode: string,
  districtCode: string,
  districtName: string,
  currentMetrics: any,
  trendsData: any
): Promise<void> {
  try {
    const database = await initDB();
    const transaction = database.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);

    const snapshot: DashboardSnapshot = {
      stateCode,
      districtCode,
      districtName,
      timestamp: Date.now(),
      currentMetrics,
      trendsData,
      savedAt: new Date().toISOString(),
    };

    // Add to IndexedDB
    await store.add(snapshot);

    // Keep only last MAX_SNAPSHOTS
    const index = store.index('timestamp');
    const getAllRequest = index.openCursor(null, 'prev');
    
    getAllRequest.onsuccess = (event) => {
      const cursor = (event.target as IDBRequest).result;
      if (cursor) {
        let count = 0;
        const deleteKeys: IDBValidKey[] = [];
        
        cursor.continue();
        
        cursor.onerror = () => {};
        cursor.onsuccess = () => {
          count++;
          if (count > MAX_SNAPSHOTS) {
            deleteKeys.push(cursor.primaryKey);
          }
          cursor.continue();
        };

        // Delete old snapshots after counting
        setTimeout(() => {
          deleteKeys.forEach(key => store.delete(key));
        }, 100);
      }
    };

    // Also save to localStorage as fallback
    try {
      const fallbackKey = `dashboard_${stateCode}_${districtCode}`;
      localStorage.setItem(fallbackKey, JSON.stringify({
        ...snapshot,
        id: Date.now(),
      }));
    } catch (e) {
      // localStorage quota exceeded - ignore
    }
  } catch (error) {
    console.warn('Failed to save dashboard snapshot:', error);
    // Fallback to localStorage only
    try {
      const fallbackKey = `dashboard_${stateCode}_${districtCode}`;
      localStorage.setItem(fallbackKey, JSON.stringify({
        stateCode,
        districtCode,
        districtName,
        timestamp: Date.now(),
        currentMetrics,
        trendsData,
        savedAt: new Date().toISOString(),
      }));
    } catch (e) {
      // Ignore
    }
  }
}

/**
 * Get dashboard snapshot from IndexedDB or localStorage
 */
export async function getDashboardSnapshot(
  stateCode: string,
  districtCode: string
): Promise<DashboardSnapshot | null> {
  try {
    const database = await initDB();
    const transaction = database.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const index = store.index('districtKey');
    
    const keyRange = IDBKeyRange.only([stateCode, districtCode]);
    const request = index.openCursor(keyRange, 'prev'); // Get most recent first

    return new Promise((resolve) => {
      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest).result;
        if (cursor) {
          resolve(cursor.value as DashboardSnapshot);
        } else {
          // Try localStorage fallback
          try {
            const fallbackKey = `dashboard_${stateCode}_${districtCode}`;
            const cached = localStorage.getItem(fallbackKey);
            if (cached) {
              resolve(JSON.parse(cached));
            } else {
              resolve(null);
            }
          } catch (e) {
            resolve(null);
          }
        }
      };

      request.onerror = () => {
        // Try localStorage fallback
        try {
          const fallbackKey = `dashboard_${stateCode}_${districtCode}`;
          const cached = localStorage.getItem(fallbackKey);
          if (cached) {
            resolve(JSON.parse(cached));
          } else {
            resolve(null);
          }
        } catch (e) {
          resolve(null);
        }
      };
    });
  } catch (error) {
    // Fallback to localStorage
    try {
      const fallbackKey = `dashboard_${stateCode}_${districtCode}`;
      const cached = localStorage.getItem(fallbackKey);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (e) {
      // Ignore
    }
    return null;
  }
}

/**
 * Get last viewed dashboard
 */
export async function getLastViewedDashboard(): Promise<{
  stateCode: string;
  districtCode: string;
  districtName: string;
} | null> {
  try {
    const last = localStorage.getItem('last_viewed_dashboard');
    if (last) {
      return JSON.parse(last);
    }
  } catch (e) {
    // Ignore
  }
  return null;
}

/**
 * Save last viewed dashboard
 */
export function saveLastViewedDashboard(
  stateCode: string,
  districtCode: string,
  districtName: string
): void {
  try {
    localStorage.setItem('last_viewed_dashboard', JSON.stringify({
      stateCode,
      districtCode,
      districtName,
      timestamp: Date.now(),
    }));
  } catch (e) {
    // Ignore
  }
}

