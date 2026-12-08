import React, { useMemo, useState } from 'react';
import {
  Baby,
  Brain,
  Briefcase,
  CalendarCheck,
  Check,
  Coffee,
  Dumbbell,
  HeartHandshake,
  HeartPulse,
  Home,
  ListChecks,
  Moon,
  Sparkles,
  TrendingUp,
  Utensils,
  Wallet,
  Waypoints,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import {
  analyzeMenstrualCycles,
  buildRuleBasedCoachSuggestion,
  toISODate,
} from '../../lib/utils';
import type {
  EnergyMode,
  LifeAreaModuleId,
  PrimaryTab,
  QuickAddActionType,
} from '../../types/models';
import { BottomSheet } from '../common/BottomSheet';

interface TodayDashboardProps {
  onNavigateTab: (tab: PrimaryTab, plannerInitialView?: 'daily' | 'checklists') => void;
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
    sleepLogs,
    caffeineLogs,
    wellnessCheckIns,
    menstrualCycles,
    setEnergyMode,
    toggleTaskComplete,
  } = useAppData();

  const [coachSheetOpen, setCoachSheetOpen] = useState(false);

  const today = toISODate();
  const energyMode: EnergyMode = profile?.currentEnergyMode || 'normal';

  // Active phase & real progress calculation
  const currentPhase = useMemo(
    () => phases.find((p) => p.status === 'active') || phases[0],
    [phases]
  );

  const phaseProgress = useMemo(() => {
    if (!currentPhase) return { done: 0, total: 7, pct: 0 };
    const phaseTasks = tasks.filter(
      (t) =>
        t.linkedPhaseId === currentPhase.id &&
        t.checklistType === 'phase' &&
        t.status !== 'cancelled' &&
        t.status !== 'skipped'
    );
    if (phaseTasks.length > 0) {
      const done = phaseTasks.filter((t) => t.status === 'completed').length;
      return {
        done,
        total: phaseTasks.length,
        pct: Math.round((done / phaseTasks.length) * 100),
      };
    }
    const milestones = currentPhase.milestones || [];
    const done = milestones.filter((m) => m.completed).length;
    const total = milestones.length;
    return {
      done,
      total,
      pct: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  }, [currentPhase, tasks]);

  // Top 3 priorities for Coach sheet
  const topThreeTasks = useMemo(() => {
    const candidates = tasks.filter(
      (t) =>
        t.status !== 'cancelled' &&
        t.status !== 'skipped' &&
        (!t.dueDate || t.dueDate <= today)
    );
    return candidates
      .filter((t) => (energyMode === 'low' ? t.isEssential || t.priority === 'high' : true))
      .sort((a, b) => {
        if (a.status === 'completed' && b.status !== 'completed') return 1;
        if (a.status !== 'completed' && b.status === 'completed') return -1;
        return Number(b.isEssential) - Number(a.isEssential);
      })
      .slice(0, 3);
  }, [tasks, today, energyMode]);

  const todaySleep = sleepLogs.find((s) => s.subjectId === 'self' && s.date === today);
  const todayCafCount = caffeineLogs
    .filter((c) => c.date === today)
    .reduce((sum, c) => sum + c.servings, 0);
  const todayCheckIn = wellnessCheckIns.find((w) => w.date === today);
  const cycleSummary = useMemo(
    () => analyzeMenstrualCycles(menstrualCycles, today),
    [menstrualCycles, today]
  );

  const coachSuggestion = useMemo(
    () =>
      buildRuleBasedCoachSuggestion({
        profile,
        energyMode,
        todaySleep,
        todayCaffeineCount: todayCafCount,
        todayCheckIn,
        cycleSummary,
        pendingTodayCount: topThreeTasks.filter((t) => t.status !== 'completed').length,
      }),
    [profile, energyMode, todaySleep, todayCafCount, todayCheckIn, cycleSummary, topThreeTasks]
  );

  // Exact 15-tile calm grid structure from attached mockup (every tile is live & interactive!)
  const moduleTiles: {
    id: string;
    label: string;
    icon: React.ReactNode;
    colorClass: string;
    onClick: () => void;
  }[] = [
    {
      id: 'daily_planner',
      label: 'Daily Planner',
      icon: <CalendarCheck className="w-6 h-6" strokeWidth={1.75} />,
      colorClass: 'text-blue-500 dark:text-blue-400',
      onClick: () => onNavigateTab('planner', 'daily'),
    },
    {
      id: 'roadmap',
      label: 'My Roadmap',
      icon: <Waypoints className="w-6 h-6" strokeWidth={1.75} />,
      colorClass: 'text-teal-500 dark:text-teal-400',
      onClick: () => onNavigateTab('roadmap'),
    },
    {
      id: 'checklists',
      label: 'Checklists',
      icon: <ListChecks className="w-6 h-6" strokeWidth={1.75} />,
      colorClass: 'text-emerald-500 dark:text-emerald-400',
      onClick: () => onNavigateTab('planner', 'checklists'),
    },
    {
      id: 'health',
      label: 'My Health',
      icon: <HeartPulse className="w-6 h-6" strokeWidth={1.75} />,
      colorClass: 'text-rose-500 dark:text-rose-400',
      onClick: () => onOpenModule('health'),
    },
    {
      id: 'nutrition',
      label: 'Nutrition',
      icon: <Utensils className="w-6 h-6" strokeWidth={1.75} />,
      colorClass: 'text-amber-500 dark:text-amber-400',
      onClick: () => onOpenModule('nutrition'),
    },
    {
      id: 'sleep',
      label: 'Sleep',
      icon: <Moon className="w-6 h-6" strokeWidth={1.75} />,
      colorClass: 'text-indigo-500 dark:text-indigo-400',
      onClick: () => onOpenModule('sleep'),
    },
    {
      id: 'caffeine',
      label: 'Caffeine',
      icon: <Coffee className="w-6 h-6" strokeWidth={1.75} />,
      colorClass: 'text-orange-500 dark:text-orange-400',
      onClick: () => onOpenModule('caffeine'),
    },
    {
      id: 'fitness',
      label: 'Fitness',
      icon: <Dumbbell className="w-6 h-6" strokeWidth={1.75} />,
      colorClass: 'text-sky-500 dark:text-sky-400',
      onClick: () => onOpenModule('fitness'),
    },
    {
      id: 'mental',
      label: 'Mental Wellness',
      icon: <Brain className="w-6 h-6" strokeWidth={1.75} />,
      colorClass: 'text-violet-500 dark:text-violet-400',
      onClick: () => onOpenModule('mental'),
    },
    {
      id: 'children',
      label: 'Children',
      icon: <Baby className="w-6 h-6" strokeWidth={1.75} />,
      colorClass: 'text-pink-500 dark:text-pink-400',
      onClick: () => onOpenModule('children'),
    },
    {
      id: 'household',
      label: 'Household',
      icon: <Home className="w-6 h-6" strokeWidth={1.75} />,
      colorClass: 'text-teal-600 dark:text-teal-400',
      onClick: () => onOpenModule('household'),
    },
    {
      id: 'relationship',
      label: 'Relationship',
      icon: <HeartHandshake className="w-6 h-6" strokeWidth={1.75} />,
      colorClass: 'text-rose-500 dark:text-rose-400',
      onClick: () => onOpenModule('relationship'),
    },
    {
      id: 'career',
      label: 'My Career',
      icon: <Briefcase className="w-6 h-6" strokeWidth={1.75} />,
      colorClass: 'text-slate-500 dark:text-slate-400',
      onClick: () => onOpenModule('career'),
    },
    {
      id: 'independence',
      label: 'Independence',
      icon: <Wallet className="w-6 h-6" strokeWidth={1.75} />,
      colorClass: 'text-emerald-500 dark:text-emerald-400',
      onClick: () => onOpenModule('independence'),
    },
    {
      id: 'progress',
      label: 'My Progress',
      icon: <TrendingUp className="w-6 h-6" strokeWidth={1.75} />,
      colorClass: 'text-blue-500 dark:text-blue-400',
      onClick: () => onNavigateTab('progress'),
    },
  ];

  return (
    <div className="space-y-5">
      {/* 1. Current Phase Hero Card */}
      <button
        type="button"
        onClick={() => onNavigateTab('roadmap')}
        className="w-full text-left rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-5 space-y-3.5 transition-all hover:border-teal-400/60 active:scale-[0.99] shadow-2xs"
      >
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Current phase · Phase {currentPhase?.phaseNumber ?? 1}
          </p>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
            {currentPhase?.title || 'Assessment & Stabilisation'}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-white/[0.08] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#14B8A6] transition-all duration-500"
              style={{ width: `${Math.max(4, phaseProgress.pct)}%` }}
            />
          </div>
          <span className="text-sm font-bold text-slate-800 dark:text-slate-100 tabular-nums shrink-0">
            {phaseProgress.pct}%
          </span>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {phaseProgress.done} of {phaseProgress.total} initial actions completed
        </p>
      </button>

      {/* 2. Ultra-clean 1-line Energy Mood Strip */}
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/80 dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.07] px-3 py-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 pl-1">
          Today&apos;s energy
        </span>
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'low', emoji: '😴', label: 'Low' },
              { id: 'normal', emoji: '🌿', label: 'Calm' },
              { id: 'high', emoji: '✨', label: 'High' },
            ] as const
          ).map((opt) => {
            const active = energyMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setEnergyMode(opt.id)}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1 transition-all ${
                  active
                    ? 'bg-[#E8F6F3] dark:bg-teal-500/20 text-[#0D766E] dark:text-teal-300 font-semibold'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.05]'
                }`}
              >
                <span>{opt.emoji}</span>
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. My Life Management Modules — Clean 3-Column Icon Tile Grid */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold tracking-tight text-slate-800 dark:text-slate-100 px-0.5">
          My life management modules
        </h2>

        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 sm:gap-3">
          {moduleTiles.map((tile) => (
            <button
              key={tile.id}
              type="button"
              onClick={tile.onClick}
              className="group min-h-[96px] sm:min-h-[104px] rounded-2xl bg-white dark:bg-[#111519] border border-[#E5ECEA] dark:border-white/[0.08] hover:border-teal-400/60 dark:hover:border-teal-500/40 px-2 py-3.5 flex flex-col items-center justify-center gap-2.5 text-center transition-all active:scale-[0.97] shadow-2xs"
            >
              <span
                className={`${tile.colorClass} transition-transform group-hover:scale-105`}
              >
                {tile.icon}
              </span>
              <span className="text-[12px] sm:text-[13px] font-medium text-slate-700 dark:text-slate-200 leading-tight">
                {tile.label}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 4. My Personal Life Coach Card */}
      <button
        type="button"
        onClick={() => setCoachSheetOpen(true)}
        className="w-full text-left rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] hover:border-teal-400/60 p-5 space-y-2 transition-all active:scale-[0.99] shadow-2xs"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#14B8A6]" strokeWidth={1.8} />
          <h2 className="text-base font-bold tracking-tight text-slate-800 dark:text-slate-100">
            My Personal Life Coach
          </h2>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          {coachSuggestion.headline} · Tap for today&apos;s top priorities &amp; calm guidance.
        </p>
      </button>

      {/* Slide-up Calm Coach & Top 3 Priorities Sheet */}
      <BottomSheet
        open={coachSheetOpen}
        onClose={() => setCoachSheetOpen(false)}
        title="✨ My Personal Life Coach"
      >
        <div className="space-y-5">
          <div className="rounded-2xl bg-[#E8F6F3] dark:bg-teal-950/40 border border-teal-500/20 p-4 space-y-1.5">
            <p className="text-sm font-semibold text-[#0D766E] dark:text-teal-300">
              {coachSuggestion.headline}
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              {coachSuggestion.body}
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Today&apos;s top 3 priorities
              </p>
              <button
                type="button"
                onClick={() => {
                  setCoachSheetOpen(false);
                  onOpenQuickAdd('task');
                }}
                className="text-xs font-semibold text-[#0D9488] dark:text-teal-400"
              >
                + Add task
              </button>
            </div>

            {topThreeTasks.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-3">
                All clear for today. Enjoy a quiet breath 🌿
              </p>
            ) : (
              <div className="space-y-2">
                {topThreeTasks.map((task) => {
                  const done = task.status === 'completed';
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => toggleTaskComplete(task)}
                      className={`w-full min-h-[52px] px-3.5 py-3 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                        done
                          ? 'bg-[#E8F6F3]/60 dark:bg-teal-950/30 border-teal-500/30'
                          : 'bg-[#F8FAF9] dark:bg-white/[0.03] border-[#E5ECEA] dark:border-white/[0.08]'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                          done
                            ? 'bg-[#14B8A6] border-[#14B8A6] text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {done && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span
                        className={`text-sm font-medium flex-1 ${
                          done
                            ? 'line-through text-slate-400'
                            : 'text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setCoachSheetOpen(false);
                onOpenQuickAdd('sleep');
              }}
              className="min-h-[46px] rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.05] text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              🌙 Log sleep
            </button>
            <button
              type="button"
              onClick={() => {
                setCoachSheetOpen(false);
                onOpenQuickAdd('water');
              }}
              className="min-h-[46px] rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.05] text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              💧 +1 Water
            </button>
            <button
              type="button"
              onClick={() => {
                setCoachSheetOpen(false);
                onOpenModule('mental');
              }}
              className="min-h-[46px] rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.05] text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              🧘 5m Reset
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};
