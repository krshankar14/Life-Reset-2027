import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Bell,
  Check,
  ChevronDown,
  ChevronUp,
  Coffee,
  Droplets,
  Eye,
  EyeOff,
  FileText,
  Flower2,
  Footprints,
  Heart,
  Moon,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Users,
  Utensils,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { getTranslations } from '../../lib/i18n';
import { DEFAULT_DASHBOARD_CARDS } from '../../lib/templates';
import {
  addDays,
  analyzeMenstrualCycles,
  buildRuleBasedCoachSuggestion,
  calculateTaskCompletion,
  formatDateIN,
  formatDurationMinutes,
  formatTime12h,
  getGreetingKey,
  getSupportiveDailyMessage,
  toISODate,
} from '../../lib/utils';
import type {
  EnergyMode,
  LifeAreaModuleId,
  PrimaryTab,
  QuickAddActionType,
  TaskRecord,
} from '../../types/models';
import { BottomSheet } from '../common/BottomSheet';

interface TodayDashboardProps {
  onNavigateTab: (tab: PrimaryTab) => void;
  onOpenModule: (mod: LifeAreaModuleId) => void;
  onOpenQuickAdd: (
    action: QuickAddActionType,
    linkedContext?: {
      module?: string;
      linkedEntityType?: string;
      linkedEntityId?: string;
      linkedEntityTitle?: string;
    }
  ) => void;
}

export const TodayDashboard: React.FC<TodayDashboardProps> = ({
  onNavigateTab,
  onOpenModule,
  onOpenQuickAdd,
}) => {
  const {
    profile,
    phases,
    tasks,
    wellnessCheckIns,
    sleepLogs,
    caffeineLogs,
    mealPlans,
    menstrualCycles,
    childProfiles,
    childRoutines,
    setEnergyMode,
    toggleTaskComplete,
    upsertTodayWellness,
    saveProfilePatch,
    showToast,
  } = useAppData();

  const today = toISODate();
  const t = getTranslations(profile?.language || 'en');
  const greetingKey = getGreetingKey();
  const energyMode: EnergyMode = profile?.currentEnergyMode || 'normal';

  const [showExtendedCheckIn, setShowExtendedCheckIn] = useState(false);
  const [showAllTodayTasks, setShowAllTodayTasks] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const todayCheckIn = useMemo(
    () => wellnessCheckIns.find((w) => w.date === today),
    [wellnessCheckIns, today]
  );

  // Extended check-in state initialized from today's record
  const [mood, setMood] = useState(todayCheckIn?.mood ?? 3);
  const [stress, setStress] = useState(todayCheckIn?.stress ?? 3);
  const [physicalEnergy, setPhysicalEnergy] = useState(todayCheckIn?.physicalEnergy ?? 3);
  const [brainFog, setBrainFog] = useState(todayCheckIn?.brainFog ?? 2);
  const [mentalClarity, setMentalClarity] = useState(todayCheckIn?.mentalClarity ?? 3);
  const [sleepQuality, setSleepQuality] = useState(todayCheckIn?.sleepQuality ?? 3);
  const [savingCheckIn, setSavingCheckIn] = useState(false);

  // Section B: Current active phase
  const activePhase = useMemo(
    () => phases.find((p) => p.status === 'active') || phases[0] || null,
    [phases]
  );

  const phaseTasks = useMemo(
    () => (activePhase ? tasks.filter((tk) => tk.linkedPhaseId === activePhase.id) : []),
    [tasks, activePhase]
  );
  const phaseProgress = useMemo(() => calculateTaskCompletion(phaseTasks), [phaseTasks]);
  const nextMilestone = useMemo(
    () => activePhase?.milestones?.find((m) => !m.completed) || null,
    [activePhase]
  );

  // Section D: Today's priorities (max 3 by default, energy-aware ordering without deleting tasks)
  const todayRelevantTasks = useMemo(() => {
    const dueTodayOrOverdue = tasks.filter(
      (tk) =>
        tk.status !== 'cancelled' &&
        tk.status !== 'skipped' &&
        (!tk.dueDate || tk.dueDate <= today)
    );
    return dueTodayOrOverdue.sort((a, b) => {
      // Completed items drift below pending items
      if (a.status === 'completed' && b.status !== 'completed') return 1;
      if (a.status !== 'completed' && b.status === 'completed') return -1;
      // On low-energy days, surface essential tasks first
      if (energyMode === 'low') {
        if (a.isEssential && !b.isEssential) return -1;
        if (!a.isEssential && b.isEssential) return 1;
      }
      const pWeight = { high: 0, medium: 1, low: 2 };
      return pWeight[a.priority] - pWeight[b.priority];
    });
  }, [tasks, today, energyMode]);

  const displayedTasks = showAllTodayTasks
    ? todayRelevantTasks
    : todayRelevantTasks.slice(0, 3);

  // Section E: Wellness metrics (strictly real data—never inventing values!)
  const latestSelfSleep = useMemo(
    () => sleepLogs.find((s) => s.subjectId === 'self' && (s.date === today || s.date === addDays(today, -1))),
    [sleepLogs, today]
  );
  const todayCaffeineLogs = useMemo(
    () => caffeineLogs.filter((c) => c.date === today),
    [caffeineLogs, today]
  );
  const todayCaffeineServings = useMemo(
    () => todayCaffeineLogs.reduce((sum, c) => sum + c.servings, 0),
    [todayCaffeineLogs]
  );
  const todayMeals = useMemo(() => {
    const dayIdx = (new Date().getDay() + 6) % 7;
    return mealPlans.filter((m) => m.date === today || (!m.date && m.dayOfWeek === dayIdx));
  }, [mealPlans, today]);

  const cycleSummary = useMemo(
    () => analyzeMenstrualCycles(menstrualCycles, today),
    [menstrualCycles, today]
  );

  // Section G: Weekly Progress (real 7-day vs prior 7-day)
  const weekStats = useMemo(() => {
    const weekStart = addDays(today, -6);
    const prevStart = addDays(today, -13);
    const prevEnd = addDays(today, -7);

    const thisWeekTasks = tasks.filter(
      (tk) => tk.dueDate && tk.dueDate >= weekStart && tk.dueDate <= today
    );
    const prevWeekTasks = tasks.filter(
      (tk) => tk.dueDate && tk.dueDate >= prevStart && tk.dueDate <= prevEnd
    );
    const thisComp = calculateTaskCompletion(thisWeekTasks);
    const prevComp = calculateTaskCompletion(prevWeekTasks);

    const personalMinutes = wellnessCheckIns
      .filter((w) => w.date >= weekStart && w.date <= today)
      .reduce((sum, w) => sum + (w.personalWellbeingMinutes || 0), 0);

    const checkInDays = wellnessCheckIns.filter(
      (w) => w.date >= weekStart && w.date <= today
    ).length;

    return { thisComp, prevComp, personalMinutes, checkInDays };
  }, [tasks, wellnessCheckIns, today]);

  // Section H: Rule-based My Life Coach
  const coachAdvice = useMemo(
    () =>
      buildRuleBasedCoachSuggestion({
        profile,
        energyMode,
        todaySleep: latestSelfSleep,
        todayCaffeineCount: todayCaffeineServings,
        todayCheckIn,
        cycleSummary,
        pendingTodayCount: todayRelevantTasks.filter((tk) => tk.status !== 'completed').length,
      }),
    [
      profile,
      energyMode,
      latestSelfSleep,
      todayCaffeineServings,
      todayCheckIn,
      cycleSummary,
      todayRelevantTasks,
    ]
  );

  const cardOrder = profile?.dashboardCardOrder?.length
    ? profile.dashboardCardOrder
    : DEFAULT_DASHBOARD_CARDS;
  const hiddenCards = new Set(profile?.hiddenDashboardCards || []);

  const handleSaveExtendedCheckIn = async () => {
    setSavingCheckIn(true);
    try {
      await upsertTodayWellness({
        energyMode,
        mood,
        stress,
        physicalEnergy,
        brainFog,
        mentalClarity,
        sleepQuality,
      });
      setShowExtendedCheckIn(false);
      showToast({ text: 'Wellness check-in saved.', tone: 'success' });
    } finally {
      setSavingCheckIn(false);
    }
  };

  const handleQuickAddWater = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = Math.min(40, (todayCheckIn?.waterGlasses || 0) + 1);
    await upsertTodayWellness({ waterGlasses: next });
  };

  const moveCard = async (id: string, dir: -1 | 1) => {
    const idx = cardOrder.indexOf(id);
    const swapIdx = idx + dir;
    if (idx < 0 || swapIdx < 0 || swapIdx >= cardOrder.length) return;
    const next = [...cardOrder];
    [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
    await saveProfilePatch({ dashboardCardOrder: next });
  };

  const toggleHideCard = async (id: string) => {
    const nextHidden = new Set(hiddenCards);
    if (nextHidden.has(id)) nextHidden.delete(id);
    else nextHidden.add(id);
    await saveProfilePatch({ hiddenDashboardCards: Array.from(nextHidden) });
  };

  const wellnessCardDefs: Record<
    string,
    {
      label: string;
      value: string;
      sub: string;
      icon: React.ReactNode;
      onClick: () => void;
      quickBtn?: React.ReactNode;
    }
  > = {
    sleep: {
      label: 'Previous sleep',
      value: latestSelfSleep ? formatDurationMinutes(latestSelfSleep.durationMinutes) : 'Not logged',
      sub: latestSelfSleep
        ? `${formatTime12h(latestSelfSleep.sleepStart)} – ${formatTime12h(latestSelfSleep.wakeUp)}`
        : 'Tap to log sleep',
      icon: <Moon className="w-4 h-4 text-[#6366F1]" />,
      onClick: () => onOpenModule('sleep'),
    },
    caffeine: {
      label: "Today's caffeine",
      value:
        todayCaffeineLogs.length > 0
          ? `${todayCaffeineServings} ${todayCaffeineServings === 1 ? 'cup' : 'cups'}`
          : 'None logged',
      sub: `Cutoff ${formatTime12h(profile?.caffeineCutoffTime || '15:00')}`,
      icon: <Coffee className="w-4 h-4 text-[#D97706]" />,
      onClick: () => onOpenModule('caffeine'),
    },
    water: {
      label: 'Water intake',
      value:
        todayCheckIn?.waterGlasses !== undefined
          ? `${todayCheckIn.waterGlasses} glasses`
          : 'Not logged',
      sub: 'Tap +1 to log',
      icon: <Droplets className="w-4 h-4 text-sky-600" />,
      onClick: () => onOpenQuickAdd('water'),
      quickBtn: (
        <button
          type="button"
          onClick={handleQuickAddWater}
          className="min-h-[32px] px-2.5 rounded-lg bg-[#EAF5F2] dark:bg-teal-950/60 text-[#0D766E] dark:text-teal-300 text-xs font-semibold"
        >
          +1
        </button>
      ),
    },
    movement: {
      label: 'Movement',
      value:
        todayCheckIn?.movementMinutes !== undefined
          ? `${todayCheckIn.movementMinutes} min`
          : todayCheckIn?.movementSteps !== undefined
            ? `${todayCheckIn.movementSteps.toLocaleString('en-IN')} steps`
            : 'Not logged',
      sub: 'Gentle activity counts',
      icon: <Footprints className="w-4 h-4 text-[#16A34A]" />,
      onClick: () => onOpenModule('wellness'),
    },
    personal_time: {
      label: 'Personal time',
      value:
        todayCheckIn?.personalWellbeingMinutes !== undefined
          ? `${todayCheckIn.personalWellbeingMinutes} min`
          : 'Not logged',
      sub: '5–20 min reset templates',
      icon: <Heart className="w-4 h-4 text-[#8B5CF6]" />,
      onClick: () => onOpenModule('wellness'),
    },
    menstrual: {
      label: 'Cycle status',
      value: cycleSummary.hasData
        ? cycleSummary.isCurrentlyOnPeriod
          ? `Day ${cycleSummary.currentCycleDay} · Active`
          : cycleSummary.currentCycleDay
            ? `Cycle day ${cycleSummary.currentCycleDay}`
            : 'Logged'
        : 'Not logged',
      sub: 'Private · owner only',
      icon: <Flower2 className="w-4 h-4 text-[#DB2777]" />,
      onClick: () => onOpenModule('menstrual'),
    },
    mood: {
      label: 'Mood & energy',
      value:
        todayCheckIn?.mood !== undefined
          ? `Mood ${todayCheckIn.mood}/5`
          : energyMode === 'low'
            ? 'Low energy'
            : energyMode === 'high'
              ? 'High energy'
              : 'Normal',
      sub:
        todayCheckIn?.stress !== undefined
          ? `Stress ${todayCheckIn.stress}/5`
          : 'Tap for 60s check-in',
      icon: <Smile className="w-4 h-4 text-[#0D9488]" />,
      onClick: () => setShowExtendedCheckIn(true),
    },
    meals: {
      label: 'Planned meals',
      value: todayMeals.length > 0 ? `${todayMeals.length} planned` : 'Not planned',
      sub: todayMeals[0]?.title || 'Open Indian meal planner',
      icon: <Utensils className="w-4 h-4 text-[#16A34A]" />,
      onClick: () => onOpenModule('nutrition'),
    },
  };

  const renderTaskRow = (task: TaskRecord) => {
    const done = task.status === 'completed';
    return (
      <div
        key={task.id}
        className="flex items-start gap-3 py-3 border-b last:border-b-0 border-[#E2E8F0] dark:border-slate-800"
      >
        <button
          type="button"
          onClick={() => toggleTaskComplete(task)}
          aria-label={done ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}
          className="min-h-[44px] min-w-[44px] -ml-2 -my-1 flex items-center justify-center shrink-0"
        >
          <span
            className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-colors ${
              done
                ? 'bg-[#16A34A] border-[#16A34A] text-white'
                : 'border-slate-300 dark:border-slate-600 hover:border-[#0D9488]'
            }`}
          >
            {done && <Check className="w-4 h-4" />}
          </span>
        </button>

        <div className="flex-1 min-w-0 pt-0.5">
          <p
            className={`text-sm font-medium leading-snug ${
              done
                ? 'line-through text-[#64748B] dark:text-slate-500'
                : 'text-[#334155] dark:text-slate-100'
            }`}
          >
            {task.title}
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
            <span>{task.category}</span>
            {task.estimatedMinutes ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{task.estimatedMinutes} min</span>
              </>
            ) : null}
            {task.isEssential && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#0D766E] dark:text-teal-400 font-medium">Essential</span>
              </>
            )}
          </p>
        </div>

        <div className="flex items-center shrink-0 -mr-1">
          <button
            type="button"
            onClick={() =>
              onOpenQuickAdd('note', {
                module: task.category,
                linkedEntityType: 'task',
                linkedEntityId: task.id,
                linkedEntityTitle: task.title,
              })
            }
            aria-label={`Add note to ${task.title}`}
            className="min-h-[44px] min-w-[40px] flex items-center justify-center text-[#64748B] hover:text-[#0D9488] rounded-xl"
          >
            <FileText className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              onOpenQuickAdd('reminder', {
                module: task.category,
                linkedEntityType: 'task',
                linkedEntityId: task.id,
                linkedEntityTitle: task.title,
              })
            }
            aria-label={`Set reminder for ${task.title}`}
            className="min-h-[44px] min-w-[40px] flex items-center justify-center text-[#64748B] hover:text-[#D97706] rounded-xl"
          >
            <Bell className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Section A: Personal Greeting */}
      <section className="space-y-1">
        <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
          {formatDateIN(today)} · {profile?.timezone || 'Asia/Kolkata'}
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#334155] dark:text-slate-100">
          {t.greetings[greetingKey]}, {profile?.preferredName || 'Friend'}
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
          {getSupportiveDailyMessage(energyMode)}
        </p>
      </section>

      {/* Desktop 2-column grid for primary daily focus */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left/Main Column */}
        <div className="lg:col-span-7 space-y-5">
          {/* Section B: Current Transformation Phase */}
          {activePhase && (
            <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#0D766E] dark:text-teal-400">
                    Phase {activePhase.phaseNumber} of 7 · {activePhase.timeline}
                  </p>
                  <h2 className="text-lg font-semibold text-[#334155] dark:text-slate-100 mt-0.5">
                    {activePhase.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('roadmap')}
                  className="min-h-[44px] px-3 rounded-xl text-xs font-semibold text-[#0D766E] dark:text-teal-300 bg-[#EAF5F2] dark:bg-teal-950/60 hover:bg-[#d6ede7] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  {t.actions.viewRoadmap} <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-slate-400">
                  <span>
                    {phaseProgress.completed} of {phaseProgress.applicable} actions completed
                    {phaseProgress.skipped > 0 ? ` · ${phaseProgress.skipped} skipped` : ''}
                  </span>
                  <span className="font-semibold tabular-nums text-[#334155] dark:text-slate-200">
                    {phaseProgress.percentage !== null ? `${phaseProgress.percentage}%` : '—'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0D9488] transition-all"
                    style={{ width: `${phaseProgress.percentage ?? 0}%` }}
                  />
                </div>
              </div>

              {nextMilestone && (
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Next milestone:{' '}
                  <span className="font-medium text-[#334155] dark:text-slate-200">
                    {nextMilestone.title}
                  </span>
                </p>
              )}
            </section>
          )}

          {/* Section C: Daily Energy Check-in */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
                {t.energy.title}
              </h2>
              <button
                type="button"
                onClick={() => setShowExtendedCheckIn((v) => !v)}
                className="min-h-[40px] px-2.5 text-xs font-medium text-[#0D766E] dark:text-teal-400 inline-flex items-center gap-1"
              >
                {t.energy.extendedCheckIn}
                {showExtendedCheckIn ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {([
                { id: 'low', label: t.energy.low, hint: 'Essentials only' },
                { id: 'normal', label: t.energy.normal, hint: 'Steady pace' },
                { id: 'high', label: t.energy.high, hint: 'Extra capacity' },
              ] as { id: EnergyMode; label: string; hint: string }[]).map((opt) => {
                const active = energyMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setEnergyMode(opt.id)}
                    className={`min-h-[56px] px-2 py-2.5 rounded-xl border text-center transition-colors ${
                      active
                        ? 'bg-[#EAF5F2] dark:bg-teal-950/60 border-[#0D9488] text-[#0D766E] dark:text-teal-200'
                        : 'bg-[#F8FAFC] dark:bg-slate-950 border-[#E2E8F0] dark:border-slate-800 text-[#334155] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="text-xs sm:text-sm font-semibold leading-tight">{opt.label}</div>
                    <div className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5">
                      {opt.hint}
                    </div>
                  </button>
                );
              })}
            </div>

            {showExtendedCheckIn && (
              <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {[
                    { label: 'Mood', val: mood, set: setMood },
                    { label: 'Stress level', val: stress, set: setStress },
                    { label: 'Physical energy', val: physicalEnergy, set: setPhysicalEnergy },
                    { label: 'Brain fog (1=low, 5=heavy)', val: brainFog, set: setBrainFog },
                    { label: 'Mental clarity', val: mentalClarity, set: setMentalClarity },
                    { label: 'Sleep quality', val: sleepQuality, set: setSleepQuality },
                  ].map((item) => (
                    <div key={item.label}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-[#334155] dark:text-slate-300">{item.label}</span>
                        <span className="font-semibold tabular-nums text-[#0D766E] dark:text-teal-400">
                          {item.val}/5
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        value={item.val}
                        onChange={(e) => item.set(Number(e.target.value))}
                        className="w-full accent-[#0D9488]"
                      />
                    </div>
                  ))}
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingCheckIn}
                    onClick={handleSaveExtendedCheckIn}
                    className="min-h-[44px] px-5 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold"
                  >
                    {savingCheckIn ? 'Saving...' : 'Save check-in'}
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Section D: Today's Top Three Priorities */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-2">
            <div className="flex items-center justify-between gap-2 pb-1">
              <div>
                <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
                  {t.sections.topPriorities}
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  {energyMode === 'low'
                    ? 'Showing essential actions first for a low-energy day'
                    : 'Focus on three clear actions before adding more'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenQuickAdd('task')}
                className="min-h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-[#334155] dark:text-slate-200 whitespace-nowrap"
              >
                + Task
              </button>
            </div>

            {displayedTasks.length === 0 ? (
              <div className="py-6 text-center space-y-2">
                <p className="text-sm text-[#64748B] dark:text-slate-400">
                  No tasks planned for today.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenQuickAdd('task')}
                  className="min-h-[44px] px-4 rounded-xl bg-[#EAF5F2] dark:bg-teal-950/50 text-[#0D766E] dark:text-teal-300 text-xs font-semibold"
                >
                  Add your first task
                </button>
              </div>
            ) : (
              <div>{displayedTasks.map(renderTaskRow)}</div>
            )}

            {todayRelevantTasks.length > 3 && (
              <div className="pt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowAllTodayTasks((v) => !v)}
                  className="min-h-[40px] text-xs font-semibold text-[#0D766E] dark:text-teal-400"
                >
                  {showAllTodayTasks
                    ? 'Show top 3 only'
                    : `Show ${todayRelevantTasks.length - 3} more tasks`}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('planner')}
                  className="min-h-[40px] text-xs font-medium text-[#64748B] hover:text-[#334155] dark:text-slate-400"
                >
                  Open full planner →
                </button>
              </div>
            )}
          </section>

          {/* Section H: My Life Coach (Rule-based, works without AI) */}
          <section className="rounded-2xl bg-[#EAF5F2]/60 dark:bg-teal-950/30 border border-[#0D9488]/25 p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0D766E] dark:text-teal-400" />
                <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
                  {t.sections.lifeCoach}
                </h2>
              </div>
              <span className="text-xs text-[#64748B] dark:text-slate-400">Deterministic · No AI required</span>
            </div>
            <p className="text-sm font-medium text-[#0D766E] dark:text-teal-300">
              {coachAdvice.headline}
            </p>
            <p className="text-sm text-[#334155] dark:text-slate-300 leading-relaxed">
              {coachAdvice.body}
            </p>
            <p className="text-xs text-[#64748B] dark:text-slate-400 pt-1">{coachAdvice.basis}</p>
          </section>
        </div>

        {/* Right/Secondary Column */}
        <div className="lg:col-span-5 space-y-5">
          {/* Section E: My Wellness at a Glance */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
                {t.sections.wellnessGlance}
              </h2>
              <button
                type="button"
                onClick={() => setCustomizeOpen(true)}
                className="min-h-[40px] px-2.5 rounded-xl text-xs font-medium text-[#64748B] hover:text-[#334155] dark:text-slate-400 inline-flex items-center gap-1"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" /> Customise
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {cardOrder
                .filter((id) => !hiddenCards.has(id) && wellnessCardDefs[id])
                .map((id) => {
                  const card = wellnessCardDefs[id];
                  return (
                    <div
                      key={id}
                      role="button"
                      tabIndex={0}
                      onClick={card.onClick}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          card.onClick();
                        }
                      }}
                      className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 hover:border-[#0D9488]/50 p-3.5 text-left cursor-pointer transition-colors space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-slate-400 truncate">
                          {card.icon}
                          <span className="truncate">{card.label}</span>
                        </span>
                        {card.quickBtn}
                      </div>
                      <p className="text-base font-bold tabular-nums text-[#334155] dark:text-slate-100 truncate">
                        {card.value}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">
                        {card.sub}
                      </p>
                    </div>
                  );
                })}
            </div>
          </section>

          {/* Section F: Today's Family Overview */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100 inline-flex items-center gap-2">
                <Users className="w-4 h-4 text-[#0D9488]" />
                {t.sections.familyOverview}
              </h2>
              <button
                type="button"
                onClick={() => onOpenModule('children')}
                className="min-h-[40px] text-xs font-semibold text-[#0D766E] dark:text-teal-400"
              >
                Manage →
              </button>
            </div>

            {childProfiles.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
                No child profiles added yet. Add individual profiles in Children’s Routines to track school timings and daily routines independently.
              </p>
            ) : (
              <div className="space-y-2.5">
                {childProfiles.map((child) => {
                  const rec = childRoutines.find((r) => r.childId === child.id && r.date === today);
                  const totalSteps =
                    (child.routineMorning?.length || 0) +
                    (child.routineAfternoon?.length || 0) +
                    (child.routineEvening?.length || 0);
                  const doneSteps = rec?.completedItems?.length || 0;
                  return (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() => onOpenModule('children')}
                      className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-3 flex items-center justify-between gap-3 text-left"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#334155] dark:text-slate-100 truncate">
                          {child.name}
                          {child.ageYears !== undefined ? ` · ${child.ageYears}y` : ''}
                        </p>
                        <p className="text-xs text-[#64748B] dark:text-slate-400">
                          {child.schoolStartTime
                            ? `School ${formatTime12h(child.schoolStartTime)}–${formatTime12h(child.schoolEndTime)}`
                            : 'School timings not set'}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold tabular-nums text-[#0D766E] dark:text-teal-400">
                          {doneSteps}/{totalSteps || '—'}
                        </p>
                        <p className="text-[11px] text-[#64748B]">routine steps</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="pt-2 border-t border-[#E2E8F0] dark:border-slate-800 text-xs text-[#64748B] dark:text-slate-400 flex items-center justify-between">
              <span>Today’s planned meals</span>
              <button
                type="button"
                onClick={() => onOpenModule('nutrition')}
                className="font-medium text-[#334155] dark:text-slate-200 hover:text-[#0D9488]"
              >
                {todayMeals.length > 0 ? `${todayMeals.length} meals ready` : 'Open meal calendar'}
              </button>
            </div>
          </section>

          {/* Section G: Weekly Progress */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
                {t.sections.weeklyProgress}
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab('progress')}
                className="min-h-[40px] text-xs font-semibold text-[#0D766E] dark:text-teal-400"
              >
                Full report →
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 p-3">
                <p className="text-xl font-bold tabular-nums text-[#0D766E] dark:text-teal-400">
                  {weekStats.thisComp.percentage !== null ? `${weekStats.thisComp.percentage}%` : '—'}
                </p>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  {weekStats.thisComp.completed}/{weekStats.thisComp.applicable} tasks
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 p-3">
                <p className="text-xl font-bold tabular-nums text-[#8B5CF6]">
                  {weekStats.personalMinutes > 0 ? `${weekStats.personalMinutes}m` : '—'}
                </p>
                <p className="text-[11px] text-[#64748B] mt-0.5">Personal time</p>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 p-3">
                <p className="text-xl font-bold tabular-nums text-[#334155] dark:text-slate-100">
                  {weekStats.checkInDays}/7
                </p>
                <p className="text-[11px] text-[#64748B] mt-0.5">Check-in days</p>
              </div>
            </div>

            <p className="text-xs text-[#64748B] dark:text-slate-400">
              {weekStats.prevComp.percentage !== null && weekStats.thisComp.percentage !== null
                ? `Compared with last week (${weekStats.prevComp.percentage}%): ${
                    weekStats.thisComp.percentage >= weekStats.prevComp.percentage ? '+' : ''
                  }${weekStats.thisComp.percentage - weekStats.prevComp.percentage}% task completion.`
                : 'Log daily tasks and check-ins across two weeks to compare trends honestly.'}
              {weekStats.thisComp.skipped > 0
                ? ` (${weekStats.thisComp.skipped} intentionally skipped excluded from rate.)`
                : ''}
            </p>
          </section>
        </div>
      </div>

      {/* Customise Wellness Cards Sheet */}
      <BottomSheet
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title="Customise wellness cards"
        subtitle="Reorder or hide cards on your Today dashboard"
      >
        <div className="space-y-2">
          {cardOrder.map((id, idx) => {
            const def = wellnessCardDefs[id];
            if (!def) return null;
            const isHidden = hiddenCards.has(id);
            return (
              <div
                key={id}
                className="flex items-center justify-between gap-2 p-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800"
              >
                <span className="text-sm font-medium text-[#334155] dark:text-slate-200 inline-flex items-center gap-2">
                  {def.icon}
                  {def.label}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveCard(id, -1)}
                    aria-label={`Move ${def.label} up`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-slate-700 disabled:opacity-30"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === cardOrder.length - 1}
                    onClick={() => moveCard(id, 1)}
                    aria-label={`Move ${def.label} down`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-slate-700 disabled:opacity-30"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleHideCard(id)}
                    aria-label={isHidden ? `Show ${def.label}` : `Hide ${def.label}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-slate-700"
                  >
                    {isHidden ? <EyeOff className="w-4 h-4 text-[#64748B]" /> : <Eye className="w-4 h-4 text-[#0D9488]" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </BottomSheet>
    </div>
  );
};
