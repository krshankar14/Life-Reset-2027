import React, { Suspense, useMemo, useState } from 'react';
import { Download, Sparkles } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import {
  addDays,
  calculateTaskCompletion,
  formatDateIN,
  formatDurationMinutes,
  getWeekStartMonday,
  toISODate,
} from '../../lib/utils';
import { BottomSheet } from '../common/BottomSheet';

const LazyProgressCharts = React.lazy(() => import('./ProgressCharts'));

interface ProgressViewProps {
  onOpenExport: () => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({ onOpenExport }) => {
  const {
    phases,
    tasks,
    sleepLogs,
    caffeineLogs,
    wellnessCheckIns,
    childProfiles,
    childRoutines,
    weeklyReviews,
    addWeeklyReview,
    addTask,
    showToast,
  } = useAppData();

  const [rangeDays, setRangeDays] = useState<number>(30);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [wins, setWins] = useState('');
  const [mainObstacles, setMainObstacles] = useState('');
  const [priority1, setPriority1] = useState('');
  const [priority2, setPriority2] = useState('');
  const [priority3, setPriority3] = useState('');
  const [createTasks, setCreateTasks] = useState(true);
  const [saving, setSaving] = useState(false);

  const today = toISODate();
  const startIso = addDays(today, -(rangeDays - 1));

  const taskStats = useMemo(() => {
    const inRange = tasks.filter(
      (t) => !t.dueDate || (t.dueDate >= startIso && t.dueDate <= today)
    );
    return calculateTaskCompletion(inRange);
  }, [tasks, startIso, today]);

  const roadmapStats = useMemo(() => {
    const allMilestones = phases.flatMap((p) => p.milestones || []);
    const done = allMilestones.filter((m) => m.completed).length;
    return {
      done,
      total: allMilestones.length,
      pct: allMilestones.length > 0 ? Math.round((done / allMilestones.length) * 100) : 0,
    };
  }, [phases]);

  const avgSleepMinutes = useMemo(() => {
    const selfInRange = sleepLogs.filter(
      (s) => s.subjectId === 'self' && s.date >= startIso && s.date <= today
    );
    if (!selfInRange.length) return null;
    return Math.round(
      selfInRange.reduce((sum, s) => sum + s.durationMinutes, 0) / selfInRange.length
    );
  }, [sleepLogs, startIso, today]);

  const totalResetMins = useMemo(
    () =>
      wellnessCheckIns
        .filter((w) => w.date >= startIso && w.date <= today)
        .reduce((sum, w) => sum + (w.personalWellbeingMinutes || 0), 0),
    [wellnessCheckIns, startIso, today]
  );

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const priorities = [priority1.trim(), priority2.trim(), priority3.trim()].filter(Boolean);
      await addWeeklyReview({
        periodType: 'weekly',
        periodStart: getWeekStartMonday(today),
        periodEnd: today,
        wins: wins.trim() || undefined,
        mainObstacles: mainObstacles.trim() || undefined,
        nextTopThreePriorities: priorities.length ? priorities : undefined,
        appliedToTasks: createTasks && priorities.length > 0,
      });

      if (createTasks && priorities.length > 0) {
        for (let i = 0; i < priorities.length; i++) {
          await addTask({
            title: priorities[i],
            category: 'Wellness',
            checklistType: 'weekly',
            priority: 'high',
            dueDate: addDays(today, i + 1),
            timeOfDay: 'morning',
            assignedTo: 'self',
            status: 'pending',
            recurrence: 'none',
            energyLevel: 'normal',
            isEssential: true,
          });
        }
        showToast({ text: 'Reflection saved & priorities added.', tone: 'success' });
      }
      setWins('');
      setMainObstacles('');
      setPriority1('');
      setPriority2('');
      setPriority3('');
      setReviewOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Clean Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
          My Progress
        </h1>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-2xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-1">
            {[
              { days: 7, label: '7d' },
              { days: 30, label: '30d' },
              { days: 90, label: '90d' },
            ].map((opt) => (
              <button
                key={opt.days}
                type="button"
                onClick={() => setRangeDays(opt.days)}
                className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold ${
                  rangeDays === opt.days
                    ? 'bg-[#14B8A6] text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenExport}
            aria-label="Export PDF or Backup"
            className="min-h-[42px] min-w-[42px] rounded-2xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] flex items-center justify-center text-[#0D9488] dark:text-teal-400"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4 Soft Visual Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">✅ Tasks</p>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 tabular-nums">
            {taskStats.percentage !== null ? `${taskStats.percentage}%` : '—'}
          </p>
          <p className="text-[11px] text-slate-400 tabular-nums">
            {taskStats.completed}/{taskStats.applicable} done
          </p>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">🗺️ Roadmap</p>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 tabular-nums">
            {roadmapStats.pct}%
          </p>
          <p className="text-[11px] text-slate-400 tabular-nums">
            {roadmapStats.done}/{roadmapStats.total} milestones
          </p>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">🌙 Avg sleep</p>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 tabular-nums">
            {avgSleepMinutes !== null ? formatDurationMinutes(avgSleepMinutes) : '—'}
          </p>
          <p className="text-[11px] text-slate-400">Last {rangeDays} days</p>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">🧘 Reset time</p>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 tabular-nums">
            {totalResetMins}m
          </p>
          <p className="text-[11px] text-slate-400">Personal pause</p>
        </div>
      </div>

      {/* Weekly Reflection CTA Card */}
      <div className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-5 flex items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#14B8A6]" /> Weekly Check-In
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {weeklyReviews.length > 0
              ? `Last saved ${formatDateIN(weeklyReviews[0].periodEnd)}`
              : 'Capture wins & next 3 priorities'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setReviewOpen(true)}
          className="min-h-[42px] px-4 rounded-2xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold shrink-0"
        >
          Reflect
        </button>
      </div>

      {/* Lazy-Loaded Real Data Charts */}
      <Suspense
        fallback={
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-56 rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] animate-pulse"
              />
            ))}
          </div>
        }
      >
        <LazyProgressCharts
          rangeDays={rangeDays}
          sleepLogs={sleepLogs}
          caffeineLogs={caffeineLogs}
          wellnessCheckIns={wellnessCheckIns}
          tasks={tasks}
          childProfiles={childProfiles}
          childRoutines={childRoutines}
        />
      </Suspense>

      {/* Calm Weekly Reflection Bottom Sheet */}
      <BottomSheet
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title="✨ Weekly Reflection"
      >
        <form onSubmit={handleSaveReview} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              One win this week
            </label>
            <textarea
              rows={2}
              value={wins}
              onChange={(e) => setWins(e.target.value)}
              placeholder="Even small calm moments count…"
              className="w-full p-3 rounded-2xl border border-[#E5ECEA] dark:border-white/10 bg-[#F8FAF9] dark:bg-white/[0.03] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Anything to simplify?
            </label>
            <input
              type="text"
              value={mainObstacles}
              onChange={(e) => setMainObstacles(e.target.value)}
              placeholder="Optional"
              className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E5ECEA] dark:border-white/10 bg-[#F8FAF9] dark:bg-white/[0.03] text-sm"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-500">
              Next week&apos;s top 3 priorities
            </label>
            <input
              type="text"
              value={priority1}
              onChange={(e) => setPriority1(e.target.value)}
              placeholder="1. Most important"
              className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E5ECEA] dark:border-white/10 bg-[#F8FAF9] dark:bg-white/[0.03] text-sm"
            />
            <input
              type="text"
              value={priority2}
              onChange={(e) => setPriority2(e.target.value)}
              placeholder="2. Second focus"
              className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E5ECEA] dark:border-white/10 bg-[#F8FAF9] dark:bg-white/[0.03] text-sm"
            />
            <input
              type="text"
              value={priority3}
              onChange={(e) => setPriority3(e.target.value)}
              placeholder="3. Gentle third step"
              className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E5ECEA] dark:border-white/10 bg-[#F8FAF9] dark:bg-white/[0.03] text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={createTasks}
              onChange={(e) => setCreateTasks(e.target.checked)}
              className="w-4 h-4 accent-[#14B8A6]"
            />
            Also add these to my Planner
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] rounded-2xl bg-[#0D9488] text-white text-sm font-semibold disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save reflection'}
          </button>
        </form>
      </BottomSheet>
    </div>
  );
};
