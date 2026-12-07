import React, { useMemo, useState } from 'react';
import { Bell, Coffee, FileText, Plus, Trash2 } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { CAFFEINE_FREE_ALTERNATIVES } from '../../lib/templates';
import { formatDateIN, formatTime12h, toHHMM, toISODate } from '../../lib/utils';
import type { BeverageType, QuickAddActionType } from '../../types/models';

export const CaffeineModule: React.FC<{
  onOpenQuickAdd: (
    action: QuickAddActionType,
    linkedContext?: { module?: string; linkedEntityType?: string; linkedEntityId?: string; linkedEntityTitle?: string }
  ) => void;
}> = ({ onOpenQuickAdd }) => {
  const { profile, caffeineLogs, addCaffeineLog, deleteCaffeineLog, saveProfilePatch, showToast } =
    useAppData();

  const today = toISODate();
  const [beverageType, setBeverageType] = useState<BeverageType>('tea');
  const [time, setTime] = useState(toHHMM());
  const [servings, setServings] = useState('1');
  const [servingSize, setServingSize] = useState('1 cup');
  const [caffeineUnknown, setCaffeineUnknown] = useState(true);
  const [estimatedMg, setEstimatedMg] = useState('');
  const [reason, setReason] = useState('');
  const [withdrawal, setWithdrawal] = useState('');
  const [saving, setSaving] = useState(false);

  const [cutoffTime, setCutoffTime] = useState(profile?.caffeineCutoffTime || '15:00');
  const [dailyTarget, setDailyTarget] = useState(String(profile?.caffeineDailyTarget ?? 2));

  const todayLogs = useMemo(() => caffeineLogs.filter((c) => c.date === today), [caffeineLogs, today]);
  const todayServings = todayLogs.reduce((sum, c) => sum + c.servings, 0);
  const knownMgEntries = todayLogs.filter((c) => !c.caffeineUnknown && c.estimatedMg !== undefined);
  const knownMgTotal = knownMgEntries.reduce((sum, c) => sum + (c.estimatedMg || 0), 0);
  const hasUnknownToday = todayLogs.some((c) => c.caffeineUnknown);

  const afterCutoffCount = todayLogs.filter((c) => c.time > cutoffTime).length;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addCaffeineLog({
        date: today,
        time,
        beverageType,
        servingSize: servingSize.trim().slice(0, 64) || undefined,
        servings: Math.max(0.5, Number(servings) || 1),
        caffeineUnknown,
        estimatedMg: !caffeineUnknown && estimatedMg ? Number(estimatedMg) : undefined,
        reason: reason.trim().slice(0, 160) || undefined,
        withdrawalSymptoms: withdrawal.trim().slice(0, 300) || undefined,
      });
      setReason('');
      setWithdrawal('');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTargets = async () => {
    await saveProfilePatch({
      caffeineCutoffTime: cutoffTime,
      caffeineDailyTarget: Number(dailyTarget) || 2,
    });
    showToast({ text: 'Gradual caffeine reduction targets saved.', tone: 'success' });
  };

  const labels: Record<BeverageType, string> = {
    tea: 'Tea / Chai',
    coffee: 'Coffee',
    green_tea: 'Green tea',
    energy_drink: 'Energy drink',
    other: 'Other',
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#334155] dark:text-slate-100">
            Caffeine Management
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Gentle, gradual reduction—never abrupt cessation. Unknown mg amounts are supported honestly.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onOpenQuickAdd('note', { module: 'Caffeine', linkedEntityTitle: 'Caffeine Management' })}
            className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
          >
            <FileText className="w-4 h-4" /> Note
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickAdd('reminder', { module: 'Caffeine', linkedEntityTitle: `Caffeine cutoff (${formatTime12h(cutoffTime)})` })}
            className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Bell className="w-4 h-4" /> Cutoff reminder
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4">
          <p className="text-xs text-[#64748B]">Today’s servings</p>
          <p className="text-2xl font-bold tabular-nums text-[#D97706] mt-1">{todayServings}</p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4">
          <p className="text-xs text-[#64748B]">Known caffeine</p>
          <p className="text-2xl font-bold tabular-nums text-[#334155] dark:text-slate-100 mt-1">
            {knownMgEntries.length > 0 ? `${knownMgTotal} mg` : '—'}
          </p>
          {hasUnknownToday && (
            <p className="text-[11px] text-[#64748B]">+ unknown entry</p>
          )}
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4">
          <p className="text-xs text-[#64748B]">After cutoff</p>
          <p className="text-2xl font-bold tabular-nums text-[#334155] dark:text-slate-100 mt-1">
            {afterCutoffCount}
          </p>
          <p className="text-[11px] text-[#64748B]">Cutoff {formatTime12h(cutoffTime)}</p>
        </div>
      </div>

      {/* Quick Add Caffeine Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4"
      >
        <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100 inline-flex items-center gap-2">
          <Coffee className="w-4 h-4 text-[#D97706]" /> Log beverage
        </h2>

        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {(Object.entries(labels) as [BeverageType, string][]).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setBeverageType(val)}
              className={`min-h-[44px] px-2 rounded-xl text-xs font-semibold border ${
                beverageType === val
                  ? 'bg-[#EAF5F2] dark:bg-teal-950/60 border-[#0D9488] text-[#0D766E] dark:text-teal-300'
                  : 'border-[#E2E8F0] dark:border-slate-700 text-[#334155] dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-[#64748B] mb-1">Time</label>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#64748B] mb-1">Servings</label>
            <input
              type="number"
              step="0.5"
              min={0.5}
              max={10}
              value={servings}
              onChange={(e) => setServings(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#64748B] mb-1">Size</label>
            <input
              type="text"
              value={servingSize}
              onChange={(e) => setServingSize(e.target.value)}
              placeholder="1 cup"
              className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-sm"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={caffeineUnknown}
            onChange={(e) => setCaffeineUnknown(e.target.checked)}
            className="h-4 w-4 accent-[#0D9488]"
          />
          <span>Exact caffeine mg unknown (record servings only)</span>
        </label>

        {!caffeineUnknown && (
          <div>
            <label className="block text-xs text-[#64748B] mb-1">Estimated caffeine (mg)</label>
            <input
              type="number"
              min={0}
              max={1000}
              value={estimatedMg}
              onChange={(e) => setEstimatedMg(e.target.value)}
              placeholder="e.g., 50"
              className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (e.g., fatigue, habit, social)"
            className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
          />
          <input
            type="text"
            value={withdrawal}
            onChange={(e) => setWithdrawal(e.target.value)}
            placeholder="Any withdrawal symptoms (e.g., mild headache)"
            className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> {saving ? 'Saving...' : 'Save caffeine entry'}
        </button>
      </form>

      {/* Gradual Reduction Plan & Alternatives */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3">
          <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
            Gradual reduction targets
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#64748B] mb-1">Cutoff time</label>
              <input
                type="time"
                value={cutoffTime}
                onChange={(e) => setCutoffTime(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#64748B] mb-1">Target daily cups</label>
              <input
                type="number"
                min={0}
                max={12}
                value={dailyTarget}
                onChange={(e) => setDailyTarget(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            </div>
          </div>
          <p className="text-xs text-[#64748B] leading-relaxed">
            Example pace: reduce by half a cup per week or swap only your latest evening cup first.
          </p>
          <button
            type="button"
            onClick={handleSaveTargets}
            className="min-h-[40px] px-4 rounded-xl bg-[#EAF5F2] dark:bg-teal-950/60 text-[#0D766E] dark:text-teal-300 text-xs font-semibold"
          >
            Save targets
          </button>
        </section>

        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-2.5">
          <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
            Caffeine-free alternatives
          </h2>
          <ul className="space-y-1.5 text-sm text-[#334155] dark:text-slate-300 list-disc list-inside">
            {CAFFEINE_FREE_ALTERNATIVES.map((alt) => (
              <li key={alt}>{alt}</li>
            ))}
          </ul>
        </section>
      </div>

      {/* History */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3">
        <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">Recent entries</h2>
        {caffeineLogs.length === 0 ? (
          <p className="text-sm text-[#64748B] text-center py-4">
            No caffeine entries yet. Log your first cup above to establish an honest baseline.
          </p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {caffeineLogs.slice(0, 25).map((log) => (
              <div key={log.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#334155] dark:text-slate-100">
                    {labels[log.beverageType]} · {log.servings}{' '}
                    {log.servings === 1 ? 'serving' : 'servings'}
                    {log.caffeineUnknown
                      ? ' · mg unknown'
                      : log.estimatedMg !== undefined
                        ? ` · ~${log.estimatedMg} mg`
                        : ''}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {formatDateIN(log.date)} at {formatTime12h(log.time)}
                    {log.reason ? ` · ${log.reason}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCaffeineLog(log.id)}
                  aria-label="Delete caffeine log"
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
