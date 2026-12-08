import React, { useMemo, useState } from 'react';
import { Moon, Plus, Trash2 } from 'lucide-react';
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
import { BottomSheet } from '../common/BottomSheet';

export const SleepModule: React.FC<{
  onOpenQuickAdd: (
    action: QuickAddActionType,
    linkedContext?: {
      module?: string;
      linkedEntityType?: string;
      linkedEntityId?: string;
      linkedEntityTitle?: string;
    }
  ) => void;
}> = () => {
  const { profile, childProfiles, sleepLogs, addSleepLog, deleteSleepLog, saveProfilePatch } =
    useAppData();

  const [subjectFilter, setSubjectFilter] = useState('self');
  const [logOpen, setLogOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);

  const [date, setDate] = useState(toISODate());
  const [sleepStart, setSleepStart] = useState(profile?.currentSleepBedtime || '23:00');
  const [wakeUp, setWakeUp] = useState('07:00');
  const [sleepQuality, setSleepQuality] = useState(4);
  const [saving, setSaving] = useState(false);

  const filteredLogs = useMemo(
    () => sleepLogs.filter((s) => s.subjectId === subjectFilter),
    [sleepLogs, subjectFilter]
  );

  const avgDuration = useMemo(() => {
    const recent = filteredLogs.slice(0, 7);
    if (!recent.length) return null;
    return Math.round(recent.reduce((s, x) => s + x.durationMinutes, 0) / recent.length);
  }, [filteredLogs]);

  const durationPreview = calculateSleepDurationMinutes(sleepStart, wakeUp);
  const gradualPlan = buildGradualBedtimePlan(
    profile?.currentSleepBedtime || '23:30',
    profile?.targetSleepBedtime || '22:30',
    15
  );

  const handleSave = async (e: React.FormEvent) => {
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
        durationMinutes: durationPreview,
        sleepQuality,
      });
      setLogOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-3xl">🌙</span>
          <div>
            <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">Sleep</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Rest gently, shift gradually
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setLogOpen(true)}
          className="min-h-[44px] px-4 rounded-2xl bg-[#0D9488] text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Log sleep
        </button>
      </div>

      {/* Person Switcher (if children exist) */}
      {childProfiles.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubjectFilter('self')}
            className={`min-h-[40px] px-4 rounded-2xl text-xs font-semibold ${
              subjectFilter === 'self'
                ? 'bg-[#14B8A6] text-white'
                : 'bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] text-slate-600 dark:text-slate-300'
            }`}
          >
            Me
          </button>
          {childProfiles.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSubjectFilter(c.id)}
              className={`min-h-[40px] px-4 rounded-2xl text-xs font-semibold ${
                subjectFilter === c.id
                  ? 'bg-[#14B8A6] text-white'
                  : 'bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] text-slate-600 dark:text-slate-300'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {/* 2 Clean Stat Tiles */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">7-night average</p>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 tabular-nums">
            {avgDuration !== null ? formatDurationMinutes(avgDuration) : '—'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPlanOpen(true)}
          className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4 text-left space-y-1 hover:border-teal-400/60"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">Goal bedtime</p>
          <p className="text-2xl font-bold text-indigo-500 dark:text-indigo-400 tabular-nums">
            {formatTime12h(profile?.targetSleepBedtime || '22:30')}
          </p>
        </button>
      </div>

      {/* Recent Nights */}
      <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          Recent nights
        </h2>
        {filteredLogs.length === 0 ? (
          <div className="py-6 text-center space-y-1.5">
            <Moon className="w-6 h-6 text-indigo-400 mx-auto" />
            <p className="text-sm text-slate-500">No nights logged yet</p>
          </div>
        ) : (
          <div className="divide-y divide-[#E5ECEA] dark:divide-white/[0.06]">
            {filteredLogs.slice(0, 10).map((log) => (
              <div key={log.id} className="py-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
                    {formatDurationMinutes(log.durationMinutes)}
                    {log.sleepQuality ? ` · ${'⭐'.repeat(Math.min(5, log.sleepQuality))}` : ''}
                  </p>
                  <p className="text-xs text-slate-400 tabular-nums mt-0.5">
                    {formatDateIN(log.date)} · {formatTime12h(log.sleepStart)} → {formatTime12h(log.wakeUp)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteSleepLog(log.id)}
                  aria-label="Delete sleep log"
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Log Sleep Bottom Sheet */}
      <BottomSheet open={logOpen} onClose={() => setLogOpen(false)} title="🌙 Log sleep">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Wake-up date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-2xl border border-[#E5ECEA] dark:border-white/10 bg-[#F8FAF9] dark:bg-white/[0.03] text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Bedtime</label>
              <input
                type="time"
                value={sleepStart}
                onChange={(e) => setSleepStart(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-2xl border border-[#E5ECEA] dark:border-white/10 bg-[#F8FAF9] dark:bg-white/[0.03] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Wake-up</label>
              <input
                type="time"
                value={wakeUp}
                onChange={(e) => setWakeUp(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-2xl border border-[#E5ECEA] dark:border-white/10 bg-[#F8FAF9] dark:bg-white/[0.03] text-sm"
              />
            </div>
          </div>

          <p className="text-center text-sm font-semibold text-indigo-500 dark:text-indigo-400 tabular-nums">
            Duration: {formatDurationMinutes(durationPreview)}
          </p>

          <div>
            <label className="block text-xs text-slate-500 mb-2">How rested did you feel?</label>
            <div className="grid grid-cols-5 gap-2">
              {[
                { v: 1, e: '😣' },
                { v: 2, e: '😕' },
                { v: 3, e: '😐' },
                { v: 4, e: '🙂' },
                { v: 5, e: '😌' },
              ].map((opt) => (
                <button
                  key={opt.v}
                  type="button"
                  onClick={() => setSleepQuality(opt.v)}
                  className={`min-h-[46px] rounded-2xl border text-lg ${
                    sleepQuality === opt.v
                      ? 'bg-[#E8F6F3] dark:bg-teal-500/20 border-[#14B8A6]'
                      : 'border-[#E5ECEA] dark:border-white/10'
                  }`}
                >
                  {opt.e}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] rounded-2xl bg-[#0D9488] text-white text-sm font-semibold"
          >
            {saving ? 'Saving…' : 'Save sleep'}
          </button>
        </form>
      </BottomSheet>

      {/* Gradual Bedtime Shift Sheet */}
      <BottomSheet open={planOpen} onClose={() => setPlanOpen(false)} title="✨ Gentle Bedtime Goal">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Current bedtime</label>
              <input
                type="time"
                value={profile?.currentSleepBedtime || '23:30'}
                onChange={(e) => saveProfilePatch({ currentSleepBedtime: e.target.value })}
                className="w-full min-h-[46px] px-3 rounded-2xl border border-[#E5ECEA] dark:border-white/10 bg-[#F8FAF9] dark:bg-white/[0.03] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Goal bedtime</label>
              <input
                type="time"
                value={profile?.targetSleepBedtime || '22:30'}
                onChange={(e) => saveProfilePatch({ targetSleepBedtime: e.target.value })}
                className="w-full min-h-[46px] px-3 rounded-2xl border border-[#E5ECEA] dark:border-white/10 bg-[#F8FAF9] dark:bg-white/[0.03] text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-500">15-min weekly steps</p>
            <div className="flex flex-wrap gap-2">
              {gradualPlan.map((step) => (
                <div
                  key={step.week}
                  className="px-3 py-2 rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.05] text-xs font-medium tabular-nums"
                >
                  W{step.week}: {formatTime12h(step.suggestedBedtime)}
                </div>
              ))}
            </div>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};
