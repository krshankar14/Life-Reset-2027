import React, { useMemo, useState } from 'react';
import { Coffee, Trash2 } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { CAFFEINE_FREE_ALTERNATIVES } from '../../lib/templates';
import { formatDateIN, formatTime12h, toHHMM, toISODate } from '../../lib/utils';
import type { BeverageType, QuickAddActionType } from '../../types/models';

export const CaffeineModule: React.FC<{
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
  const { profile, caffeineLogs, addCaffeineLog, deleteCaffeineLog, saveProfilePatch } =
    useAppData();

  const today = toISODate();
  const [busy, setBusy] = useState(false);

  const todayLogs = useMemo(
    () => caffeineLogs.filter((c) => c.date === today),
    [caffeineLogs, today]
  );
  const todayTotal = todayLogs.reduce((s, c) => s + c.servings, 0);

  const quickLog = async (beverageType: BeverageType, estimatedMg?: number) => {
    setBusy(true);
    try {
      await addCaffeineLog({
        date: today,
        time: toHHMM(),
        beverageType,
        servings: 1,
        estimatedMg,
        caffeineUnknown: estimatedMg === undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <span className="text-3xl">☕</span>
        <div>
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">Caffeine</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Gentle awareness · Cutoff {formatTime12h(profile?.caffeineCutoffTime || '15:00')}
          </p>
        </div>
      </div>

      {/* Today Counter + 1-Tap Quick Log Buttons */}
      <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-5 space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Today</p>
            <p className="text-3xl font-bold text-slate-800 dark:text-slate-100 tabular-nums mt-0.5">
              {todayTotal}{' '}
              <span className="text-sm font-normal text-slate-400">
                / {profile?.caffeineDailyTarget ?? 2} goal
              </span>
            </p>
          </div>
          <input
            type="time"
            aria-label="Cutoff time"
            value={profile?.caffeineCutoffTime || '15:00'}
            onChange={(e) => saveProfilePatch({ caffeineCutoffTime: e.target.value })}
            className="min-h-[38px] px-2.5 rounded-xl bg-[#F4F7F6] dark:bg-white/[0.05] text-xs font-medium"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => quickLog('tea', 45)}
            className="min-h-[48px] rounded-2xl bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-semibold"
          >
            + 🍵 Chai / Tea
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => quickLog('coffee', 90)}
            className="min-h-[48px] rounded-2xl bg-orange-50 dark:bg-orange-500/15 text-orange-700 dark:text-orange-300 text-xs font-semibold"
          >
            + ☕ Coffee
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => quickLog('green_tea', 30)}
            className="min-h-[48px] rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold"
          >
            + 🍃 Green tea
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => quickLog('other', undefined)}
            className="min-h-[48px] rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 text-xs font-semibold"
          >
            + 🥤 Other
          </button>
        </div>
      </section>

      {/* Calm Swaps */}
      <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          🌿 Soothing caffeine-free swaps
        </h2>
        <div className="flex flex-wrap gap-2">
          {CAFFEINE_FREE_ALTERNATIVES.map((alt) => (
            <span
              key={alt}
              className="px-3 py-1.5 rounded-xl bg-[#F4F7F6] dark:bg-white/[0.05] text-xs text-slate-600 dark:text-slate-300"
            >
              {alt}
            </span>
          ))}
        </div>
      </section>

      {/* Recent Entries */}
      <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          Recent cups
        </h2>
        {caffeineLogs.length === 0 ? (
          <div className="py-5 text-center space-y-1">
            <Coffee className="w-5 h-5 text-amber-400 mx-auto" />
            <p className="text-xs text-slate-400">Tap a button above to log a cup</p>
          </div>
        ) : (
          <div className="divide-y divide-[#E5ECEA] dark:divide-white/[0.06]">
            {caffeineLogs.slice(0, 10).map((c) => (
              <div key={c.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-100 capitalize">
                    {c.beverageType.replace('_', ' ')} · {c.servings} cup
                  </p>
                  <p className="text-xs text-slate-400 tabular-nums">
                    {formatDateIN(c.date)} · {formatTime12h(c.time)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCaffeineLog(c.id)}
                  aria-label="Delete caffeine log"
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-rose-500"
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
