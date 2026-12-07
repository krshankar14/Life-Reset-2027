import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, signOutUser } from '../lib/firebase';
import {
  DEFAULT_DASHBOARD_CARDS,
  createInitialSevenPhases,
  createInitialTasks,
} from '../lib/templates';
import { makeSafeId, toISODate } from '../lib/utils';
import {
  batchCreateSubDocs,
  clearSubcollection,
  createSubDoc,
  createUserProfile,
  deleteAllUserData,
  deleteSubDoc,
  getUserProfile,
  loadAllUserCollections,
  updateSubDoc,
  updateUserProfile,
  type SubcollectionName,
} from '../services/firestoreService';
import type {
  AppDataBundle,
  BackupRecord,
  CaffeineLog,
  ChildProfile,
  ChildRoutineRecord,
  EnergyMode,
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

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
  undoAction?: () => Promise<void>;
  retryAction?: () => Promise<void>;
}

interface AppDataContextValue {
  authReady: boolean;
  user: User | null;
  dataLoading: boolean;
  accessDeniedMessage: string | null;
  profile: UserProfile | null;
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
  toast: ToastMessage | null;
  dismissToast: () => void;
  showToast: (msg: Omit<ToastMessage, 'id'>) => void;
  refreshAllData: () => Promise<void>;
  signOutAndClear: () => Promise<void>;
  saveProfilePatch: (patch: Partial<UserProfile>) => Promise<void>;
  completeOnboarding: (
    profileData: Partial<UserProfile>,
    children: Omit<ChildProfile, 'ownerId' | 'createdAt' | 'updatedAt'>[],
    confirmedWeek1Ids: string[]
  ) => Promise<void>;
  setEnergyMode: (mode: EnergyMode) => Promise<void>;
  // Generic CRUD helpers for subcollections
  addChildProfile: (item: Omit<ChildProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<ChildProfile>;
  updateChildProfile: (id: string, patch: Partial<ChildProfile>) => Promise<void>;
  deleteChildProfile: (id: string) => Promise<void>;
  updatePhase: (id: string, patch: Partial<TransformationPhase>) => Promise<void>;
  addTask: (item: Omit<TaskRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<TaskRecord>;
  updateTask: (id: string, patch: Partial<TaskRecord>, withUndoLabel?: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleTaskComplete: (task: TaskRecord) => Promise<void>;
  upsertTodayWellness: (patch: Partial<WellnessCheckIn>, date?: string) => Promise<WellnessCheckIn>;
  addSleepLog: (item: Omit<SleepLog, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<SleepLog>;
  updateSleepLog: (id: string, patch: Partial<SleepLog>) => Promise<void>;
  deleteSleepLog: (id: string) => Promise<void>;
  addCaffeineLog: (item: Omit<CaffeineLog, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<CaffeineLog>;
  deleteCaffeineLog: (id: string) => Promise<void>;
  addMealPlanItem: (item: Omit<MealPlanItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<MealPlanItem>;
  addMealPlanBatch: (items: Omit<MealPlanItem, 'createdAt' | 'updatedAt'>[]) => Promise<void>;
  updateMealPlanItem: (id: string, patch: Partial<MealPlanItem>) => Promise<void>;
  deleteMealPlanItem: (id: string) => Promise<void>;
  addGroceryItem: (item: Omit<GroceryItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<GroceryItem>;
  addGroceryBatch: (items: Omit<GroceryItem, 'createdAt' | 'updatedAt'>[]) => Promise<void>;
  updateGroceryItem: (id: string, patch: Partial<GroceryItem>) => Promise<void>;
  deleteGroceryItem: (id: string) => Promise<void>;
  addMenstrualCycle: (item: Omit<MenstrualCycle, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<MenstrualCycle>;
  updateMenstrualCycle: (id: string, patch: Partial<MenstrualCycle>) => Promise<void>;
  deleteMenstrualCycle: (id: string) => Promise<void>;
  upsertChildRoutine: (childId: string, date: string, patch: Partial<ChildRoutineRecord>) => Promise<ChildRoutineRecord>;
  addNote: (item: Omit<NoteRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<NoteRecord>;
  updateNote: (id: string, patch: Partial<NoteRecord>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  addReminder: (item: Omit<ReminderRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<ReminderRecord>;
  updateReminder: (id: string, patch: Partial<ReminderRecord>) => Promise<void>;
  deleteReminder: (id: string) => Promise<void>;
  addWeeklyReview: (item: Omit<WeeklyReview, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<WeeklyReview>;
  logBackupAction: (item: Omit<BackupRecord, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
  restoreFromBundle: (bundle: AppDataBundle, mode: 'merge' | 'replace') => Promise<{ imported: number; skippedDuplicates: number }>;
  deleteAccountAndData: () => Promise<void>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [accessDeniedMessage, setAccessDeniedMessage] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [childProfiles, setChildProfiles] = useState<ChildProfile[]>([]);
  const [phases, setPhases] = useState<TransformationPhase[]>([]);
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [wellnessCheckIns, setWellnessCheckIns] = useState<WellnessCheckIn[]>([]);
  const [sleepLogs, setSleepLogs] = useState<SleepLog[]>([]);
  const [caffeineLogs, setCaffeineLogs] = useState<CaffeineLog[]>([]);
  const [mealPlans, setMealPlans] = useState<MealPlanItem[]>([]);
  const [groceryItems, setGroceryItems] = useState<GroceryItem[]>([]);
  const [menstrualCycles, setMenstrualCycles] = useState<MenstrualCycle[]>([]);
  const [childRoutines, setChildRoutines] = useState<ChildRoutineRecord[]>([]);
  const [notes, setNotes] = useState<NoteRecord[]>([]);
  const [reminders, setReminders] = useState<ReminderRecord[]>([]);
  const [weeklyReviews, setWeeklyReviews] = useState<WeeklyReview[]>([]);
  const [backupRecords, setBackupRecords] = useState<BackupRecord[]>([]);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((msg: Omit<ToastMessage, 'id'>) => {
    const id = String(Date.now());
    setToast({ ...msg, id });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.undoAction || toast.retryAction ? 6500 : 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (profile?.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [profile?.darkMode]);

  const clearLocalState = useCallback(() => {
    setProfile(null);
    setChildProfiles([]);
    setPhases([]);
    setTasks([]);
    setWellnessCheckIns([]);
    setSleepLogs([]);
    setCaffeineLogs([]);
    setMealPlans([]);
    setGroceryItems([]);
    setMenstrualCycles([]);
    setChildRoutines([]);
    setNotes([]);
    setReminders([]);
    setWeeklyReviews([]);
    setBackupRecords([]);
    setAccessDeniedMessage(null);
    document.documentElement.classList.remove('dark');
  }, []);

  const loadForUser = useCallback(async (u: User) => {
    setDataLoading(true);
    setAccessDeniedMessage(null);
    try {
      let existingProfile = await getUserProfile(u.uid);
      if (!existingProfile) {
        const defaultName = u.displayName?.split(' ')[0] || 'Friend';
        existingProfile = await createUserProfile(u.uid, {
          preferredName: defaultName,
          email: u.email || '',
          language: 'en',
          timezone: 'Asia/Kolkata',
          currency: 'INR',
          weightUnit: 'kg',
          heightUnit: 'cm',
          dietaryPreference: 'Vegetarian',
          transformationStartDate: toISODate(),
          onboardingCompleted: false,
          selectedGoals: [],
          currentSleepBedtime: '23:30',
          targetSleepBedtime: '22:30',
          sleepAdjustmentPace: '15 min earlier each week',
          caffeineCutoffTime: '15:00',
          caffeineDailyTarget: 2,
          currentEnergyMode: 'normal',
          dashboardCardOrder: DEFAULT_DASHBOARD_CARDS,
          hiddenDashboardCards: [],
          hiddenModules: [],
          favoriteModules: ['sleep', 'caffeine', 'nutrition'],
          quietHoursStart: '22:00',
          quietHoursEnd: '07:00',
          neutralLockScreenNotifications: true,
          cycleAwarePlanningConsent: false,
          aiCoachingConsent: false,
          approvedEmails: [],
          darkMode: false,
          week1ConfirmedIds: [],
        });
      }

      // Check optional private approved account list
      if (
        existingProfile.approvedEmails &&
        existingProfile.approvedEmails.length > 0 &&
        u.email &&
        !existingProfile.approvedEmails.map((e) => e.toLowerCase()).includes(u.email.toLowerCase())
      ) {
        setAccessDeniedMessage('This account is not on the approved private family access list.');
        setDataLoading(false);
        return;
      }

      setProfile(existingProfile);
      const data = await loadAllUserCollections(u.uid);
      setChildProfiles(data.childProfiles);
      setPhases(data.phases);
      setTasks(data.tasks);
      setWellnessCheckIns(data.wellnessCheckIns);
      setSleepLogs(data.sleepLogs);
      setCaffeineLogs(data.caffeineLogs);
      setMealPlans(data.mealPlans);
      setGroceryItems(data.groceryItems);
      setMenstrualCycles(data.menstrualCycles);
      setChildRoutines(data.childRoutines);
      setNotes(data.notes);
      setReminders(data.reminders);
      setWeeklyReviews(data.weeklyReviews);
      setBackupRecords(data.backupRecords);
    } catch (err) {
      showToast({
        text: 'Could not load your saved data. Please check your connection and try again.',
        tone: 'error',
        retryAction: () => loadForUser(u),
      });
      throw err;
    } finally {
      setDataLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        loadForUser(firebaseUser).catch(() => {
          // Handled via toast
        });
      } else {
        clearLocalState();
      }
    });
    return unsub;
  }, [loadForUser, clearLocalState]);

  const refreshAllData = useCallback(async () => {
    if (!user) return;
    await loadForUser(user);
  }, [user, loadForUser]);

  const signOutAndClear = useCallback(async () => {
    await signOutUser();
    clearLocalState();
    try {
      sessionStorage.clear();
    } catch {
      // Ignore storage access restrictions
    }
  }, [clearLocalState]);

  const requireUid = useCallback(() => {
    if (!user?.uid) throw new Error('Please sign in to save your changes.');
    return user.uid;
  }, [user]);

  const saveProfilePatch = useCallback(
    async (patch: Partial<UserProfile>) => {
      const uid = requireUid();
      try {
        await updateUserProfile(uid, patch);
        setProfile((prev) => (prev ? { ...prev, ...patch } : prev));
      } catch (err) {
        showToast({
          text: 'Could not save your preferences.',
          tone: 'error',
          retryAction: () => saveProfilePatch(patch),
        });
        throw err;
      }
    },
    [requireUid, showToast]
  );

  const completeOnboarding = useCallback(
    async (
      profileData: Partial<UserProfile>,
      childrenList: Omit<ChildProfile, 'ownerId' | 'createdAt' | 'updatedAt'>[],
      confirmedWeek1Ids: string[]
    ) => {
      const uid = requireUid();
      const startDate = profileData.transformationStartDate || toISODate();

      // Create starter 7 phases and Week 1 + 7-day plan tasks if none exist yet
      if (phases.length === 0) {
        const starterPhases = createInitialSevenPhases(uid, startDate);
        await batchCreateSubDocs<TransformationPhase>(uid, 'phases', starterPhases);
        setPhases(starterPhases as TransformationPhase[]);
      }

      if (tasks.length === 0) {
        const starterTasks = createInitialTasks(uid, startDate, confirmedWeek1Ids);
        await batchCreateSubDocs<TaskRecord>(uid, 'tasks', starterTasks);
        setTasks(starterTasks as TaskRecord[]);
      }

      if (childrenList.length > 0 && childProfiles.length === 0) {
        const withOwner = childrenList.map((c) => ({ ...c, ownerId: uid }));
        await batchCreateSubDocs<ChildProfile>(uid, 'childProfiles', withOwner);
        setChildProfiles(withOwner as ChildProfile[]);
      }

      const finalPatch: Partial<UserProfile> = {
        ...profileData,
        transformationStartDate: startDate,
        week1ConfirmedIds: confirmedWeek1Ids,
        onboardingCompleted: true,
      };
      await updateUserProfile(uid, finalPatch);
      setProfile((prev) => (prev ? { ...prev, ...finalPatch } : prev));
      showToast({ text: 'Your personal life reset journey is ready.', tone: 'success' });
    },
    [requireUid, phases.length, tasks.length, childProfiles.length, showToast]
  );

  const upsertTodayWellness = useCallback(
    async (patch: Partial<WellnessCheckIn>, date: string = toISODate()): Promise<WellnessCheckIn> => {
      const uid = requireUid();
      const existing = wellnessCheckIns.find((w) => w.date === date);
      if (existing) {
        await updateSubDoc<WellnessCheckIn>(uid, 'wellnessCheckIns', existing.id, patch);
        const updated = { ...existing, ...patch };
        setWellnessCheckIns((prev) => prev.map((w) => (w.id === existing.id ? updated : w)));
        return updated;
      } else {
        const id = `wl_${date.replace(/-/g, '')}`;
        const created = await createSubDoc<WellnessCheckIn>(uid, 'wellnessCheckIns', {
          id,
          date,
          energyMode: patch.energyMode || profile?.currentEnergyMode || 'normal',
          ...patch,
          version: 1,
        });
        setWellnessCheckIns((prev) => [created, ...prev].sort((a, b) => b.date.localeCompare(a.date)));
        return created;
      }
    },
    [requireUid, wellnessCheckIns, profile?.currentEnergyMode]
  );

  const setEnergyMode = useCallback(
    async (mode: EnergyMode) => {
      await saveProfilePatch({ currentEnergyMode: mode });
      await upsertTodayWellness({ energyMode: mode });
      showToast({
        text: `Energy mode set to ${mode === 'low' ? 'Low' : mode === 'high' ? 'High' : 'Normal'} energy.`,
        tone: 'success',
      });
    },
    [saveProfilePatch, upsertTodayWellness, showToast]
  );

  // Child profiles
  const addChildProfile = useCallback(
    async (item: Omit<ChildProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const uid = requireUid();
      const created = await createSubDoc<ChildProfile>(uid, 'childProfiles', {
        ...item,
        id: makeSafeId('child'),
        version: 1,
      });
      setChildProfiles((prev) => [...prev, created]);
      showToast({ text: `${created.name}'s profile saved.`, tone: 'success' });
      return created;
    },
    [requireUid, showToast]
  );

  const updateChildProfile = useCallback(
    async (id: string, patch: Partial<ChildProfile>) => {
      const uid = requireUid();
      await updateSubDoc<ChildProfile>(uid, 'childProfiles', id, patch);
      setChildProfiles((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
      showToast({ text: 'Child profile updated.', tone: 'success' });
    },
    [requireUid, showToast]
  );

  const deleteChildProfile = useCallback(
    async (id: string) => {
      const uid = requireUid();
      await deleteSubDoc(uid, 'childProfiles', id);
      setChildProfiles((prev) => prev.filter((c) => c.id !== id));
      showToast({ text: 'Child profile removed.', tone: 'info' });
    },
    [requireUid, showToast]
  );

  // Phases
  const updatePhase = useCallback(
    async (id: string, patch: Partial<TransformationPhase>) => {
      const uid = requireUid();
      await updateSubDoc<TransformationPhase>(uid, 'phases', id, patch);
      setPhases((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
      showToast({ text: 'Roadmap phase saved.', tone: 'success' });
    },
    [requireUid, showToast]
  );

  // Tasks (Unified Single Source of Truth)
  const addTask = useCallback(
    async (item: Omit<TaskRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const uid = requireUid();
      const created = await createSubDoc<TaskRecord>(uid, 'tasks', {
        ...item,
        id: makeSafeId('task'),
        version: 1,
      });
      setTasks((prev) => [...prev, created].sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999)));
      showToast({ text: 'Task saved.', tone: 'success' });
      return created;
    },
    [requireUid, showToast]
  );

  const updateTask = useCallback(
    async (id: string, patch: Partial<TaskRecord>, withUndoLabel?: string) => {
      const uid = requireUid();
      const previous = tasks.find((t) => t.id === id);
      await updateSubDoc<TaskRecord>(uid, 'tasks', id, patch);
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
      if (withUndoLabel && previous) {
        showToast({
          text: withUndoLabel,
          tone: 'success',
          undoAction: async () => {
            await updateSubDoc<TaskRecord>(uid, 'tasks', id, {
              status: previous.status,
              completedAt: previous.completedAt || '',
              skipReason: previous.skipReason || '',
            });
            setTasks((prev) => prev.map((t) => (t.id === id ? previous : t)));
          },
        });
      }
    },
    [requireUid, tasks, showToast]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      const uid = requireUid();
      await deleteSubDoc(uid, 'tasks', id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
      showToast({ text: 'Task deleted.', tone: 'info' });
    },
    [requireUid, showToast]
  );

  const toggleTaskComplete = useCallback(
    async (task: TaskRecord) => {
      const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
      const completedAt = nextStatus === 'completed' ? new Date().toISOString() : '';
      await updateTask(
        task.id,
        { status: nextStatus, completedAt },
        nextStatus === 'completed' ? `Completed "${task.title}"` : `Reopened "${task.title}"`
      );
    },
    [updateTask]
  );

  // Sleep logs
  const addSleepLog = useCallback(
    async (item: Omit<SleepLog, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const uid = requireUid();
      const created = await createSubDoc<SleepLog>(uid, 'sleepLogs', {
        ...item,
        id: makeSafeId('sleep'),
        version: 1,
      });
      setSleepLogs((prev) => [created, ...prev].sort((a, b) => b.date.localeCompare(a.date)));
      showToast({ text: 'Sleep log saved.', tone: 'success' });
      return created;
    },
    [requireUid, showToast]
  );

  const updateSleepLog = useCallback(
    async (id: string, patch: Partial<SleepLog>) => {
      const uid = requireUid();
      await updateSubDoc<SleepLog>(uid, 'sleepLogs', id, patch);
      setSleepLogs((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
      showToast({ text: 'Sleep log updated.', tone: 'success' });
    },
    [requireUid, showToast]
  );

  const deleteSleepLog = useCallback(
    async (id: string) => {
      const uid = requireUid();
      await deleteSubDoc(uid, 'sleepLogs', id);
      setSleepLogs((prev) => prev.filter((s) => s.id !== id));
      showToast({ text: 'Sleep log removed.', tone: 'info' });
    },
    [requireUid, showToast]
  );

  // Caffeine logs
  const addCaffeineLog = useCallback(
    async (item: Omit<CaffeineLog, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const uid = requireUid();
      const created = await createSubDoc<CaffeineLog>(uid, 'caffeineLogs', {
        ...item,
        id: makeSafeId('caf'),
        version: 1,
      });
      setCaffeineLogs((prev) =>
        [created, ...prev].sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
      );
      showToast({ text: 'Caffeine entry saved.', tone: 'success' });
      return created;
    },
    [requireUid, showToast]
  );

  const deleteCaffeineLog = useCallback(
    async (id: string) => {
      const uid = requireUid();
      await deleteSubDoc(uid, 'caffeineLogs', id);
      setCaffeineLogs((prev) => prev.filter((c) => c.id !== id));
      showToast({ text: 'Caffeine entry removed.', tone: 'info' });
    },
    [requireUid, showToast]
  );

  // Meals & Grocery
  const addMealPlanItem = useCallback(
    async (item: Omit<MealPlanItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const uid = requireUid();
      const created = await createSubDoc<MealPlanItem>(uid, 'mealPlans', {
        ...item,
        id: makeSafeId('meal'),
        version: 1,
      });
      setMealPlans((prev) => [...prev, created]);
      showToast({ text: 'Meal saved.', tone: 'success' });
      return created;
    },
    [requireUid, showToast]
  );

  const addMealPlanBatch = useCallback(
    async (items: Omit<MealPlanItem, 'createdAt' | 'updatedAt'>[]) => {
      const uid = requireUid();
      await batchCreateSubDocs<MealPlanItem>(uid, 'mealPlans', items);
      setMealPlans((prev) => [...prev, ...(items as MealPlanItem[])]);
      showToast({ text: `Added ${items.length} planned meals.`, tone: 'success' });
    },
    [requireUid, showToast]
  );

  const updateMealPlanItem = useCallback(
    async (id: string, patch: Partial<MealPlanItem>) => {
      const uid = requireUid();
      await updateSubDoc<MealPlanItem>(uid, 'mealPlans', id, patch);
      setMealPlans((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
    },
    [requireUid]
  );

  const deleteMealPlanItem = useCallback(
    async (id: string) => {
      const uid = requireUid();
      await deleteSubDoc(uid, 'mealPlans', id);
      setMealPlans((prev) => prev.filter((m) => m.id !== id));
      showToast({ text: 'Meal removed.', tone: 'info' });
    },
    [requireUid, showToast]
  );

  const addGroceryItem = useCallback(
    async (item: Omit<GroceryItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const uid = requireUid();
      const created = await createSubDoc<GroceryItem>(uid, 'groceryItems', {
        ...item,
        id: makeSafeId('groc'),
        version: 1,
      });
      setGroceryItems((prev) => [...prev, created]);
      return created;
    },
    [requireUid]
  );

  const addGroceryBatch = useCallback(
    async (items: Omit<GroceryItem, 'createdAt' | 'updatedAt'>[]) => {
      const uid = requireUid();
      await batchCreateSubDocs<GroceryItem>(uid, 'groceryItems', items);
      setGroceryItems((prev) => [...prev, ...(items as GroceryItem[])]);
      showToast({
        text: items.length
          ? `Added ${items.length} new grocery items (duplicates skipped).`
          : 'All meal ingredients are already on your grocery list.',
        tone: 'success',
      });
    },
    [requireUid, showToast]
  );

  const updateGroceryItem = useCallback(
    async (id: string, patch: Partial<GroceryItem>) => {
      const uid = requireUid();
      await updateSubDoc<GroceryItem>(uid, 'groceryItems', id, patch);
      setGroceryItems((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
    },
    [requireUid]
  );

  const deleteGroceryItem = useCallback(
    async (id: string) => {
      const uid = requireUid();
      await deleteSubDoc(uid, 'groceryItems', id);
      setGroceryItems((prev) => prev.filter((g) => g.id !== id));
    },
    [requireUid]
  );

  // Menstrual cycles
  const addMenstrualCycle = useCallback(
    async (item: Omit<MenstrualCycle, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const uid = requireUid();
      const created = await createSubDoc<MenstrualCycle>(uid, 'menstrualCycles', {
        ...item,
        privateOnly: true,
        id: makeSafeId('cyc'),
        version: 1,
      });
      setMenstrualCycles((prev) =>
        [created, ...prev].sort((a, b) => b.startDate.localeCompare(a.startDate))
      );
      showToast({ text: 'Private cycle record saved.', tone: 'success' });
      return created;
    },
    [requireUid, showToast]
  );

  const updateMenstrualCycle = useCallback(
    async (id: string, patch: Partial<MenstrualCycle>) => {
      const uid = requireUid();
      await updateSubDoc<MenstrualCycle>(uid, 'menstrualCycles', id, {
        ...patch,
        privateOnly: true,
      });
      setMenstrualCycles((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
      showToast({ text: 'Cycle record updated.', tone: 'success' });
    },
    [requireUid, showToast]
  );

  const deleteMenstrualCycle = useCallback(
    async (id: string) => {
      const uid = requireUid();
      await deleteSubDoc(uid, 'menstrualCycles', id);
      setMenstrualCycles((prev) => prev.filter((c) => c.id !== id));
      showToast({ text: 'Cycle record deleted.', tone: 'info' });
    },
    [requireUid, showToast]
  );

  // Child routines
  const upsertChildRoutine = useCallback(
    async (childId: string, date: string, patch: Partial<ChildRoutineRecord>) => {
      const uid = requireUid();
      const existing = childRoutines.find((r) => r.childId === childId && r.date === date);
      if (existing) {
        await updateSubDoc<ChildRoutineRecord>(uid, 'childRoutines', existing.id, patch);
        const updated = { ...existing, ...patch };
        setChildRoutines((prev) => prev.map((r) => (r.id === existing.id ? updated : r)));
        return updated;
      } else {
        const id = `cr_${childId.slice(0, 16)}_${date.replace(/-/g, '')}`;
        const created = await createSubDoc<ChildRoutineRecord>(uid, 'childRoutines', {
          id,
          childId,
          date,
          completedItems: patch.completedItems || [],
          ...patch,
          version: 1,
        });
        setChildRoutines((prev) => [created, ...prev]);
        return created;
      }
    },
    [requireUid, childRoutines]
  );

  // Notes
  const addNote = useCallback(
    async (item: Omit<NoteRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const uid = requireUid();
      const created = await createSubDoc<NoteRecord>(uid, 'notes', {
        ...item,
        privateOnly: true,
        id: makeSafeId('note'),
        version: 1,
      });
      setNotes((prev) =>
        [created, ...prev].sort(
          (a, b) => Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date)
        )
      );
      showToast({ text: 'Private note saved.', tone: 'success' });
      return created;
    },
    [requireUid, showToast]
  );

  const updateNote = useCallback(
    async (id: string, patch: Partial<NoteRecord>) => {
      const uid = requireUid();
      await updateSubDoc<NoteRecord>(uid, 'notes', id, { ...patch, privateOnly: true });
      setNotes((prev) =>
        prev
          .map((n) => (n.id === id ? { ...n, ...patch } : n))
          .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date))
      );
    },
    [requireUid]
  );

  const deleteNote = useCallback(
    async (id: string) => {
      const uid = requireUid();
      await deleteSubDoc(uid, 'notes', id);
      setNotes((prev) => prev.filter((n) => n.id !== id));
      showToast({ text: 'Note deleted.', tone: 'info' });
    },
    [requireUid, showToast]
  );

  // Reminders
  const addReminder = useCallback(
    async (item: Omit<ReminderRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const uid = requireUid();
      const created = await createSubDoc<ReminderRecord>(uid, 'reminders', {
        ...item,
        id: makeSafeId('rem'),
        version: 1,
      });
      setReminders((prev) =>
        [...prev, created].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
      );
      showToast({ text: 'Reminder saved.', tone: 'success' });
      return created;
    },
    [requireUid, showToast]
  );

  const updateReminder = useCallback(
    async (id: string, patch: Partial<ReminderRecord>) => {
      const uid = requireUid();
      await updateSubDoc<ReminderRecord>(uid, 'reminders', id, patch);
      setReminders((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    },
    [requireUid]
  );

  const deleteReminder = useCallback(
    async (id: string) => {
      const uid = requireUid();
      await deleteSubDoc(uid, 'reminders', id);
      setReminders((prev) => prev.filter((r) => r.id !== id));
      showToast({ text: 'Reminder deleted.', tone: 'info' });
    },
    [requireUid, showToast]
  );

  // Weekly Reviews
  const addWeeklyReview = useCallback(
    async (item: Omit<WeeklyReview, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const uid = requireUid();
      const created = await createSubDoc<WeeklyReview>(uid, 'weeklyReviews', {
        ...item,
        id: makeSafeId('rev'),
        version: 1,
      });
      setWeeklyReviews((prev) => [created, ...prev]);
      showToast({ text: 'Progress review saved.', tone: 'success' });
      return created;
    },
    [requireUid, showToast]
  );

  // Backup audit log
  const logBackupAction = useCallback(
    async (item: Omit<BackupRecord, 'id' | 'ownerId' | 'createdAt'>) => {
      const uid = requireUid();
      const created = await createSubDoc<BackupRecord>(uid, 'backupRecords', {
        ...item,
        id: makeSafeId('bkp'),
      });
      setBackupRecords((prev) => [created, ...prev]);
    },
    [requireUid]
  );

  // Restore from versioned JSON backup
  const restoreFromBundle = useCallback(
    async (bundle: AppDataBundle, mode: 'merge' | 'replace') => {
      const uid = requireUid();
      let imported = 0;
      let skippedDuplicates = 0;

      const entries: {
        sub: SubcollectionName;
        incoming: { id: string }[];
        existingIds: Set<string>;
      }[] = [
        { sub: 'childProfiles', incoming: bundle.childProfiles || [], existingIds: new Set(childProfiles.map((x) => x.id)) },
        { sub: 'phases', incoming: bundle.phases || [], existingIds: new Set(phases.map((x) => x.id)) },
        { sub: 'tasks', incoming: bundle.tasks || [], existingIds: new Set(tasks.map((x) => x.id)) },
        { sub: 'wellnessCheckIns', incoming: bundle.wellnessCheckIns || [], existingIds: new Set(wellnessCheckIns.map((x) => x.id)) },
        { sub: 'sleepLogs', incoming: bundle.sleepLogs || [], existingIds: new Set(sleepLogs.map((x) => x.id)) },
        { sub: 'caffeineLogs', incoming: bundle.caffeineLogs || [], existingIds: new Set(caffeineLogs.map((x) => x.id)) },
        { sub: 'mealPlans', incoming: bundle.mealPlans || [], existingIds: new Set(mealPlans.map((x) => x.id)) },
        { sub: 'groceryItems', incoming: bundle.groceryItems || [], existingIds: new Set(groceryItems.map((x) => x.id)) },
        { sub: 'menstrualCycles', incoming: bundle.menstrualCycles || [], existingIds: new Set(menstrualCycles.map((x) => x.id)) },
        { sub: 'childRoutines', incoming: bundle.childRoutines || [], existingIds: new Set(childRoutines.map((x) => x.id)) },
        { sub: 'notes', incoming: bundle.notes || [], existingIds: new Set(notes.map((x) => x.id)) },
        { sub: 'reminders', incoming: bundle.reminders || [], existingIds: new Set(reminders.map((x) => x.id)) },
        { sub: 'weeklyReviews', incoming: bundle.weeklyReviews || [], existingIds: new Set(weeklyReviews.map((x) => x.id)) },
      ];

      for (const entry of entries) {
        if (mode === 'replace') {
          await clearSubcollection(uid, entry.sub);
        }
        const toWrite: Record<string, unknown>[] = [];
        for (const rec of entry.incoming) {
          if (!rec || typeof rec !== 'object' || !rec.id) continue;
          if (mode === 'merge' && entry.existingIds.has(rec.id)) {
            skippedDuplicates += 1;
            continue;
          }
          const copy = { ...rec } as Record<string, unknown>;
          delete copy.createdAt;
          delete copy.updatedAt;
          copy.ownerId = uid;
          if (entry.sub === 'menstrualCycles' || entry.sub === 'notes') {
            copy.privateOnly = true;
          }
          toWrite.push(copy);
        }
        if (toWrite.length > 0) {
          await batchCreateSubDocs(uid, entry.sub, toWrite as { id: string; ownerId: string }[]);
          imported += toWrite.length;
        }
      }

      if (bundle.profile) {
        const { ownerId: _o, createdAt: _c, updatedAt: _u, ...safeProfilePatch } = bundle.profile;
        await updateUserProfile(uid, safeProfilePatch);
      }

      await logBackupAction({
        actionType: 'restore',
        format: 'json',
        recordCount: imported,
        schemaVersion: bundle.schemaVersion || '1.0.0',
        summary: `${mode === 'replace' ? 'Replaced' : 'Merged'} ${imported} records (${skippedDuplicates} duplicates skipped).`,
      });

      await refreshAllData();
      showToast({
        text: `Restore complete: ${imported} records imported${skippedDuplicates ? `, ${skippedDuplicates} duplicates skipped` : ''}.`,
        tone: 'success',
      });
      return { imported, skippedDuplicates };
    },
    [
      requireUid,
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
      logBackupAction,
      refreshAllData,
      showToast,
    ]
  );

  const deleteAccountAndData = useCallback(async () => {
    const uid = requireUid();
    await deleteAllUserData(uid);
    await signOutAndClear();
  }, [requireUid, signOutAndClear]);

  const value = useMemo<AppDataContextValue>(
    () => ({
      authReady,
      user,
      dataLoading,
      accessDeniedMessage,
      profile,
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
      toast,
      dismissToast,
      showToast,
      refreshAllData,
      signOutAndClear,
      saveProfilePatch,
      completeOnboarding,
      setEnergyMode,
      addChildProfile,
      updateChildProfile,
      deleteChildProfile,
      updatePhase,
      addTask,
      updateTask,
      deleteTask,
      toggleTaskComplete,
      upsertTodayWellness,
      addSleepLog,
      updateSleepLog,
      deleteSleepLog,
      addCaffeineLog,
      deleteCaffeineLog,
      addMealPlanItem,
      addMealPlanBatch,
      updateMealPlanItem,
      deleteMealPlanItem,
      addGroceryItem,
      addGroceryBatch,
      updateGroceryItem,
      deleteGroceryItem,
      addMenstrualCycle,
      updateMenstrualCycle,
      deleteMenstrualCycle,
      upsertChildRoutine,
      addNote,
      updateNote,
      deleteNote,
      addReminder,
      updateReminder,
      deleteReminder,
      addWeeklyReview,
      logBackupAction,
      restoreFromBundle,
      deleteAccountAndData,
    }),
    [
      authReady,
      user,
      dataLoading,
      accessDeniedMessage,
      profile,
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
      toast,
      dismissToast,
      showToast,
      refreshAllData,
      signOutAndClear,
      saveProfilePatch,
      completeOnboarding,
      setEnergyMode,
      addChildProfile,
      updateChildProfile,
      deleteChildProfile,
      updatePhase,
      addTask,
      updateTask,
      deleteTask,
      toggleTaskComplete,
      upsertTodayWellness,
      addSleepLog,
      updateSleepLog,
      deleteSleepLog,
      addCaffeineLog,
      deleteCaffeineLog,
      addMealPlanItem,
      addMealPlanBatch,
      updateMealPlanItem,
      deleteMealPlanItem,
      addGroceryItem,
      addGroceryBatch,
      updateGroceryItem,
      deleteGroceryItem,
      addMenstrualCycle,
      updateMenstrualCycle,
      deleteMenstrualCycle,
      upsertChildRoutine,
      addNote,
      updateNote,
      deleteNote,
      addReminder,
      updateReminder,
      deleteReminder,
      addWeeklyReview,
      logBackupAction,
      restoreFromBundle,
      deleteAccountAndData,
    ]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
};

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData must be used inside AppDataProvider');
  }
  return ctx;
}
