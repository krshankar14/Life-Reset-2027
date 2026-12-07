import React, { useEffect, useState } from 'react';
import {
  Baby,
  Bell,
  CalendarPlus,
  CheckSquare,
  Coffee,
  Droplets,
  FileText,
  Flower2,
  Moon,
  Smile,
  Utensils,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { MENSTRUAL_SYMPTOM_OPTIONS } from '../../lib/templates';
import {
  calculateSleepDurationMinutes,
  formatDurationMinutes,
  getWeekStartMonday,
  toHHMM,
  toISODate,
} from '../../lib/utils';
import type {
  BeverageType,
  EnergyMode,
  FlowIntensity,
  MealType,
  QuickAddActionType,
  ReminderRecurrence,
  TimeOfDay,
} from '../../types/models';
import { BottomSheet } from '../common/BottomSheet';

interface QuickAddSheetProps {
  open: boolean;
  initialAction: QuickAddActionType;
  linkedContext?: {
    module?: string;
    linkedEntityType?: string;
    linkedEntityId?: string;
    linkedEntityTitle?: string;
  };
  onClose: () => void;
}

export const QuickAddSheet: React.FC<QuickAddSheetProps> = ({
  open,
  initialAction,
  linkedContext,
  onClose,
}) => {
  const {
    profile,
    childProfiles,
    wellnessCheckIns,
    addTask,
    addNote,
    addSleepLog,
    addCaffeineLog,
    upsertTodayWellness,
    addMealPlanItem,
    addMenstrualCycle,
    addReminder,
    showToast,
  } = useAppData();

  const [action, setAction] = useState<QuickAddActionType>(initialAction);
  const [saving, setSaving] = useState(false);

  // Task state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskCategory, setTaskCategory] = useState(linkedContext?.module || 'Personal');
  const [taskDate, setTaskDate] = useState(toISODate());
  const [taskTimeOfDay, setTaskTimeOfDay] = useState<TimeOfDay>('morning');
  const [taskMinutes, setTaskMinutes] = useState('15');
  const [taskEssential, setTaskEssential] = useState(false);

  // Note state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteModule, setNoteModule] = useState(linkedContext?.module || 'General');
  const [noteTags, setNoteTags] = useState('');

  // Sleep state
  const [sleepSubject, setSleepSubject] = useState('self');
  const [sleepDate, setSleepDate] = useState(toISODate());
  const [sleepStart, setSleepStart] = useState(profile?.currentSleepBedtime || '23:30');
  const [sleepWake, setSleepWake] = useState('07:00');
  const [sleepQuality, setSleepQuality] = useState(3);
  const [sleepAwakenings, setSleepAwakenings] = useState('0');

  // Caffeine state
  const [cafType, setCafType] = useState<BeverageType>('tea');
  const [cafTime, setCafTime] = useState(toHHMM());
  const [cafServings, setCafServings] = useState('1');
  const [cafUnknown, setCafUnknown] = useState(true);
  const [cafMg, setCafMg] = useState('');
  const [cafReason, setCafReason] = useState('');

  // Meal state
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [mealTitle, setMealTitle] = useState('');
  const [mealIngredients, setMealIngredients] = useState('');

  // Period state
  const [periodStart, setPeriodStart] = useState(toISODate());
  const [periodFlow, setPeriodFlow] = useState<FlowIntensity>('medium');
  const [periodSymptoms, setPeriodSymptoms] = useState<string[]>([]);

  // Mood state
  const [moodEnergy, setMoodEnergy] = useState<EnergyMode>(profile?.currentEnergyMode || 'normal');
  const [moodVal, setMoodVal] = useState(3);
  const [stressVal, setStressVal] = useState(3);
  const [clarityVal, setClarityVal] = useState(3);
  const [personalMins, setPersonalMins] = useState('15');

  // Reminder state
  const [remTitle, setRemTitle] = useState(linkedContext?.linkedEntityTitle ? `Reminder: ${linkedContext.linkedEntityTitle}` : '');
  const [remDate, setRemDate] = useState(toISODate());
  const [remTime, setRemTime] = useState('09:00');
  const [remRecurrence, setRemRecurrence] = useState<ReminderRecurrence>('once');
  const [remNeutral, setRemNeutral] = useState(profile?.neutralLockScreenNotifications ?? true);

  useEffect(() => {
    if (open) {
      setAction(initialAction);
      setTaskDate(toISODate());
      setSleepDate(toISODate());
      setCafTime(toHHMM());
      setPeriodStart(toISODate());
      setRemDate(toISODate());
      if (linkedContext?.module) {
        setNoteModule(linkedContext.module);
        setTaskCategory(linkedContext.module);
      }
      if (linkedContext?.linkedEntityTitle) {
        setRemTitle(`Reminder: ${linkedContext.linkedEntityTitle}`);
      } else {
        setRemTitle('');
      }
    }
  }, [open, initialAction, linkedContext]);

  const sleepPreviewMins = calculateSleepDurationMinutes(sleepStart, sleepWake);

  const handleQuickWater = async (delta: number) => {
    setSaving(true);
    try {
      const today = toISODate();
      const existing = wellnessCheckIns.find((w) => w.date === today);
      const next = Math.min(40, Math.max(0, (existing?.waterGlasses || 0) + delta));
      await upsertTodayWellness({ waterGlasses: next }, today);
      showToast({ text: `Water intake updated to ${next} glasses today.`, tone: 'success' });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (action === 'task') {
        if (!taskTitle.trim()) return;
        await addTask({
          title: taskTitle.trim().slice(0, 200),
          category: taskCategory,
          checklistType: 'daily',
          priority: taskEssential ? 'high' : 'medium',
          estimatedMinutes: Number(taskMinutes) || 15,
          dueDate: taskDate,
          timeOfDay: taskTimeOfDay,
          assignedTo: 'self',
          status: 'pending',
          recurrence: 'none',
          energyLevel: taskEssential ? 'low' : 'normal',
          isEssential: taskEssential,
        });
        setTaskTitle('');
      } else if (action === 'note') {
        if (!noteContent.trim()) return;
        await addNote({
          title: noteTitle.trim().slice(0, 160) || undefined,
          content: noteContent.trim().slice(0, 5000),
          module: noteModule,
          linkedEntityType: linkedContext?.linkedEntityType,
          linkedEntityId: linkedContext?.linkedEntityId,
          linkedEntityTitle: linkedContext?.linkedEntityTitle,
          date: toISODate(),
          tags: noteTags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
            .slice(0, 10),
          pinned: false,
          important: false,
          includeInExport: true,
          privateOnly: true,
        });
        setNoteTitle('');
        setNoteContent('');
        setNoteTags('');
      } else if (action === 'sleep') {
        const subjectName =
          sleepSubject === 'self'
            ? profile?.preferredName || 'Me'
            : childProfiles.find((c) => c.id === sleepSubject)?.name || 'Child';
        await addSleepLog({
          subjectId: sleepSubject,
          subjectName,
          date: sleepDate,
          sleepStart,
          wakeUp: sleepWake,
          durationMinutes: sleepPreviewMins,
          nightAwakenings: Number(sleepAwakenings) || 0,
          sleepQuality,
        });
      } else if (action === 'caffeine') {
        await addCaffeineLog({
          date: toISODate(),
          time: cafTime,
          beverageType: cafType,
          servings: Math.max(0.5, Number(cafServings) || 1),
          caffeineUnknown: cafUnknown,
          estimatedMg: !cafUnknown && cafMg ? Number(cafMg) : undefined,
          reason: cafReason.trim().slice(0, 160) || undefined,
        });
        setCafReason('');
      } else if (action === 'meal') {
        if (!mealTitle.trim()) return;
        const today = toISODate();
        const monday = getWeekStartMonday(today);
        const dayIdx = (new Date().getDay() + 6) % 7;
        await addMealPlanItem({
          weekStartDate: monday,
          dayOfWeek: dayIdx,
          date: today,
          mealType,
          title: mealTitle.trim().slice(0, 200),
          isFamilyMeal: true,
          ingredients: mealIngredients
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean)
            .slice(0, 30),
          completed: true,
        });
        setMealTitle('');
        setMealIngredients('');
      } else if (action === 'period') {
        await addMenstrualCycle({
          startDate: periodStart,
          flowIntensity: periodFlow,
          symptoms: periodSymptoms.slice(0, 20),
          privateOnly: true,
        });
        setPeriodSymptoms([]);
      } else if (action === 'mood') {
        await upsertTodayWellness({
          energyMode: moodEnergy,
          mood: moodVal,
          stress: stressVal,
          mentalClarity: clarityVal,
          personalWellbeingMinutes: Number(personalMins) || 0,
        });
        showToast({ text: 'Daily check-in saved.', tone: 'success' });
      } else if (action === 'reminder') {
        if (!remTitle.trim()) return;
        await addReminder({
          title: remTitle.trim().slice(0, 180),
          module: linkedContext?.module || 'General',
          linkedEntityType: linkedContext?.linkedEntityType,
          linkedEntityId: linkedContext?.linkedEntityId,
          date: remDate,
          time: remTime,
          timezone: profile?.timezone || 'Asia/Kolkata',
          recurrence: remRecurrence,
          neutralLockScreen: remNeutral,
          status: 'active',
          deliveryChannel: 'in_app',
        });
        setRemTitle('');
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const shortcuts: { id: QuickAddActionType; label: string; icon: React.ReactNode }[] = [
    { id: 'task', label: 'Add task', icon: <CheckSquare className="w-5 h-5 text-[#0D9488]" /> },
    { id: 'note', label: 'Add note', icon: <FileText className="w-5 h-5 text-[#8B5CF6]" /> },
    { id: 'sleep', label: 'Log sleep', icon: <Moon className="w-5 h-5 text-[#6366F1]" /> },
    { id: 'caffeine', label: 'Log caffeine', icon: <Coffee className="w-5 h-5 text-[#D97706]" /> },
    { id: 'water', label: 'Log water', icon: <Droplets className="w-5 h-5 text-sky-600" /> },
    { id: 'meal', label: 'Log meal', icon: <Utensils className="w-5 h-5 text-[#16A34A]" /> },
    { id: 'period', label: 'Log period', icon: <Flower2 className="w-5 h-5 text-[#DB2777]" /> },
    { id: 'mood', label: 'Log mood', icon: <Smile className="w-5 h-5 text-[#0D9488]" /> },
    { id: 'reminder', label: 'Add reminder', icon: <Bell className="w-5 h-5 text-[#D97706]" /> },
  ];

  const titleMap: Record<QuickAddActionType, string> = {
    menu: 'Quick Add',
    task: 'Add task',
    note: 'Add private note',
    sleep: 'Log sleep',
    caffeine: 'Log caffeine',
    water: 'Log water intake',
    meal: 'Log meal',
    period: 'Log period & symptoms',
    mood: 'Quick wellness check-in',
    child_routine: 'Child routine',
    reminder: 'Set reminder',
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={titleMap[action]}
      subtitle={
        action === 'menu'
          ? 'Pre-populated with today’s date & time for 10–15 second logging'
          : linkedContext?.linkedEntityTitle
            ? `Linked to ${linkedContext.linkedEntityTitle}`
            : undefined
      }
    >
      {action === 'menu' && (
        <div className="grid grid-cols-3 gap-2.5">
          {shortcuts.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setAction(s.id)}
              className="min-h-[84px] p-3 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 hover:bg-[#EAF5F2] dark:hover:bg-teal-950/30 flex flex-col items-center justify-center gap-2 text-center transition-colors"
            >
              {s.icon}
              <span className="text-xs font-medium text-[#334155] dark:text-slate-200 leading-tight">
                {s.label}
              </span>
            </button>
          ))}
        </div>
      )}

      {action === 'water' && (
        <div className="space-y-4">
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Tap once to update today’s hydration count.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleQuickWater(1)}
              className="min-h-[52px] rounded-2xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold"
            >
              + 1 Glass
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleQuickWater(2)}
              className="min-h-[52px] rounded-2xl bg-[#EAF5F2] dark:bg-teal-950/60 text-[#0D766E] dark:text-teal-300 text-sm font-semibold"
            >
              + 2 Glasses
            </button>
          </div>
        </div>
      )}

      {action !== 'menu' && action !== 'water' && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {action === 'task' && (
            <>
              <div>
                <label className="block text-sm font-medium mb-1">Task title *</label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g., Book routine blood test or prep dal"
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">Category</label>
                  <select
                    value={taskCategory}
                    onChange={(e) => setTaskCategory(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  >
                    {['Health', 'Sleep', 'Caffeine', 'Nutrition', 'Children', 'Household', 'Relationship', 'Wellness', 'Career', 'Personal'].map(
                      (cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">Due date</label>
                  <input
                    type="date"
                    value={taskDate}
                    onChange={(e) => setTaskDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">Time block</label>
                  <select
                    value={taskTimeOfDay}
                    onChange={(e) => setTaskTimeOfDay(e.target.value as TimeOfDay)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  >
                    <option value="morning">Morning</option>
                    <option value="afternoon">Afternoon</option>
                    <option value="evening">Evening</option>
                    <option value="unscheduled">Unscheduled</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">Est. minutes</label>
                  <input
                    type="number"
                    min={1}
                    max={480}
                    value={taskMinutes}
                    onChange={(e) => setTaskMinutes(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={taskEssential}
                  onChange={(e) => setTaskEssential(e.target.checked)}
                  className="h-4 w-4 accent-[#0D9488]"
                />
                <span>Essential task (keep even on Low Energy days)</span>
              </label>
            </>
          )}

          {action === 'note' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Title (optional)</label>
                <input
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Short note title"
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Private note *</label>
                <textarea
                  required
                  rows={4}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Write freely—private to your account by default."
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">Module</label>
                  <select
                    value={noteModule}
                    onChange={(e) => setNoteModule(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  >
                    {['General', 'Today', 'Roadmap', 'Sleep', 'Caffeine', 'Nutrition', 'Menstrual', 'Children', 'Wellness', 'Planner'].map(
                      (m) => <option key={m} value={m}>{m}</option>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">Tags (comma separated)</label>
                  <input
                    type="text"
                    value={noteTags}
                    onChange={(e) => setNoteTags(e.target.value)}
                    placeholder="reflection, doctor"
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  />
                </div>
              </div>
            </>
          )}

          {action === 'sleep' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">Profile</label>
                  <select
                    value={sleepSubject}
                    onChange={(e) => setSleepSubject(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  >
                    <option value="self">{profile?.preferredName || 'Me'}</option>
                    {childProfiles.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">Wake-up date</label>
                  <input
                    type="date"
                    value={sleepDate}
                    onChange={(e) => setSleepDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">Sleep start</label>
                  <input
                    type="time"
                    value={sleepStart}
                    onChange={(e) => setSleepStart(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">Wake-up time</label>
                  <input
                    type="time"
                    value={sleepWake}
                    onChange={(e) => setSleepWake(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  />
                </div>
              </div>
              <div className="rounded-xl bg-[#EAF5F2] dark:bg-teal-950/50 px-4 py-3 flex items-center justify-between">
                <span className="text-xs font-medium text-[#0D766E] dark:text-teal-300">
                  Calculated duration (across midnight aware)
                </span>
                <span className="text-base font-bold tabular-nums text-[#0D766E] dark:text-teal-200">
                  {formatDurationMinutes(sleepPreviewMins)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">
                    Sleep quality ({sleepQuality}/5)
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={sleepQuality}
                    onChange={(e) => setSleepQuality(Number(e.target.value))}
                    className="w-full accent-[#6366F1]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">Night awakenings</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={sleepAwakenings}
                    onChange={(e) => setSleepAwakenings(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  />
                </div>
              </div>
            </>
          )}

          {action === 'caffeine' && (
            <>
              <div className="grid grid-cols-3 gap-2">
                {([
                  ['tea', 'Tea / Chai'],
                  ['coffee', 'Coffee'],
                  ['green_tea', 'Green tea'],
                  ['energy_drink', 'Energy drink'],
                  ['other', 'Other'],
                ] as [BeverageType, string][]).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setCafType(val)}
                    className={`min-h-[44px] px-2.5 rounded-xl text-xs font-medium border ${
                      cafType === val
                        ? 'bg-[#EAF5F2] dark:bg-teal-950/60 border-[#0D9488] text-[#0D766E] dark:text-teal-300'
                        : 'border-[#E2E8F0] dark:border-slate-700 text-[#334155] dark:text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">Time consumed</label>
                  <input
                    type="time"
                    value={cafTime}
                    onChange={(e) => setCafTime(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">Servings</label>
                  <input
                    type="number"
                    step="0.5"
                    min={0.5}
                    max={10}
                    value={cafServings}
                    onChange={(e) => setCafServings(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={cafUnknown}
                  onChange={(e) => setCafUnknown(e.target.checked)}
                  className="h-4 w-4 accent-[#0D9488]"
                />
                <span>Caffeine mg unknown (don’t guess an amount)</span>
              </label>
              {!cafUnknown && (
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">Estimated caffeine (mg)</label>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    value={cafMg}
                    onChange={(e) => setCafMg(e.target.value)}
                    placeholder="e.g., 45"
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Reason (optional)</label>
                <input
                  type="text"
                  value={cafReason}
                  onChange={(e) => setCafReason(e.target.value)}
                  placeholder="e.g., afternoon fatigue, habit, headache"
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                />
              </div>
            </>
          )}

          {action === 'meal' && (
            <>
              <div className="grid grid-cols-4 gap-2">
                {(['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMealType(m)}
                    className={`min-h-[44px] rounded-xl text-xs font-medium capitalize border ${
                      mealType === m
                        ? 'bg-[#EAF5F2] dark:bg-teal-950/60 border-[#0D9488] text-[#0D766E] dark:text-teal-300'
                        : 'border-[#E2E8F0] dark:border-slate-700 text-[#334155] dark:text-slate-300'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Meal description *</label>
                <input
                  type="text"
                  required
                  value={mealTitle}
                  onChange={(e) => setMealTitle(e.target.value)}
                  placeholder="e.g., Moong dal chilla with curd"
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">
                  Key ingredients (comma separated, optional)
                </label>
                <input
                  type="text"
                  value={mealIngredients}
                  onChange={(e) => setMealIngredients(e.target.value)}
                  placeholder="Moong dal, curd, coriander"
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm"
                />
              </div>
            </>
          )}

          {action === 'period' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">Start date</label>
                  <input
                    type="date"
                    value={periodStart}
                    onChange={(e) => setPeriodStart(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">Flow intensity</label>
                  <select
                    value={periodFlow}
                    onChange={(e) => setPeriodFlow(e.target.value as FlowIntensity)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  >
                    <option value="light">Light</option>
                    <option value="medium">Medium</option>
                    <option value="heavy">Heavy</option>
                    <option value="spotting">Spotting</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">Symptoms (optional)</label>
                <div className="flex flex-wrap gap-1.5">
                  {MENSTRUAL_SYMPTOM_OPTIONS.map((sym) => {
                    const active = periodSymptoms.includes(sym);
                    return (
                      <button
                        key={sym}
                        type="button"
                        onClick={() =>
                          setPeriodSymptoms((prev) =>
                            prev.includes(sym) ? prev.filter((x) => x !== sym) : [...prev, sym]
                          )
                        }
                        className={`min-h-[36px] px-3 rounded-xl text-xs font-medium border ${
                          active
                            ? 'bg-pink-50 dark:bg-pink-950/40 border-[#DB2777] text-[#DB2777] dark:text-pink-300'
                            : 'border-[#E2E8F0] dark:border-slate-700 text-[#334155] dark:text-slate-300'
                        }`}
                      >
                        {sym}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {action === 'mood' && (
            <>
              <div className="grid grid-cols-3 gap-2">
                {(['low', 'normal', 'high'] as EnergyMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMoodEnergy(m)}
                    className={`min-h-[44px] rounded-xl text-xs font-semibold capitalize border ${
                      moodEnergy === m
                        ? 'bg-[#EAF5F2] dark:bg-teal-950/60 border-[#0D9488] text-[#0D766E] dark:text-teal-300'
                        : 'border-[#E2E8F0] dark:border-slate-700 text-[#334155] dark:text-slate-300'
                    }`}
                  >
                    {m} energy
                  </button>
                ))}
              </div>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>Mood</span>
                    <span className="font-semibold tabular-nums">{moodVal} / 5</span>
                  </div>
                  <input type="range" min={1} max={5} value={moodVal} onChange={(e) => setMoodVal(Number(e.target.value))} className="w-full accent-[#0D9488]" />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>Stress level</span>
                    <span className="font-semibold tabular-nums">{stressVal} / 5</span>
                  </div>
                  <input type="range" min={1} max={5} value={stressVal} onChange={(e) => setStressVal(Number(e.target.value))} className="w-full accent-[#D97706]" />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>Mental clarity</span>
                    <span className="font-semibold tabular-nums">{clarityVal} / 5</span>
                  </div>
                  <input type="range" min={1} max={5} value={clarityVal} onChange={(e) => setClarityVal(Number(e.target.value))} className="w-full accent-[#8B5CF6]" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">Personal well-being time today (minutes)</label>
                  <input
                    type="number"
                    min={0}
                    max={480}
                    value={personalMins}
                    onChange={(e) => setPersonalMins(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  />
                </div>
              </div>
            </>
          )}

          {action === 'reminder' && (
            <>
              <div>
                <label className="block text-sm font-medium mb-1">Reminder title *</label>
                <input
                  type="text"
                  required
                  value={remTitle}
                  onChange={(e) => setRemTitle(e.target.value)}
                  placeholder="e.g., Evening wind-down or caffeine cutoff"
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">Date</label>
                  <input
                    type="date"
                    value={remDate}
                    onChange={(e) => setRemDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">Time</label>
                  <input
                    type="time"
                    value={remTime}
                    onChange={(e) => setRemTime(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Recurrence</label>
                <select
                  value={remRecurrence}
                  onChange={(e) => setRemRecurrence(e.target.value as ReminderRecurrence)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                >
                  <option value="once">One-time</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="annual">Annual</option>
                </select>
              </div>
              <label className="flex items-center gap-2.5 text-xs text-[#64748B] dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={remNeutral}
                  onChange={(e) => setRemNeutral(e.target.checked)}
                  className="h-4 w-4 accent-[#0D9488]"
                />
                <span>Use neutral lock-screen text ("You have a personal reminder")</span>
              </label>
            </>
          )}

          <div className="flex items-center gap-2 pt-2">
            {initialAction === 'menu' && (
              <button
                type="button"
                onClick={() => setAction('menu')}
                className="min-h-[44px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-sm font-medium"
              >
                Back
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="flex-1 min-h-[44px] rounded-xl bg-[#0D9488] hover:bg-[#0D766E] disabled:opacity-60 text-white text-sm font-semibold"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      )}
    </BottomSheet>
  );
};
