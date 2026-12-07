import React, { Suspense, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Download,
  TrendingUp,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import {
  addDays,
  calculateTaskCompletion,
  formatDateIN,
  formatDurationMinutes,
  getWeekStartMonday,
  toISODate,
} from '../../lib/utils';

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
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [periodType, setPeriodType] = useState<'weekly' | 'monthly'>('weekly');
  const [wins, setWins] = useState('');
  const [missedActivities, setMissedActivities] = useState('');
  const [mainObstacles, setMainObstacles] = useState('');
  const [physicalEnergyNote, setPhysicalEnergyNote] = useState('');
  const [mentalWellbeingNote, setMentalWellbeingNote] = useState('');
  const [familyRoutinesNote, setFamilyRoutinesNote] = useState('');
  const [personalTimeNote, setPersonalTimeNote] = useState('');
  const [professionalDevNote, setProfessionalDevNote] = useState('');
  const [continueItems, setContinueItems] = useState('');
  const [stopItems, setStopItems] = useState('');
  const [startItems, setStartItems] = useState('');
  const [priority1, setPriority1] = useState('');
  const [priority2, setPriority2] = useState('');
  const [priority3, setPriority3] = useState('');
  const [createTasksConfirm, setCreateTasksConfirm] = useState(false);
  const [saving, setSaving] = useState(false);

  const today = toISODate();
  const startIso = addDays(today, -(rangeDays - 1));

  // Honest, domain-separated metrics (zero combined worth/health/parenting scores)
  const taskStats = useMemo(() => {
    const inRange = tasks.filter(
      (t) => !t.dueDate || (t.dueDate >= startIso && t.dueDate <= today)
    );
    return calculateTaskCompletion(inRange);
  }, [tasks, startIso, today]);

  const roadmapStats = useMemo(() => {
    const allMilestones = phases.flatMap((p) => p.milestones || []);
    const done = allMilestones.filter((m) => m.completed).length;
    const total = allMilestones.length;
    return {
      done,
      total,
      pct: total > 0 ? Math.round((done / total) * 100) : null,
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

  const totalPersonalResetMins = useMemo(() => {
    return wellnessCheckIns
      .filter((w) => w.date >= startIso && w.date <= today)
      .reduce((sum, w) => sum + (w.personalWellbeingMinutes || 0), 0);
  }, [wellnessCheckIns, startIso, today]);

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const periodStart =
        periodType === 'weekly' ? getWeekStartMonday(today) : `${today.slice(0, 7)}-01`;
      const priorities = [priority1.trim(), priority2.trim(), priority3.trim()].filter(Boolean);

      await addWeeklyReview({
        periodType,
        periodStart,
        periodEnd: today,
        wins: wins.trim() || undefined,
        missedActivities: missedActivities.trim() || undefined,
        mainObstacles: mainObstacles.trim() || undefined,
        physicalEnergyNote: physicalEnergyNote.trim() || undefined,
        mentalWellbeingNote: mentalWellbeingNote.trim() || undefined,
        familyRoutinesNote: familyRoutinesNote.trim() || undefined,
        personalTimeNote: personalTimeNote.trim() || undefined,
        professionalDevNote: professionalDevNote.trim() || undefined,
        continueItems: continueItems.trim() || undefined,
        stopItems: stopItems.trim() || undefined,
        startItems: startItems.trim() || undefined,
        nextTopThreePriorities: priorities.length ? priorities : undefined,
        appliedToTasks: createTasksConfirm && priorities.length > 0,
      });

      if (createTasksConfirm && priorities.length > 0) {
        for (let i = 0; i < priorities.length; i++) {
          await addTask({
            title: priorities[i],
            category: 'Wellness',
            checklistType: periodType === 'weekly' ? 'weekly' : 'monthly',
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
        showToast({
          text: `Saved review and added ${priorities.length} priority task${priorities.length > 1 ? 's' : ''}.`,
          tone: 'success',
        });
      }

      setWins('');
      setMissedActivities('');
      setMainObstacles('');
      setPhysicalEnergyNote('');
      setMentalWellbeingNote('');
      setFamilyRoutinesNote('');
      setPersonalTimeNote('');
      setProfessionalDevNote('');
      setContinueItems('');
      setStopItems('');
      setStartItems('');
      setPriority1('');
      setPriority2('');
      setPriority3('');
      setCreateTasksConfirm(false);
      setShowReviewForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#334155] dark:text-slate-100">
            Progress &amp; Reviews
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
            Honest, domain-specific trends from your real logged data—never fabricated, never punitive.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
            {[
              { days: 7, label: '7d' },
              { days: 30, label: '30d' },
              { days: 90, label: '90d' },
              { days: 365, label: '1y' },
            ].map((opt) => (
              <button
                key={opt.days}
                type="button"
                onClick={() => setRangeDays(opt.days)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                  rangeDays === opt.days
                    ? 'bg-[#0D9488] text-white'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#334155]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenExport}
            className="min-h-[44px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-[#334155] dark:text-slate-200 inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4 text-[#0D9488]" /> Export Report
          </button>
        </div>
      </div>

      {/* Honest Domain Metrics (No combined worth/parenting/health score) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4">
          <p className="text-xs text-[#64748B] dark:text-slate-400">Applicable Tasks</p>
          <p className="text-2xl font-bold text-[#334155] dark:text-slate-100 mt-1 tabular-nums">
            {taskStats.percentage !== null ? `${taskStats.percentage}%` : '—'}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1 tabular-nums">
            {taskStats.completed}/{taskStats.applicable} done
            {taskStats.skipped > 0 ? ` · ${taskStats.skipped} skipped` : ''}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4">
          <p className="text-xs text-[#64748B] dark:text-slate-400">Roadmap Milestones</p>
          <p className="text-2xl font-bold text-[#334155] dark:text-slate-100 mt-1 tabular-nums">
            {roadmapStats.pct !== null ? `${roadmapStats.pct}%` : '—'}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1 tabular-nums">
            {roadmapStats.done}/{roadmapStats.total} completed
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4">
          <p className="text-xs text-[#64748B] dark:text-slate-400">Avg Sleep ({rangeDays}d)</p>
          <p className="text-2xl font-bold text-[#334155] dark:text-slate-100 mt-1 tabular-nums">
            {avgSleepMinutes !== null ? formatDurationMinutes(avgSleepMinutes) : 'No logs'}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1">
            Self logs only
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4">
          <p className="text-xs text-[#64748B] dark:text-slate-400">Personal Reset ({rangeDays}d)</p>
          <p className="text-2xl font-bold text-[#334155] dark:text-slate-100 mt-1 tabular-nums">
            {totalPersonalResetMins > 0 ? `${totalPersonalResetMins} min` : '0 min'}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1">
            Protected recovery time
          </p>
        </div>
      </div>

      {/* Lazy-Loaded Charts */}
      <Suspense
        fallback={
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-64 rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 animate-pulse"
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

      {/* Weekly & Monthly Progress Reviews */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-[#0D9488]" />
            <div>
              <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
                Weekly &amp; Monthly Progress Reviews
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Celebrate wins, reflect calmly on obstacles, and choose next week&apos;s top 3 priorities.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowReviewForm((v) => !v)}
            className="min-h-[44px] px-4 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-medium"
          >
            {showReviewForm ? 'Close form' : 'New reflection review'}
          </button>
        </div>

        {showReviewForm && (
          <form onSubmit={handleSaveReview} className="space-y-4 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
            <div className="flex gap-2">
              {(['weekly', 'monthly'] as const).map((pt) => (
                <button
                  key={pt}
                  type="button"
                  onClick={() => setPeriodType(pt)}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold capitalize ${
                    periodType === pt
                      ? 'bg-[#0D9488] text-white'
                      : 'bg-[#F8FAFC] dark:bg-slate-950 text-[#334155] dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-800'
                  }`}
                >
                  {pt} review
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Wins &amp; bright moments</label>
                <textarea rows={2} value={wins} onChange={(e) => setWins(e.target.value)} className="w-full p-2.5 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Missed activities (without guilt)</label>
                <textarea rows={2} value={missedActivities} onChange={(e) => setMissedActivities(e.target.value)} className="w-full p-2.5 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Main obstacles noticed</label>
                <textarea rows={2} value={mainObstacles} onChange={(e) => setMainObstacles(e.target.value)} className="w-full p-2.5 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Physical energy &amp; sleep</label>
                <input type="text" value={physicalEnergyNote} onChange={(e) => setPhysicalEnergyNote(e.target.value)} className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Mental well-being</label>
                <input type="text" value={mentalWellbeingNote} onChange={(e) => setMentalWellbeingNote(e.target.value)} className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Family &amp; children&apos;s routines</label>
                <input type="text" value={familyRoutinesNote} onChange={(e) => setFamilyRoutinesNote(e.target.value)} className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Personal reset time</label>
                <input type="text" value={personalTimeNote} onChange={(e) => setPersonalTimeNote(e.target.value)} className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Learning &amp; career growth</label>
                <input type="text" value={professionalDevNote} onChange={(e) => setProfessionalDevNote(e.target.value)} className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Continue doing</label>
                <input type="text" value={continueItems} onChange={(e) => setContinueItems(e.target.value)} className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Stop or simplify</label>
                <input type="text" value={stopItems} onChange={(e) => setStopItems(e.target.value)} className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Start gently</label>
                <input type="text" value={startItems} onChange={(e) => setStartItems(e.target.value)} className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100" />
              </div>
            </div>

            <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 p-4 space-y-2.5">
              <p className="text-xs font-semibold text-[#334155] dark:text-slate-200">
                Next {periodType === 'weekly' ? 'week' : 'month'}&apos;s top 3 priorities
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <input type="text" placeholder="Priority 1" value={priority1} onChange={(e) => setPriority1(e.target.value)} className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-[#334155] dark:text-slate-100" />
                <input type="text" placeholder="Priority 2" value={priority2} onChange={(e) => setPriority2(e.target.value)} className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-[#334155] dark:text-slate-100" />
                <input type="text" placeholder="Priority 3" value={priority3} onChange={(e) => setPriority3(e.target.value)} className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-[#334155] dark:text-slate-100" />
              </div>
              <label className="min-h-[40px] flex items-center gap-2 text-xs text-[#334155] dark:text-slate-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={createTasksConfirm}
                  onChange={(e) => setCreateTasksConfirm(e.target.checked)}
                  className="w-4 h-4 accent-[#0D9488]"
                />
                Confirm: Also add these priorities as tasks in my Planner
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save review'}
            </button>
          </form>
        )}

        {/* Saved Review History */}
        {weeklyReviews.length === 0 ? (
          <div className="py-4 text-center space-y-1">
            <TrendingUp className="w-5 h-5 text-[#64748B] mx-auto" />
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              No weekly or monthly reviews recorded yet. Taking 5 minutes on Sunday helps keep your reset gentle and sustainable.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {weeklyReviews.map((rev) => (
              <div key={rev.id} className="py-3.5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#334155] dark:text-slate-100 capitalize">
                    {rev.periodType} Review · {formatDateIN(rev.periodStart)} – {formatDateIN(rev.periodEnd)}
                  </p>
                  {rev.appliedToTasks && (
                    <span className="text-xs text-[#0D766E] dark:text-teal-400 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Priorities added to Planner
                    </span>
                  )}
                </div>
                {rev.wins && (
                  <p className="text-xs text-[#334155] dark:text-slate-300">
                    <span className="font-semibold">Wins:</span> {rev.wins}
                  </p>
                )}
                {rev.mainObstacles && (
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    <span className="font-semibold">Obstacles:</span> {rev.mainObstacles}
                  </p>
                )}
                {rev.nextTopThreePriorities && rev.nextTopThreePriorities.length > 0 && (
                  <p className="text-xs text-[#0D766E] dark:text-teal-400">
                    <span className="font-semibold">Next priorities:</span>{' '}
                    {rev.nextTopThreePriorities.join(' · ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
