import type {
  BackupRecord,
  CaffeineLog,
  ChildProfile,
  ChildRoutineRecord,
  GroceryItem,
  MealPlanItem,
  MenstrualCycle,
  NoteRecord,
  ReminderRecord,
  SleepLog,
  TaskRecord,
  TransformationPhase,
  UserProfile,
  WeeklyReview,
  WellnessCheckIn,
} from '../types/models';

export const LOCAL_OWNER_ID = 'local_device';

const DB_NAME = 'life-reset-2027-local-db';
const DB_VERSION = 1;
const STORE_NAME = 'collections';
const LS_PREFIX = 'life_reset_2027_v1_';

export type LocalCollectionName =
  | 'childProfiles'
  | 'phases'
  | 'tasks'
  | 'wellnessCheckIns'
  | 'sleepLogs'
  | 'caffeineLogs'
  | 'mealPlans'
  | 'groceryItems'
  | 'menstrualCycles'
  | 'childRoutines'
  | 'notes'
  | 'reminders'
  | 'weeklyReviews'
  | 'backupRecords';

const ALL_COLLECTIONS: LocalCollectionName[] = [
  'childProfiles',
  'phases',
  'tasks',
  'wellnessCheckIns',
  'sleepLogs',
  'caffeineLogs',
  'mealPlans',
  'groceryItems',
  'menstrualCycles',
  'childRoutines',
  'notes',
  'reminders',
  'weeklyReviews',
  'backupRecords',
];

export interface LocalCollectionsSnapshot {
  childProfiles: ChildProfile[];
  phases: TransformationPhase[];
  tasks: TaskRecord[];
  wellnessCheckIns: WellnessCheckIn[];
  sleepLogs: SleepLog[];
  caffeineLogs: CaffeineLog[];
  mealPlans: MealPlanItem[];
  groceryItems: GroceryItem[];
  menstrualCycles: MenstrualCycle[];
  childRoutines: ChildRoutineRecord[];
  notes: NoteRecord[];
  reminders: ReminderRecord[];
  weeklyReviews: WeeklyReview[];
  backupRecords: BackupRecord[];
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openLocalDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

/**
 * Ask mobile browsers (Chrome Android, Safari PWA, etc.) to keep local storage durable.
 */
export async function requestPersistentDeviceStorage(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      return await navigator.storage.persist();
    }
  } catch {
    // Best-effort only
  }
  return false;
}

async function readKey<T>(key: string): Promise<T | null> {
  const db = await openLocalDb();
  if (db) {
    try {
      const val = await new Promise<T | null>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(key);
        req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
        req.onerror = () => reject(req.error);
      });
      if (val !== null) return val;
    } catch {
      // Fall through to localStorage fallback
    }
  }

  try {
    const raw = window.localStorage.getItem(`${LS_PREFIX}${key}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function writeKey<T>(key: string, value: T): Promise<void> {
  let savedToIdb = false;
  const db = await openLocalDb();
  if (db) {
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      savedToIdb = true;
    } catch {
      savedToIdb = false;
    }
  }

  // Also mirror small payloads or fallback to localStorage if IndexedDB unavailable
  try {
    window.localStorage.setItem(`${LS_PREFIX}${key}`, JSON.stringify(value));
  } catch {
    if (!savedToIdb) {
      throw new Error('Device storage is full or restricted. Please export a backup and free up space.');
    }
  }
}

export function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      result[k] = v;
    }
  }
  return result as Partial<T>;
}

export async function getLocalProfile(): Promise<UserProfile | null> {
  return readKey<UserProfile>('profile');
}

export async function saveLocalProfile(profile: UserProfile): Promise<UserProfile> {
  const now = new Date().toISOString();
  const payload: UserProfile = {
    ...profile,
    ownerId: LOCAL_OWNER_ID,
    createdAt: profile.createdAt || now,
    updatedAt: now,
  };
  await writeKey('profile', stripUndefined(payload as unknown as Record<string, unknown>));
  return payload;
}

export async function loadCollection<T>(name: LocalCollectionName): Promise<T[]> {
  const data = await readKey<T[]>(name);
  return Array.isArray(data) ? data : [];
}

export async function saveCollection<T>(name: LocalCollectionName, items: T[]): Promise<void> {
  await writeKey(name, items);
}

export async function loadAllLocalCollections(): Promise<LocalCollectionsSnapshot> {
  const [
    childProfiles,
    phases,
    tasks,
    wellnessCheckIns,
    sleepLogs,
    caffeineLogs,
    mealPlans,
    groceryItems,
    menstrualCycles,
    childRoutines,
    notes,
    reminders,
    weeklyReviews,
    backupRecords,
  ] = await Promise.all([
    loadCollection<ChildProfile>('childProfiles'),
    loadCollection<TransformationPhase>('phases'),
    loadCollection<TaskRecord>('tasks'),
    loadCollection<WellnessCheckIn>('wellnessCheckIns'),
    loadCollection<SleepLog>('sleepLogs'),
    loadCollection<CaffeineLog>('caffeineLogs'),
    loadCollection<MealPlanItem>('mealPlans'),
    loadCollection<GroceryItem>('groceryItems'),
    loadCollection<MenstrualCycle>('menstrualCycles'),
    loadCollection<ChildRoutineRecord>('childRoutines'),
    loadCollection<NoteRecord>('notes'),
    loadCollection<ReminderRecord>('reminders'),
    loadCollection<WeeklyReview>('weeklyReviews'),
    loadCollection<BackupRecord>('backupRecords'),
  ]);

  return {
    childProfiles,
    phases: phases.sort((a, b) => a.phaseNumber - b.phaseNumber),
    tasks: tasks.sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999)),
    wellnessCheckIns: wellnessCheckIns.sort((a, b) => b.date.localeCompare(a.date)),
    sleepLogs: sleepLogs.sort((a, b) => b.date.localeCompare(a.date)),
    caffeineLogs: caffeineLogs.sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)),
    mealPlans,
    groceryItems,
    menstrualCycles: menstrualCycles.sort((a, b) => b.startDate.localeCompare(a.startDate)),
    childRoutines,
    notes: notes.sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date)),
    reminders: reminders.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)),
    weeklyReviews: weeklyReviews.sort((a, b) => b.periodEnd.localeCompare(a.periodEnd)),
    backupRecords,
  };
}

export async function clearAllLocalData(): Promise<void> {
  const db = await openLocalDb();
  if (db) {
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // Ignore IDB clear failure
    }
  }

  try {
    window.localStorage.removeItem(`${LS_PREFIX}profile`);
    for (const col of ALL_COLLECTIONS) {
      window.localStorage.removeItem(`${LS_PREFIX}${col}`);
    }
  } catch {
    // Ignore localStorage restrictions
  }
}

export async function getLocalStorageEstimate(): Promise<{
  backend: 'IndexedDB + localStorage' | 'localStorage';
  usedKB: number | null;
}> {
  const db = await openLocalDb();
  let usedKB: number | null = null;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      if (typeof est.usage === 'number') {
        usedKB = Math.max(1, Math.round(est.usage / 1024));
      }
    }
  } catch {
    // Optional browser API
  }
  return {
    backend: db ? 'IndexedDB + localStorage' : 'localStorage',
    usedKB,
  };
}
