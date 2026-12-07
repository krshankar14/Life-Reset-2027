import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_DASHBOARD_CARDS,
  createInitialSevenPhases,
  createInitialTasks,
} from '../lib/templates';
import { makeSafeId, toISODate } from '../lib/utils';
import {
  LOCAL_OWNER_ID,
  clearAllLocalData,
  getLocalProfile,
  loadAllLocalCollections,
  requestPersistentDeviceStorage,
  saveCollection,
  saveLocalProfile,
  stripUndefined,
  type LocalCollectionName,
} from '../services/localStorageService';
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
  dataLoading: boolean;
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
  saveProfilePatch: (patch: Partial<UserProfile>) => Promise<void>;
  completeOnboarding: (
    profileData: Partial<UserProfile>,
    children: Omit<ChildProfile, 'ownerId' | 'createdAt' | 'updatedAt'>[],
    confirmedWeek1Ids: string[]
  ) => Promise<void>;
  setEnergyMode: (mode: EnergyMode) => Promise<void>;
  // Local CRUD helpers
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
  deleteAllLocalData: () => Promise<void>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

function createDefaultLocalProfile(): UserProfile {
  return {
    ownerId: LOCAL_OWNER_ID,
    preferredName: 'Friend',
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
    darkMode: false,
    week1ConfirmedIds: [],
    version: 1,
  };
}

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dataLoading, setDataLoading] = useState(true);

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

  const loadFromDevice = useCallback(async () => {
    setDataLoading(true);
    try {
      await requestPersistentDeviceStorage();
      let existingProfile = await getLocalProfile();
      if (!existingProfile) {
        existingProfile = await saveLocalProfile(createDefaultLocalProfile());
      }
      setProfile(existingProfile);

      const data = await loadAllLocalCollections();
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
    } catch {
      showToast({
        text: 'Could not read local device storage. Please check browser storage permissions.',
        tone: 'error',
        retryAction: () => loadFromDevice(),
      });
    } finally {
      setDataLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadFromDevice();
  }, [loadFromDevice]);

  const refreshAllData = useCallback(async () => {
    await loadFromDevice();
  }, [loadFromDevice]);

  const saveProfilePatch = useCallback(
    async (patch: Partial<UserProfile>) => {
      const base = profile || createDefaultLocalProfile();
      const updated = await saveLocalProfile({ ...base, ...patch });
      setProfile(updated);
    },
    [profile]
  );

  const completeOnboarding = useCallback(
    async (
      profileData: Partial<UserProfile>,
      childrenList: Omit<ChildProfile, 'ownerId' | 'createdAt' | 'updatedAt'>[],
      confirmedWeek1Ids: string[]
    ) => {
      const startDate = profileData.transformationStartDate || toISODate();
      const now = new Date().toISOString();

      if (phases.length === 0) {
        const starterPhases = createInitialSevenPhases(LOCAL_OWNER_ID, startDate).map((p) => ({
          ...p,
          createdAt: now,
          updatedAt: now,
        })) as TransformationPhase[];
        await saveCollection('phases', starterPhases);
        setPhases(starterPhases);
      }

      if (tasks.length === 0) {
        const starterTasks = createInitialTasks(LOCAL_OWNER_ID, startDate, confirmedWeek1Ids).map(
          (t) => ({
            ...t,
            createdAt: now,
            updatedAt: now,
          })
        ) as TaskRecord[];
        await saveCollection('tasks', starterTasks);
        setTasks(starterTasks);
      }

      if (childrenList.length > 0 && childProfiles.length === 0) {
        const withOwner = childrenList.map((c) => ({
          ...c,
          ownerId: LOCAL_OWNER_ID,
          createdAt: now,
          updatedAt: now,
        })) as ChildProfile[];
        await saveCollection('childProfiles', withOwner);
        setChildProfiles(withOwner);
      }

      await saveProfilePatch({
        ...profileData,
        transformationStartDate: startDate,
        week1ConfirmedIds: confirmedWeek1Ids,
        onboardingCompleted: true,
      });
      showToast({ text: 'Your personal life reset journey is saved on this device.', tone: 'success' });
    },
    [phases.length, tasks.length, childProfiles.length, saveProfilePatch, showToast]
  );

  const upsertTodayWellness = useCallback(
    async (patch: Partial<WellnessCheckIn>, date: string = toISODate()): Promise<WellnessCheckIn> => {
      const now = new Date().toISOString();
      const existing = wellnessCheckIns.find((w) => w.date === date);
      let updatedItem: WellnessCheckIn;
      let nextList: WellnessCheckIn[];

      if (existing) {
        updatedItem = { ...existing, ...patch, updatedAt: now };
        nextList = wellnessCheckIns.map((w) => (w.id === existing.id ? updatedItem : w));
      } else {
        updatedItem = stripUndefined({
          id: `wl_${date.replace(/-/g, '')}`,
          ownerId: LOCAL_OWNER_ID,
          date,
          energyMode: patch.energyMode || profile?.currentEnergyMode || 'normal',
          ...patch,
          version: 1,
          createdAt: now,
          updatedAt: now,
        } as Record<string, unknown>) as unknown as WellnessCheckIn;
        nextList = [updatedItem, ...wellnessCheckIns].sort((a, b) => b.date.localeCompare(a.date));
      }

      await saveCollection('wellnessCheckIns', nextList);
      setWellnessCheckIns(nextList);
      return updatedItem;
    },
    [wellnessCheckIns, profile?.currentEnergyMode]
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
      const now = new Date().toISOString();
      const created: ChildProfile = {
        ...item,
        id: makeSafeId('child'),
        ownerId: LOCAL_OWNER_ID,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      const next = [...childProfiles, created];
      await saveCollection('childProfiles', next);
      setChildProfiles(next);
      showToast({ text: `${created.name}'s profile saved.`, tone: 'success' });
      return created;
    },
    [childProfiles, showToast]
  );

  const updateChildProfile = useCallback(
    async (id: string, patch: Partial<ChildProfile>) => {
      const now = new Date().toISOString();
      const next = childProfiles.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: now } : c));
      await saveCollection('childProfiles', next);
      setChildProfiles(next);
      showToast({ text: 'Child profile updated.', tone: 'success' });
    },
    [childProfiles, showToast]
  );

  const deleteChildProfile = useCallback(
    async (id: string) => {
      const next = childProfiles.filter((c) => c.id !== id);
      await saveCollection('childProfiles', next);
      setChildProfiles(next);
      showToast({ text: 'Child profile removed.', tone: 'info' });
    },
    [childProfiles, showToast]
  );

  // Phases
  const updatePhase = useCallback(
    async (id: string, patch: Partial<TransformationPhase>) => {
      const now = new Date().toISOString();
      const next = phases.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: now } : p));
      await saveCollection('phases', next);
      setPhases(next);
      showToast({ text: 'Roadmap phase saved.', tone: 'success' });
    },
    [phases, showToast]
  );

  // Tasks (Unified Single Source of Truth)
  const addTask = useCallback(
    async (item: Omit<TaskRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const created: TaskRecord = {
        ...item,
        id: makeSafeId('task'),
        ownerId: LOCAL_OWNER_ID,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      const next = [...tasks, created].sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
      await saveCollection('tasks', next);
      setTasks(next);
      showToast({ text: 'Task saved.', tone: 'success' });
      return created;
    },
    [tasks, showToast]
  );

  const updateTask = useCallback(
    async (id: string, patch: Partial<TaskRecord>, withUndoLabel?: string) => {
      const previous = tasks.find((t) => t.id === id);
      const now = new Date().toISOString();
      const next = tasks.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: now } : t));
      await saveCollection('tasks', next);
      setTasks(next);
      if (withUndoLabel && previous) {
        showToast({
          text: withUndoLabel,
          tone: 'success',
          undoAction: async () => {
            const reverted = next.map((t) => (t.id === id ? previous : t));
            await saveCollection('tasks', reverted);
            setTasks(reverted);
          },
        });
      }
    },
    [tasks, showToast]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      const next = tasks.filter((t) => t.id !== id);
      await saveCollection('tasks', next);
      setTasks(next);
      showToast({ text: 'Task deleted.', tone: 'info' });
    },
    [tasks, showToast]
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
      const now = new Date().toISOString();
      const created: SleepLog = {
        ...item,
        id: makeSafeId('sleep'),
        ownerId: LOCAL_OWNER_ID,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      const next = [created, ...sleepLogs].sort((a, b) => b.date.localeCompare(a.date));
      await saveCollection('sleepLogs', next);
      setSleepLogs(next);
      showToast({ text: 'Sleep log saved.', tone: 'success' });
      return created;
    },
    [sleepLogs, showToast]
  );

  const updateSleepLog = useCallback(
    async (id: string, patch: Partial<SleepLog>) => {
      const now = new Date().toISOString();
      const next = sleepLogs.map((s) => (s.id === id ? { ...s, ...patch, updatedAt: now } : s));
      await saveCollection('sleepLogs', next);
      setSleepLogs(next);
      showToast({ text: 'Sleep log updated.', tone: 'success' });
    },
    [sleepLogs, showToast]
  );

  const deleteSleepLog = useCallback(
    async (id: string) => {
      const next = sleepLogs.filter((s) => s.id !== id);
      await saveCollection('sleepLogs', next);
      setSleepLogs(next);
      showToast({ text: 'Sleep log removed.', tone: 'info' });
    },
    [sleepLogs, showToast]
  );

  // Caffeine logs
  const addCaffeineLog = useCallback(
    async (item: Omit<CaffeineLog, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const created: CaffeineLog = {
        ...item,
        id: makeSafeId('caf'),
        ownerId: LOCAL_OWNER_ID,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      const next = [created, ...caffeineLogs].sort((a, b) =>
        `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)
      );
      await saveCollection('caffeineLogs', next);
      setCaffeineLogs(next);
      showToast({ text: 'Caffeine entry saved.', tone: 'success' });
      return created;
    },
    [caffeineLogs, showToast]
  );

  const deleteCaffeineLog = useCallback(
    async (id: string) => {
      const next = caffeineLogs.filter((c) => c.id !== id);
      await saveCollection('caffeineLogs', next);
      setCaffeineLogs(next);
      showToast({ text: 'Caffeine entry removed.', tone: 'info' });
    },
    [caffeineLogs, showToast]
  );

  // Meals & Grocery
  const addMealPlanItem = useCallback(
    async (item: Omit<MealPlanItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const created: MealPlanItem = {
        ...item,
        id: makeSafeId('meal'),
        ownerId: LOCAL_OWNER_ID,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      const next = [...mealPlans, created];
      await saveCollection('mealPlans', next);
      setMealPlans(next);
      showToast({ text: 'Meal saved.', tone: 'success' });
      return created;
    },
    [mealPlans, showToast]
  );

  const addMealPlanBatch = useCallback(
    async (items: Omit<MealPlanItem, 'createdAt' | 'updatedAt'>[]) => {
      const now = new Date().toISOString();
      const stamped = items.map((m) => ({
        ...m,
        ownerId: LOCAL_OWNER_ID,
        createdAt: now,
        updatedAt: now,
      })) as MealPlanItem[];
      const next = [...mealPlans, ...stamped];
      await saveCollection('mealPlans', next);
      setMealPlans(next);
      showToast({ text: `Added ${items.length} planned meals.`, tone: 'success' });
    },
    [mealPlans, showToast]
  );

  const updateMealPlanItem = useCallback(
    async (id: string, patch: Partial<MealPlanItem>) => {
      const now = new Date().toISOString();
      const next = mealPlans.map((m) => (m.id === id ? { ...m, ...patch, updatedAt: now } : m));
      await saveCollection('mealPlans', next);
      setMealPlans(next);
    },
    [mealPlans]
  );

  const deleteMealPlanItem = useCallback(
    async (id: string) => {
      const next = mealPlans.filter((m) => m.id !== id);
      await saveCollection('mealPlans', next);
      setMealPlans(next);
      showToast({ text: 'Meal removed.', tone: 'info' });
    },
    [mealPlans, showToast]
  );

  const addGroceryItem = useCallback(
    async (item: Omit<GroceryItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const created: GroceryItem = {
        ...item,
        id: makeSafeId('groc'),
        ownerId: LOCAL_OWNER_ID,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      const next = [...groceryItems, created];
      await saveCollection('groceryItems', next);
      setGroceryItems(next);
      return created;
    },
    [groceryItems]
  );

  const addGroceryBatch = useCallback(
    async (items: Omit<GroceryItem, 'createdAt' | 'updatedAt'>[]) => {
      const now = new Date().toISOString();
      const stamped = items.map((g) => ({
        ...g,
        ownerId: LOCAL_OWNER_ID,
        createdAt: now,
        updatedAt: now,
      })) as GroceryItem[];
      const next = [...groceryItems, ...stamped];
      await saveCollection('groceryItems', next);
      setGroceryItems(next);
      showToast({
        text: items.length
          ? `Added ${items.length} new grocery items (duplicates skipped).`
          : 'All meal ingredients are already on your grocery list.',
        tone: 'success',
      });
    },
    [groceryItems, showToast]
  );

  const updateGroceryItem = useCallback(
    async (id: string, patch: Partial<GroceryItem>) => {
      const now = new Date().toISOString();
      const next = groceryItems.map((g) => (g.id === id ? { ...g, ...patch, updatedAt: now } : g));
      await saveCollection('groceryItems', next);
      setGroceryItems(next);
    },
    [groceryItems]
  );

  const deleteGroceryItem = useCallback(
    async (id: string) => {
      const next = groceryItems.filter((g) => g.id !== id);
      await saveCollection('groceryItems', next);
      setGroceryItems(next);
    },
    [groceryItems]
  );

  // Menstrual cycles
  const addMenstrualCycle = useCallback(
    async (item: Omit<MenstrualCycle, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const created: MenstrualCycle = {
        ...item,
        privateOnly: true,
        id: makeSafeId('cyc'),
        ownerId: LOCAL_OWNER_ID,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      const next = [created, ...menstrualCycles].sort((a, b) =>
        b.startDate.localeCompare(a.startDate)
      );
      await saveCollection('menstrualCycles', next);
      setMenstrualCycles(next);
      showToast({ text: 'Private cycle record saved locally.', tone: 'success' });
      return created;
    },
    [menstrualCycles, showToast]
  );

  const updateMenstrualCycle = useCallback(
    async (id: string, patch: Partial<MenstrualCycle>) => {
      const now = new Date().toISOString();
      const next = menstrualCycles.map((c) =>
        c.id === id ? { ...c, ...patch, privateOnly: true as const, updatedAt: now } : c
      );
      await saveCollection('menstrualCycles', next);
      setMenstrualCycles(next);
      showToast({ text: 'Cycle record updated.', tone: 'success' });
    },
    [menstrualCycles, showToast]
  );

  const deleteMenstrualCycle = useCallback(
    async (id: string) => {
      const next = menstrualCycles.filter((c) => c.id !== id);
      await saveCollection('menstrualCycles', next);
      setMenstrualCycles(next);
      showToast({ text: 'Cycle record deleted.', tone: 'info' });
    },
    [menstrualCycles, showToast]
  );

  // Child routines
  const upsertChildRoutine = useCallback(
    async (childId: string, date: string, patch: Partial<ChildRoutineRecord>) => {
      const now = new Date().toISOString();
      const existing = childRoutines.find((r) => r.childId === childId && r.date === date);
      let updatedItem: ChildRoutineRecord;
      let nextList: ChildRoutineRecord[];

      if (existing) {
        updatedItem = { ...existing, ...patch, updatedAt: now };
        nextList = childRoutines.map((r) => (r.id === existing.id ? updatedItem : r));
      } else {
        updatedItem = {
          id: `cr_${childId.slice(0, 16)}_${date.replace(/-/g, '')}`,
          ownerId: LOCAL_OWNER_ID,
          childId,
          date,
          completedItems: patch.completedItems || [],
          ...patch,
          version: 1,
          createdAt: now,
          updatedAt: now,
        };
        nextList = [updatedItem, ...childRoutines];
      }

      await saveCollection('childRoutines', nextList);
      setChildRoutines(nextList);
      return updatedItem;
    },
    [childRoutines]
  );

  // Notes
  const addNote = useCallback(
    async (item: Omit<NoteRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const created: NoteRecord = {
        ...item,
        privateOnly: true,
        id: makeSafeId('note'),
        ownerId: LOCAL_OWNER_ID,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      const next = [created, ...notes].sort(
        (a, b) => Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date)
      );
      await saveCollection('notes', next);
      setNotes(next);
      showToast({ text: 'Private note saved locally.', tone: 'success' });
      return created;
    },
    [notes, showToast]
  );

  const updateNote = useCallback(
    async (id: string, patch: Partial<NoteRecord>) => {
      const now = new Date().toISOString();
      const next = notes
        .map((n) =>
          n.id === id ? { ...n, ...patch, privateOnly: true as const, updatedAt: now } : n
        )
        .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date));
      await saveCollection('notes', next);
      setNotes(next);
    },
    [notes]
  );

  const deleteNote = useCallback(
    async (id: string) => {
      const next = notes.filter((n) => n.id !== id);
      await saveCollection('notes', next);
      setNotes(next);
      showToast({ text: 'Note deleted.', tone: 'info' });
    },
    [notes, showToast]
  );

  // Reminders
  const addReminder = useCallback(
    async (item: Omit<ReminderRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const created: ReminderRecord = {
        ...item,
        id: makeSafeId('rem'),
        ownerId: LOCAL_OWNER_ID,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      const next = [...reminders, created].sort((a, b) =>
        `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
      );
      await saveCollection('reminders', next);
      setReminders(next);
      showToast({ text: 'Reminder saved.', tone: 'success' });
      return created;
    },
    [reminders, showToast]
  );

  const updateReminder = useCallback(
    async (id: string, patch: Partial<ReminderRecord>) => {
      const now = new Date().toISOString();
      const next = reminders.map((r) => (r.id === id ? { ...r, ...patch, updatedAt: now } : r));
      await saveCollection('reminders', next);
      setReminders(next);
    },
    [reminders]
  );

  const deleteReminder = useCallback(
    async (id: string) => {
      const next = reminders.filter((r) => r.id !== id);
      await saveCollection('reminders', next);
      setReminders(next);
      showToast({ text: 'Reminder deleted.', tone: 'info' });
    },
    [reminders, showToast]
  );

  // Weekly Reviews
  const addWeeklyReview = useCallback(
    async (item: Omit<WeeklyReview, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const created: WeeklyReview = {
        ...item,
        id: makeSafeId('rev'),
        ownerId: LOCAL_OWNER_ID,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      const next = [created, ...weeklyReviews];
      await saveCollection('weeklyReviews', next);
      setWeeklyReviews(next);
      showToast({ text: 'Progress review saved.', tone: 'success' });
      return created;
    },
    [weeklyReviews, showToast]
  );

  // Backup audit log
  const logBackupAction = useCallback(
    async (item: Omit<BackupRecord, 'id' | 'ownerId' | 'createdAt'>) => {
      const created: BackupRecord = {
        ...item,
        id: makeSafeId('bkp'),
        ownerId: LOCAL_OWNER_ID,
        createdAt: new Date().toISOString(),
      };
      const next = [created, ...backupRecords].slice(0, 50);
      await saveCollection('backupRecords', next);
      setBackupRecords(next);
    },
    [backupRecords]
  );

  // Restore from versioned JSON backup
  const restoreFromBundle = useCallback(
    async (bundle: AppDataBundle, mode: 'merge' | 'replace') => {
      let imported = 0;
      let skippedDuplicates = 0;
      const now = new Date().toISOString();

      const mergeList = <T extends { id: string }>(
        sub: LocalCollectionName,
        existing: T[],
        incoming: T[]
      ): T[] => {
        const base = mode === 'replace' ? [] : [...existing];
        const existingIds = new Set(base.map((x) => x.id));
        for (const rec of incoming || []) {
          if (!rec || typeof rec !== 'object' || !rec.id) continue;
          if (mode === 'merge' && existingIds.has(rec.id)) {
            skippedDuplicates += 1;
            continue;
          }
          const copy = {
            ...rec,
            ownerId: LOCAL_OWNER_ID,
            updatedAt: now,
          } as Record<string, unknown>;
          if (sub === 'menstrualCycles' || sub === 'notes') {
            copy.privateOnly = true;
          }
          base.push(copy as unknown as T);
          existingIds.add(rec.id);
          imported += 1;
        }
        return base;
      };

      await Promise.all([
        saveCollection('childProfiles', mergeList('childProfiles', childProfiles, bundle.childProfiles || [])),
        saveCollection('phases', mergeList('phases', phases, bundle.phases || [])),
        saveCollection('tasks', mergeList('tasks', tasks, bundle.tasks || [])),
        saveCollection('wellnessCheckIns', mergeList('wellnessCheckIns', wellnessCheckIns, bundle.wellnessCheckIns || [])),
        saveCollection('sleepLogs', mergeList('sleepLogs', sleepLogs, bundle.sleepLogs || [])),
        saveCollection('caffeineLogs', mergeList('caffeineLogs', caffeineLogs, bundle.caffeineLogs || [])),
        saveCollection('mealPlans', mergeList('mealPlans', mealPlans, bundle.mealPlans || [])),
        saveCollection('groceryItems', mergeList('groceryItems', groceryItems, bundle.groceryItems || [])),
        saveCollection('menstrualCycles', mergeList('menstrualCycles', menstrualCycles, bundle.menstrualCycles || [])),
        saveCollection('childRoutines', mergeList('childRoutines', childRoutines, bundle.childRoutines || [])),
        saveCollection('notes', mergeList('notes', notes, bundle.notes || [])),
        saveCollection('reminders', mergeList('reminders', reminders, bundle.reminders || [])),
        saveCollection('weeklyReviews', mergeList('weeklyReviews', weeklyReviews, bundle.weeklyReviews || [])),
      ]);

      if (bundle.profile) {
        const base = profile || createDefaultLocalProfile();
        await saveLocalProfile({
          ...base,
          ...bundle.profile,
          ownerId: LOCAL_OWNER_ID,
          onboardingCompleted: true,
        });
      }

      await logBackupAction({
        actionType: 'restore',
        format: 'json',
        recordCount: imported,
        schemaVersion: bundle.schemaVersion || '1.0.0',
        summary: `${mode === 'replace' ? 'Replaced' : 'Merged'} ${imported} records (${skippedDuplicates} duplicates skipped).`,
      });

      await loadFromDevice();
      showToast({
        text: `Restore complete: ${imported} records imported${skippedDuplicates ? `, ${skippedDuplicates} duplicates skipped` : ''}.`,
        tone: 'success',
      });
      return { imported, skippedDuplicates };
    },
    [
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
      logBackupAction,
      loadFromDevice,
      showToast,
    ]
  );

  const deleteAllLocalData = useCallback(async () => {
    await clearAllLocalData();
    document.documentElement.classList.remove('dark');
    await loadFromDevice();
    showToast({ text: 'All local device data has been cleared.', tone: 'info' });
  }, [loadFromDevice, showToast]);

  const value = useMemo<AppDataContextValue>(
    () => ({
      dataLoading,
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
      deleteAllLocalData,
    }),
    [
      dataLoading,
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
      deleteAllLocalData,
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
