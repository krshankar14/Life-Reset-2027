import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { addDays, formatDateIN, toISODate } from '../../lib/utils';
import type {
  CaffeineLog,
  ChildProfile,
  ChildRoutineRecord,
  SleepLog,
  TaskRecord,
  WellnessCheckIn,
} from '../../types/models';

export interface ProgressChartsProps {
  rangeDays: number; // 7, 30, 90, or 365
  sleepLogs: SleepLog[];
  caffeineLogs: CaffeineLog[];
  wellnessCheckIns: WellnessCheckIn[];
  tasks: TaskRecord[];
  childProfiles: ChildProfile[];
  childRoutines: ChildRoutineRecord[];
}

export const ProgressCharts: React.FC<ProgressChartsProps> = ({
  rangeDays,
  sleepLogs,
  caffeineLogs,
  wellnessCheckIns,
  tasks,
  childProfiles,
  childRoutines,
}) => {
  const today = toISODate();
  const startIso = addDays(today, -(rangeDays - 1));

  // 1. Sleep duration trend (self only, real logged dates only)
  const sleepData = useMemo(() => {
    const selfLogs = sleepLogs
      .filter((s) => s.subjectId === 'self' && s.date >= startIso && s.date <= today)
      .sort((a, b) => a.date.localeCompare(b.date));
    return selfLogs.map((s) => ({
      date: s.date.slice(5),
      fullDate: formatDateIN(s.date),
      hours: Number((s.durationMinutes / 60).toFixed(2)),
      quality: s.sleepQuality ?? null,
    }));
  }, [sleepLogs, startIso, today]);

  // 2. Caffeine intake trend (sum servings per logged date, distinguishing logged vs unlogged)
  const caffeineData = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const c of caffeineLogs) {
      if (c.date < startIso || c.date > today) continue;
      byDate.set(c.date, (byDate.get(c.date) || 0) + c.servings);
    }
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, servings]) => ({
        date: date.slice(5),
        fullDate: formatDateIN(date),
        servings,
      }));
  }, [caffeineLogs, startIso, today]);

  // 3. Energy & Stress trend (real check-ins only)
  const wellnessData = useMemo(() => {
    return wellnessCheckIns
      .filter(
        (w) =>
          w.date >= startIso &&
          w.date <= today &&
          (w.mood !== undefined || w.stress !== undefined || w.physicalEnergy !== undefined)
      )
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((w) => ({
        date: w.date.slice(5),
        fullDate: formatDateIN(w.date),
        mood: w.mood ?? null,
        stress: w.stress ?? null,
        energy: w.physicalEnergy ?? null,
      }));
  }, [wellnessCheckIns, startIso, today]);

  // 4. Last 7 days task completion bar chart (applicable tasks only)
  const sevenDayTaskData = useMemo(() => {
    const days: { date: string; label: string; completed: number; pending: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const iso = addDays(today, -i);
      const dayTasks = tasks.filter(
        (t) => t.dueDate === iso && t.status !== 'cancelled' && t.status !== 'skipped'
      );
      days.push({
        date: iso,
        label: iso.slice(5),
        completed: dayTasks.filter((t) => t.status === 'completed').length,
        pending: dayTasks.filter((t) => t.status !== 'completed').length,
      });
    }
    return days;
  }, [tasks, today]);

  // 5. 28-day Habit Consistency Grid (activity present on each day: sleep, wellness, or completed task)
  const consistencyGrid = useMemo(() => {
    const sleepDates = new Set(sleepLogs.map((s) => s.date));
    const wellnessDates = new Set(wellnessCheckIns.map((w) => w.date));
    const taskDates = new Set(
      tasks
        .filter((t) => t.status === 'completed' && t.completedAt)
        .map((t) => (t.completedAt || '').slice(0, 10))
    );
    const cells: { iso: string; count: number }[] = [];
    for (let i = 27; i >= 0; i--) {
      const iso = addDays(today, -i);
      let count = 0;
      if (sleepDates.has(iso)) count += 1;
      if (wellnessDates.has(iso)) count += 1;
      if (taskDates.has(iso)) count += 1;
      cells.push({ iso, count });
    }
    return cells;
  }, [sleepLogs, wellnessCheckIns, tasks, today]);

  // 6. Children's routine consistency (non-punitive)
  const childSummaries = useMemo(() => {
    return childProfiles.map((c) => {
      const records = childRoutines.filter(
        (r) => r.childId === c.id && r.date >= startIso && r.date <= today
      );
      const daysLogged = records.length;
      const totalChecked = records.reduce(
        (sum, r) => sum + (r.completedItems?.length || 0),
        0
      );
      const onTimeDays = records.filter((r) => r.schoolPunctuality === 'on_time').length;
      return {
        child: c,
        daysLogged,
        avgItems: daysLogged > 0 ? Math.round(totalChecked / daysLogged) : null,
        onTimeDays,
      };
    });
  }, [childProfiles, childRoutines, startIso, today]);

  const sleepAvg =
    sleepData.length > 0
      ? (sleepData.reduce((s, x) => s + x.hours, 0) / sleepData.length).toFixed(1)
      : null;

  const caffeineAvg =
    caffeineData.length > 0
      ? (caffeineData.reduce((s, x) => s + x.servings, 0) / caffeineData.length).toFixed(1)
      : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Sleep Duration Trend */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3">
        <div>
          <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
            Sleep Duration Trend (Hours)
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Recorded nights only · Unlogged nights are never plotted as zero
          </p>
        </div>
        {sleepData.length < 2 ? (
          <div className="h-48 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-dashed border-[#E2E8F0] dark:border-slate-800 flex items-center justify-center p-4 text-center">
            <p className="text-xs text-[#64748B] dark:text-slate-400 max-w-xs">
              Log at least 2 nights of sleep within this period to view your real sleep duration trend.
            </p>
          </div>
        ) : (
          <>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sleepData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis unit="h" domain={[0, 12]} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    formatter={(v: unknown) => [`${v} hrs`, 'Sleep']}
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.fullDate || ''
                    }
                  />
                  <Line
                    type="monotone"
                    dataKey="hours"
                    stroke="#6366F1"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#6366F1' }}
                    name="Sleep (hrs)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
              Summary: {sleepData.length} logged nights · Average {sleepAvg} hours per recorded night.
            </p>
          </>
        )}
      </section>

      {/* Caffeine Intake Trend */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3">
        <div>
          <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
            Caffeine Servings Trend
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Daily servings across logged days
          </p>
        </div>
        {caffeineData.length === 0 ? (
          <div className="h-48 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-dashed border-[#E2E8F0] dark:border-slate-800 flex items-center justify-center p-4 text-center">
            <p className="text-xs text-[#64748B] dark:text-slate-400 max-w-xs">
              Log tea, coffee, or other caffeinated drinks to observe your daily intake trend.
            </p>
          </div>
        ) : (
          <>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={caffeineData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    formatter={(v: unknown) => [`${v} servings`, 'Caffeine']}
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.fullDate || ''
                    }
                  />
                  <Bar dataKey="servings" fill="#D97706" radius={[6, 6, 0, 0]} name="Servings" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
              Summary: {caffeineData.length} day{caffeineData.length === 1 ? '' : 's'} with entries · Average {caffeineAvg} servings per logged day.
            </p>
          </>
        )}
      </section>

      {/* Mood, Energy & Stress Trend */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3">
        <div>
          <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
            Mood, Energy &amp; Stress (1–5 Scale)
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Real check-in ratings only
          </p>
        </div>
        {wellnessData.length < 2 ? (
          <div className="h-48 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-dashed border-[#E2E8F0] dark:border-slate-800 flex items-center justify-center p-4 text-center">
            <p className="text-xs text-[#64748B] dark:text-slate-400 max-w-xs">
              Log at least 2 daily mood or stress check-ins in this period to view patterns.
            </p>
          </div>
        ) : (
          <>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={wellnessData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.fullDate || ''
                    }
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line type="monotone" dataKey="mood" stroke="#0D9488" strokeWidth={2} connectNulls name="Mood" />
                  <Line type="monotone" dataKey="energy" stroke="#16A34A" strokeWidth={2} connectNulls name="Energy" />
                  <Line type="monotone" dataKey="stress" stroke="#DB2777" strokeWidth={2} connectNulls name="Stress" />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Summary: {wellnessData.length} check-in days recorded in this window.
            </p>
          </>
        )}
      </section>

      {/* Last 7 Days Task Completion */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3">
        <div>
          <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
            Last 7 Days Task Completion
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Applicable tasks only · Skipped &amp; cancelled excluded
          </p>
        </div>
        {sevenDayTaskData.every((d) => d.completed === 0 && d.pending === 0) ? (
          <div className="h-48 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-dashed border-[#E2E8F0] dark:border-slate-800 flex items-center justify-center p-4 text-center">
            <p className="text-xs text-[#64748B] dark:text-slate-400 max-w-xs">
              No scheduled tasks found in the last 7 days yet.
            </p>
          </div>
        ) : (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sevenDayTaskData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="completed" stackId="a" fill="#0D9488" name="Completed" radius={[0, 0, 0, 0]} />
                <Bar dataKey="pending" stackId="a" fill="#CBD5E1" name="Pending" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* 28-Day Gentle Consistency Heatmap */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3">
        <div>
          <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
            28-Day Check-In Consistency
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Shows days where you recorded sleep, a wellness check-in, or completed a task
          </p>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {consistencyGrid.map((cell) => (
            <div
              key={cell.iso}
              title={`${formatDateIN(cell.iso)}: ${cell.count} check-in area${cell.count === 1 ? '' : 's'}`}
              className={`h-8 rounded-lg flex items-center justify-center text-[10px] font-medium tabular-nums ${
                cell.count === 0
                  ? 'bg-[#F1F5F9] dark:bg-slate-800 text-[#94A3B8]'
                  : cell.count === 1
                    ? 'bg-[#CCFBF1] dark:bg-teal-950 text-[#0D766E] dark:text-teal-300'
                    : cell.count === 2
                      ? 'bg-[#5EEAD4] dark:bg-teal-800 text-[#115E59] dark:text-teal-100'
                      : 'bg-[#0D9488] text-white'
              }`}
            >
              {cell.iso.slice(8)}
            </div>
          ))}
        </div>
        <p className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
          Active check-in days in last 28 days:{' '}
          {consistencyGrid.filter((c) => c.count > 0).length} / 28
        </p>
      </section>

      {/* Children's Routine Consistency (Non-punitive) */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3">
        <div>
          <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
            Children&apos;s Routine Summary
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Calm tracking per child · No scores or comparisons
          </p>
        </div>
        {childSummaries.length === 0 ? (
          <p className="text-xs text-[#64748B] dark:text-slate-400 py-4">
            Add child profiles in Life Areas to track daily routines separately for each child.
          </p>
        ) : (
          <div className="space-y-2.5">
            {childSummaries.map(({ child, daysLogged, avgItems, onTimeDays }) => (
              <div
                key={child.id}
                className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 p-3.5"
              >
                <p className="text-sm font-semibold text-[#334155] dark:text-slate-100">
                  {child.name}
                </p>
                {daysLogged === 0 ? (
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                    No routine days logged in this period yet.
                  </p>
                ) : (
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 tabular-nums">
                    {daysLogged} logged day{daysLogged === 1 ? '' : 's'} · Avg {avgItems} routine steps/day · {onTimeDays} calm on-time school morning{onTimeDays === 1 ? '' : 's'}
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

export default ProgressCharts;
