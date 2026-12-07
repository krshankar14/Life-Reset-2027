import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, stripUndefined } from '../lib/firebase';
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

export const SUBCOLLECTIONS = [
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
] as const;

export type SubcollectionName = (typeof SUBCOLLECTIONS)[number];

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUserProfile(
  uid: string,
  profile: Omit<UserProfile, 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<UserProfile> {
  const path = `users/${uid}`;
  const payload = stripUndefined({
    ...profile,
    ownerId: uid,
    version: 1,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, 'users', uid), payload);
    return {
      ...profile,
      ownerId: uid,
      version: 1,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  patch: Partial<Omit<UserProfile, 'ownerId' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `users/${uid}`;
  const payload = stripUndefined({
    ...patch,
    updatedAt: serverTimestamp(),
  });
  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listUserSubcollection<T>(
  uid: string,
  subcollection: SubcollectionName,
  maxItems: number = 200
): Promise<T[]> {
  const path = `users/${uid}/${subcollection}`;
  try {
    const q = query(
      collection(db, 'users', uid, subcollection),
      where('ownerId', '==', uid),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as T);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createSubDoc<T extends { id: string; ownerId: string }>(
  uid: string,
  subcollection: SubcollectionName,
  record: Omit<T, 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<T> {
  const path = `users/${uid}/${subcollection}/${record.id}`;
  const isAudit = subcollection === 'backupRecords';
  const payload = stripUndefined({
    ...record,
    ownerId: uid,
    createdAt: serverTimestamp(),
    ...(isAudit ? {} : { updatedAt: serverTimestamp() }),
  });
  try {
    await setDoc(doc(db, 'users', uid, subcollection, record.id), payload);
    return {
      ...record,
      ownerId: uid,
    } as unknown as T;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSubDoc<T extends { id: string }>(
  uid: string,
  subcollection: SubcollectionName,
  id: string,
  patch: Partial<Omit<T, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `users/${uid}/${subcollection}/${id}`;
  const payload = stripUndefined({
    ...patch,
    updatedAt: serverTimestamp(),
  });
  try {
    await updateDoc(doc(db, 'users', uid, subcollection, id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSubDoc(
  uid: string,
  subcollection: SubcollectionName,
  id: string
): Promise<void> {
  const path = `users/${uid}/${subcollection}/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, subcollection, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function batchCreateSubDocs<T extends { id: string; ownerId: string }>(
  uid: string,
  subcollection: SubcollectionName,
  records: Omit<T, 'createdAt' | 'updatedAt'>[]
): Promise<void> {
  if (!records.length) return;
  const path = `users/${uid}/${subcollection}`;
  const isAudit = subcollection === 'backupRecords';
  try {
    // Firestore batch limit is 500; chunk safely at 400
    for (let i = 0; i < records.length; i += 400) {
      const chunk = records.slice(i, i + 400);
      const batch = writeBatch(db);
      for (const rec of chunk) {
        const ref = doc(db, 'users', uid, subcollection, rec.id);
        batch.set(
          ref,
          stripUndefined({
            ...rec,
            ownerId: uid,
            createdAt: serverTimestamp(),
            ...(isAudit ? {} : { updatedAt: serverTimestamp() }),
          })
        );
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface LoadedUserData {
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

export async function loadAllUserCollections(uid: string): Promise<LoadedUserData> {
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
    listUserSubcollection<ChildProfile>(uid, 'childProfiles', 20),
    listUserSubcollection<TransformationPhase>(uid, 'phases', 20),
    listUserSubcollection<TaskRecord>(uid, 'tasks', 250),
    listUserSubcollection<WellnessCheckIn>(uid, 'wellnessCheckIns', 120),
    listUserSubcollection<SleepLog>(uid, 'sleepLogs', 150),
    listUserSubcollection<CaffeineLog>(uid, 'caffeineLogs', 200),
    listUserSubcollection<MealPlanItem>(uid, 'mealPlans', 150),
    listUserSubcollection<GroceryItem>(uid, 'groceryItems', 150),
    listUserSubcollection<MenstrualCycle>(uid, 'menstrualCycles', 80),
    listUserSubcollection<ChildRoutineRecord>(uid, 'childRoutines', 150),
    listUserSubcollection<NoteRecord>(uid, 'notes', 200),
    listUserSubcollection<ReminderRecord>(uid, 'reminders', 120),
    listUserSubcollection<WeeklyReview>(uid, 'weeklyReviews', 50),
    listUserSubcollection<BackupRecord>(uid, 'backupRecords', 40),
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
    childRoutines: childRoutines.sort((a, b) => b.date.localeCompare(a.date)),
    notes: notes.sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date)),
    reminders: reminders.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)),
    weeklyReviews: weeklyReviews.sort((a, b) => b.periodStart.localeCompare(a.periodStart)),
    backupRecords,
  };
}

export async function clearSubcollection(uid: string, subcollection: SubcollectionName): Promise<void> {
  const path = `users/${uid}/${subcollection}`;
  try {
    const q = query(
      collection(db, 'users', uid, subcollection),
      where('ownerId', '==', uid),
      limit(400)
    );
    const snap = await getDocs(q);
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAllUserData(uid: string): Promise<void> {
  for (const sub of SUBCOLLECTIONS) {
    await clearSubcollection(uid, sub);
  }
  const path = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
