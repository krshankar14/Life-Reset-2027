export type LanguageCode = 'en' | 'hi' | 'hinglish';
export type EnergyMode = 'low' | 'normal' | 'high';
export type WeightUnit = 'kg' | 'lb';
export type HeightUnit = 'cm' | 'in';

export type PrimaryTab = 'home' | 'planner' | 'roadmap' | 'progress' | 'profile';

export type LifeAreaModuleId =
  | 'health'
  | 'nutrition'
  | 'sleep'
  | 'caffeine'
  | 'fitness'
  | 'mental'
  | 'children'
  | 'household'
  | 'relationship'
  | 'career'
  | 'independence'
  | 'notes'
  | 'reminders';

export type SecondaryOverlay =
  | null
  | 'notes'
  | 'reminders'
  | 'search'
  | 'settings'
  | 'export_import';

export interface UserProfile {
  ownerId: string;
  preferredName: string;
  email?: string;
  birthDate?: string;
  language: LanguageCode;
  timezone: string;
  currency: string;
  weightUnit: WeightUnit;
  heightUnit: HeightUnit;
  dietaryPreference?: string;
  transformationStartDate?: string;
  onboardingCompleted: boolean;
  selectedGoals?: string[];
  healthLimitations?: string;
  currentSleepBedtime?: string;
  targetSleepBedtime?: string;
  sleepAdjustmentPace?: string;
  caffeineCutoffTime?: string;
  caffeineDailyTarget?: number;
  householdSchedule?: string;
  personalTimePreference?: string;
  currentEnergyMode: EnergyMode;
  dashboardCardOrder?: string[];
  hiddenDashboardCards?: string[];
  hiddenModules?: string[];
  favoriteModules?: string[];
  quietHoursStart?: string;
  quietHoursEnd?: string;
  neutralLockScreenNotifications?: boolean;
  cycleAwarePlanningConsent?: boolean;
  aiCoachingConsent?: boolean;
  approvedEmails?: string[];
  darkMode?: boolean;
  week1ConfirmedIds?: string[];
  version?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChildProfile {
  id: string;
  ownerId: string;
  name: string;
  ageYears?: number;
  schoolName?: string;
  schoolStartTime?: string;
  schoolEndTime?: string;
  interests?: string[];
  dietaryPreferences?: string;
  allergies?: string;
  medicalNotes?: string;
  targetBedtime?: string;
  morningPlayTargetMinutes?: number;
  routineMorning?: string[];
  routineAfternoon?: string[];
  routineEvening?: string[];
  notes?: string;
  version?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PhaseMilestone {
  id: string;
  title: string;
  completed: boolean;
  targetDate?: string;
}

export interface TransformationPhase {
  id: string;
  ownerId: string;
  phaseNumber: number;
  title: string;
  timeline: string;
  status: 'active' | 'paused' | 'completed' | 'upcoming';
  objectives?: string[];
  explanation?: string;
  specialistGuidance?: string;
  targetDate?: string;
  estimatedEffort?: string;
  completionCriteria?: string;
  milestones?: PhaseMilestone[];
  notes?: string;
  version?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'skipped' | 'cancelled';
export type TaskPriority = 'high' | 'medium' | 'low';
export type TaskRecurrence = 'none' | 'daily' | 'weekly' | 'monthly';
export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'unscheduled';
export type AssignedPerson = 'self' | 'partner' | 'shared' | 'external';

export interface TaskRecord {
  id: string;
  ownerId: string;
  title: string;
  description?: string;
  category: string;
  checklistType: string;
  priority: TaskPriority;
  estimatedMinutes?: number;
  dueDate?: string;
  dueTime?: string;
  timeOfDay?: TimeOfDay;
  assignedTo?: AssignedPerson;
  status: TaskStatus;
  skipReason?: string;
  recurrence?: TaskRecurrence;
  completedAt?: string;
  linkedPhaseId?: string;
  linkedMilestoneId?: string;
  linkedChildId?: string;
  energyLevel?: EnergyMode;
  isEssential?: boolean;
  sortOrder?: number;
  notes?: string;
  version?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WellnessCheckIn {
  id: string;
  ownerId: string;
  date: string; // YYYY-MM-DD
  energyMode: EnergyMode;
  mood?: number; // 1-5
  stress?: number; // 1-5
  physicalEnergy?: number; // 1-5
  brainFog?: number; // 1-5
  mentalClarity?: number; // 1-5
  sleepQuality?: number; // 1-5
  waterGlasses?: number;
  movementSteps?: number;
  movementMinutes?: number;
  personalWellbeingMinutes?: number;
  reflectionEnergy?: string;
  reflectionStress?: string;
  reflectionSelfCare?: string;
  reflectionSimplify?: string;
  reflectionPositive?: string;
  notes?: string;
  version?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SleepLog {
  id: string;
  ownerId: string;
  subjectId: string; // 'self' or childId
  subjectName: string;
  date: string; // Wake-up date YYYY-MM-DD
  sleepStart: string; // HH:mm
  wakeUp: string; // HH:mm
  durationMinutes: number;
  nightAwakenings?: number;
  afternoonNapMinutes?: number;
  sleepQuality?: number; // 1-5
  morningEnergy?: number; // 1-5
  screenTimeBeforeBed?: string;
  bedtimeRoutineDone?: boolean;
  notes?: string;
  version?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type BeverageType = 'tea' | 'coffee' | 'green_tea' | 'energy_drink' | 'other';

export interface CaffeineLog {
  id: string;
  ownerId: string;
  date: string;
  time: string;
  beverageType: BeverageType;
  servingSize?: string;
  servings: number;
  estimatedMg?: number;
  caffeineUnknown: boolean;
  reason?: string;
  cravingLevel?: number; // 1-5
  withdrawalSymptoms?: string;
  notes?: string;
  version?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface MealPlanItem {
  id: string;
  ownerId: string;
  weekStartDate: string; // YYYY-MM-DD (Monday)
  dayOfWeek: number; // 0 = Monday .. 6 = Sunday
  date?: string;
  mealType: MealType;
  title: string;
  timing?: string;
  isFamilyMeal: boolean;
  ingredients?: string[];
  tags?: string[];
  adultCalories?: number;
  adultProteinG?: number;
  completed?: boolean;
  notes?: string;
  version?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GroceryItem {
  id: string;
  ownerId: string;
  name: string;
  normalizedName: string;
  category: string;
  quantity?: string;
  checked: boolean;
  inStock: boolean;
  sourceMealIds?: string[];
  notes?: string;
  version?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type FlowIntensity = 'light' | 'medium' | 'heavy' | 'spotting';

export interface MenstrualCycle {
  id: string;
  ownerId: string;
  startDate: string;
  endDate?: string;
  flowIntensity: FlowIntensity;
  spotting?: boolean;
  irregularObservation?: string;
  lateOrMissedObservation?: string;
  symptoms?: string[];
  symptomIntensity?: number; // 1-5
  privateOnly: true;
  notes?: string;
  version?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChildRoutineRecord {
  id: string;
  ownerId: string;
  childId: string;
  date: string;
  completedItems: string[];
  schoolPunctuality?: 'on_time' | 'delayed' | 'holiday' | 'na';
  morningBehaviourNote?: string;
  tantrumObservation?: string;
  outdoorMinutes?: number;
  daylightMinutes?: number;
  notes?: string;
  version?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NoteRecord {
  id: string;
  ownerId: string;
  title?: string;
  content: string;
  module: string;
  linkedEntityType?: string;
  linkedEntityId?: string;
  linkedEntityTitle?: string;
  date: string;
  tags?: string[];
  pinned: boolean;
  important: boolean;
  includeInExport: boolean;
  privateOnly: true;
  version?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ReminderRecurrence = 'once' | 'daily' | 'weekly' | 'monthly' | 'annual';
export type ReminderStatus = 'active' | 'snoozed' | 'paused' | 'completed';

export interface ReminderRecord {
  id: string;
  ownerId: string;
  title: string;
  description?: string;
  module: string;
  linkedEntityType?: string;
  linkedEntityId?: string;
  date: string;
  time: string;
  timezone: string;
  recurrence: ReminderRecurrence;
  advanceMinutes?: number;
  neutralLockScreen: boolean;
  status: ReminderStatus;
  snoozedUntil?: string;
  lastTriggeredAt?: string;
  deliveryChannel?: 'in_app' | 'browser_notification';
  version?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WeeklyReview {
  id: string;
  ownerId: string;
  periodType: 'weekly' | 'monthly';
  periodStart: string;
  periodEnd: string;
  wins?: string;
  missedActivities?: string;
  mainObstacles?: string;
  physicalEnergyNote?: string;
  mentalWellbeingNote?: string;
  familyRoutinesNote?: string;
  personalTimeNote?: string;
  professionalDevNote?: string;
  continueItems?: string;
  stopItems?: string;
  startItems?: string;
  nextTopThreePriorities?: string[];
  appliedToTasks?: boolean;
  version?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BackupRecord {
  id: string;
  ownerId: string;
  actionType: 'backup' | 'restore' | 'export' | 'import';
  format: 'json' | 'zip' | 'pdf' | 'csv';
  recordCount: number;
  schemaVersion: string;
  summary?: string;
  createdAt?: unknown;
}

export interface AppDataBundle {
  schemaVersion: string;
  exportedAt: string;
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
}

export type QuickAddActionType =
  | 'menu'
  | 'task'
  | 'note'
  | 'sleep'
  | 'caffeine'
  | 'water'
  | 'meal'
  | 'period'
  | 'mood'
  | 'child_routine'
  | 'reminder';
