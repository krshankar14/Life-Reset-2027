import React, { useMemo, useState } from 'react';
import { Bell, FileText, Moon, Plus, Trash2 } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import {
  buildGradualBedtimePlan,
  calculateSleepDurationMinutes,
  formatDateIN,
  formatDurationMinutes,
  formatTime12h,
  toISODate,
} from '../../lib/utils';
import type { QuickAddActionType } from '../../types/models';

export const SleepModule: React.FC<{
  onOpenQuickAdd: (
    action: QuickAddActionType,
    linkedContext?: { module?: string; linkedEntityType?: string; linkedEntityId?: string; linkedEntityTitle?: string }
  ) => void;
}> = ({ onOpenQuickAdd }) => {
  const { profile, childProfiles, sleepLogs, addSleepLog, deleteSleepLog, saveProfilePatch } =
    useAppData();

  const [subjectFilter, setSubjectFilter] = useState('self');
  const [date, setDate] = useState(toISODate());
  const [sleepStart, setSleepStart] = useState(profile?.currentSleepBedtime || '23:30');
  const [wakeUp, setWakeUp] = useState('07:00');
  const [awakenings, setAwakenings] = useState('0');
  const [napMinutes, setNapMinutes] = useState('0');
  const [quality, setQuality] = useState(3);
  const [morningEnergy, setMorningEnergy] = useState(3);
  const [screenObs, setScreenObs] = useState('');
  const [routineDone, setRoutineDone] = useState(false);
  const [saving, setSaving] = useState(false);

  // Gradual bedtime planner
  const [currentBed, setCurrentBed] = useState(profile?.currentSleepBedtime || '01:00');
  const [targetBed, setTargetBed] = useState(profile?.targetSleepBedtime || '22:30');
  const [stepMins, setStepMins] = useState(15);

  const filteredLogs = useMemo(
    () => sleepLogs.filter((s) => s.subjectId === subjectFilter),
    [sleepLogs, subjectFilter]
  );

  const recent7 = filteredLogs.slice(0, 7);
  const avgDuration = useMemo(() => {
    if (!recent7.length) return null;
    return Math.round(recent7.reduce((s, l) => s + l.durationMinutes, 0) / recent7.length);
  }, [recent7]);

  const previewDuration = calculateSleepDurationMinutes(sleepStart, wakeUp);
  const bedtimePlan = useMemo(
    () => buildGradualBedtimePlan(currentBed, targetBed, stepMins),
    [currentBed, targetBed, stepMins]
  );

  const handleLogSleep = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const subjectName =
        subjectFilter === 'self'
          ? profile?.preferredName || 'Me'
          : childProfiles.find((c) => c.id === subjectFilter)?.name || 'Child';
      await addSleepLog({
        subjectId: subjectFilter,
        subjectName,
        date,
        sleepStart,
        wakeUp,
        durationMinutes: previewDuration,
        nightAwakenings: Number(awakenings) || 0,
        afternoonNapMinutes: Number(napMinutes) || 0,
        sleepQuality: quality,
        morningEnergy,
        screenTimeBeforeBed: screenObs.trim().slice(0, 120) || undefined,
        bedtimeRoutineDone: routineDone,
      });
      setScreenObs('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#334155] dark:text-slate-100">
            Sleep Management
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Individual profiles for you and each child. Accurate across-midnight sleep tracking.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenQuickAdd('note', { module: 'Sleep', linkedEntityTitle: 'Sleep Management' })}
            className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
          >
            <FileText className="w-4 h-4" /> Note
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickAdd('reminder', { module: 'Sleep', linkedEntityTitle: 'Bedtime wind-down' })}
            className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Bell className="w-4 h-4" /> Bedtime reminder
          </button>
        </div>
      </div>

      {/* Profile switcher */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubjectFilter('self')}
          className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold border ${
            subjectFilter === 'self'
              ? 'bg-[#EAF5F2] dark:bg-teal-950/60 border-[#0D9488] text-[#0D766E] dark:text-teal-300'
              : 'bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-800 text-[#334155] dark:text-slate-300'
          }`}
        >
          {profile?.preferredName || 'Me'}
        </button>
        {childProfiles.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setSubjectFilter(c.id)}
            className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold border ${
              subjectFilter === c.id
                ? 'bg-[#EAF5F2] dark:bg-teal-950/60 border-[#0D9488] text-[#0D766E] dark:text-teal-300'
                : 'bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-800 text-[#334155] dark:text-slate-300'
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {subjectFilter !== 'self' && (
        <p className="text-xs text-[#0D766E] dark:text-teal-300 bg-[#EAF5F2]/70 dark:bg-teal-950/40 rounded-xl px-4 py-2.5">
          Children’s sleep principle: Always protect adequate total sleep duration. Never shorten a child’s total sleep merely to achieve earlier waking.
        </p>
      )}

      {/* Key metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4">
          <p className="text-xs text-[#64748B]">Latest duration</p>
          <p className="text-2xl font-bold tabular-nums text-[#6366F1] mt-1">
            {filteredLogs[0] ? formatDurationMinutes(filteredLogs[0].durationMinutes) : '—'}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4">
          <p className="text-xs text-[#64748B]">7-entry average</p>
          <p className="text-2xl font-bold tabular-nums text-[#334155] dark:text-slate-100 mt-1">
            {avgDuration !== null ? formatDurationMinutes(avgDuration) : '—'}
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4">
          <p className="text-xs text-[#64748B]">Target bedtime</p>
          <p className="text-2xl font-bold tabular-nums text-[#0D766E] dark:text-teal-400 mt-1">
            {formatTime12h(
              subjectFilter === 'self'
                ? profile?.targetSleepBedtime || '22:30'
                : childProfiles.find((c) => c.id === subjectFilter)?.targetBedtime || '21:00'
            )}
          </p>
        </div>
      </div>

      {/* Add Sleep Record Form */}
      <form
        onSubmit={handleLogSleep}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4"
      >
        <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100 inline-flex items-center gap-2">
          <Moon className="w-4 h-4 text-[#6366F1]" /> Record sleep
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1">Wake-up date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            />
          </div>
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
              value={wakeUp}
              onChange={(e) => setWakeUp(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            />
          </div>
        </div>

        <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 px-4 py-2.5 flex items-center justify-between text-xs">
          <span className="text-indigo-900 dark:text-indigo-200">
            Total night sleep ({formatTime12h(sleepStart)} → {formatTime12h(wakeUp)})
          </span>
          <span className="text-base font-bold tabular-nums text-[#6366F1]">
            {formatDurationMinutes(previewDuration)}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs text-[#64748B] mb-1">Night awakenings</label>
            <input
              type="number"
              min={0}
              max={20}
              value={awakenings}
              onChange={(e) => setAwakenings(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#64748B] mb-1">Nap (min)</label>
            <input
              type="number"
              min={0}
              max={300}
              value={napMinutes}
              onChange={(e) => setNapMinutes(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#64748B] mb-1">Quality ({quality}/5)</label>
            <input
              type="range"
              min={1}
              max={5}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full accent-[#6366F1] mt-2"
            />
          </div>
          <div>
            <label className="block text-xs text-[#64748B] mb-1">Morning energy ({morningEnergy}/5)</label>
            <input
              type="range"
              min={1}
              max={5}
              value={morningEnergy}
              onChange={(e) => setMorningEnergy(Number(e.target.value))}
              className="w-full accent-[#0D9488] mt-2"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
          <input
            type="text"
            value={screenObs}
            onChange={(e) => setScreenObs(e.target.value)}
            placeholder="Screen-time observation before bed (optional)"
            className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={routineDone}
              onChange={(e) => setRoutineDone(e.target.checked)}
              className="h-4 w-4 accent-[#0D9488]"
            />
            <span>Bedtime wind-down routine completed</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> {saving ? 'Saving...' : 'Save sleep record'}
        </button>
      </form>

      {/* Gradual Bedtime Adjustment Planner */}
      {subjectFilter === 'self' && (
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
                Gradual bedtime adjustment planner
              </h2>
              <p className="text-xs text-[#64748B]">
                Shift your bedtime gently in 15–30 minute weekly steps instead of forcing abrupt changes.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                saveProfilePatch({
                  currentSleepBedtime: currentBed,
                  targetSleepBedtime: targetBed,
                  sleepAdjustmentPace: `${stepMins} min earlier per week`,
                })
              }
              className="min-h-[40px] px-3 rounded-xl bg-[#EAF5F2] dark:bg-teal-950/60 text-[#0D766E] dark:text-teal-300 text-xs font-semibold"
            >
              Save targets
            </button>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#64748B] mb-1">Current bedtime</label>
              <input
                type="time"
                value={currentBed}
                onChange={(e) => setCurrentBed(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#64748B] mb-1">Target bedtime</label>
              <input
                type="time"
                value={targetBed}
                onChange={(e) => setTargetBed(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#64748B] mb-1">Weekly pace</label>
              <select
                value={stepMins}
                onChange={(e) => setStepMins(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-sm"
              >
                <option value={15}>15 min / wk</option>
                <option value={20}>20 min / wk</option>
                <option value={30}>30 min / wk</option>
              </select>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {bedtimePlan.map((step) => (
              <div
                key={step.week}
                className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 px-3 py-2 text-xs"
              >
                <span className="text-[#64748B]">Week {step.week}: </span>
                <span className="font-semibold tabular-nums text-[#334155] dark:text-slate-100">
                  {formatTime12h(step.suggestedBedtime)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* History */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3">
        <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">Sleep history</h2>
        {filteredLogs.length === 0 ? (
          <p className="text-sm text-[#64748B] py-4 text-center">
            No sleep records yet. Add your first sleep record above.
          </p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {filteredLogs.slice(0, 20).map((log) => (
              <div key={log.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#334155] dark:text-slate-100 tabular-nums">
                    {formatDateIN(log.date)} · {formatDurationMinutes(log.durationMinutes)}
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    {formatTime12h(log.sleepStart)} – {formatTime12h(log.wakeUp)}
                    {log.sleepQuality ? ` · Quality ${log.sleepQuality}/5` : ''}
                    {log.nightAwakenings ? ` · ${log.nightAwakenings} awakenings` : ''}
                    {log.afternoonNapMinutes ? ` · Nap ${log.afternoonNapMinutes}m` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteSleepLog(log.id)}
                  aria-label="Delete sleep log"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#64748B] hover:text-[#DC2626]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
