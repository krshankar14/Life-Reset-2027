import React, { useMemo, useState } from 'react';
import { Bell, FileText, Lock, Plus, Trash2 } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { MENSTRUAL_SYMPTOM_OPTIONS } from '../../lib/templates';
import { analyzeMenstrualCycles, formatDateIN, toISODate } from '../../lib/utils';
import { BottomSheet } from '../common/BottomSheet';
import type { FlowIntensity, QuickAddActionType } from '../../types/models';

export const MenstrualModule: React.FC<{
  onOpenQuickAdd: (
    action: QuickAddActionType,
    linkedContext?: {
      module?: string;
      linkedEntityType?: string;
      linkedEntityId?: string;
      linkedEntityTitle?: string;
    }
  ) => void;
}> = ({ onOpenQuickAdd }) => {
  const {
    profile,
    menstrualCycles,
    addMenstrualCycle,
    deleteMenstrualCycle,
    saveProfilePatch,
    showToast,
  } = useAppData();

  const today = toISODate();
  const [logOpen, setLogOpen] = useState(false);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState('');
  const [flowIntensity, setFlowIntensity] = useState<FlowIntensity>('medium');
  const [spotting, setSpotting] = useState(false);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [customSymptom, setCustomSymptom] = useState('');
  const [symptomIntensity, setSymptomIntensity] = useState(3);
  const [irregularObs, setIrregularObs] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const summary = useMemo(
    () => analyzeMenstrualCycles(menstrualCycles, today),
    [menstrualCycles, today]
  );

  const toggleSymptom = (sym: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]
    );
  };

  const handleSaveCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const symptoms = [...selectedSymptoms];
      if (customSymptom.trim()) symptoms.push(customSymptom.trim().slice(0, 60));
      await addMenstrualCycle({
        startDate,
        endDate: endDate || undefined,
        flowIntensity,
        spotting,
        symptoms: symptoms.slice(0, 20),
        symptomIntensity,
        irregularObservation: irregularObs.trim().slice(0, 400) || undefined,
        notes: notes.trim().slice(0, 1500) || undefined,
        privateOnly: true,
      });
      setEndDate('');
      setSelectedSymptoms([]);
      setCustomSymptom('');
      setIrregularObs('');
      setNotes('');
      setLogOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const toggleCycleAwareConsent = async () => {
    const next = !profile?.cycleAwarePlanningConsent;
    await saveProfilePatch({ cycleAwarePlanningConsent: next });
    showToast({
      text: next ? 'Cycle-aware gentle pacing enabled.' : 'Cycle-aware pacing paused.',
      tone: 'info',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1E293B] dark:text-slate-100">🌸 My Health</h1>
          <p className="text-xs text-[#64748B] dark:text-slate-400 inline-flex items-center gap-1 mt-0.5">
            <Lock className="w-3 h-3 text-rose-400" /> Private · On this device only
          </p>
        </div>
        <button
          type="button"
          onClick={() => setLogOpen(true)}
          className="min-h-[42px] px-4 rounded-2xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4" /> Log period
        </button>
      </div>

      {/* Clean 2x2 Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4">
          <p className="text-[11px] text-[#64748B] dark:text-slate-400">Cycle day</p>
          <p className="text-xl font-bold tabular-nums text-rose-500 dark:text-rose-400 mt-1">
            {summary.currentCycleDay !== null ? `Day ${summary.currentCycleDay}` : '—'}
          </p>
        </div>
        <div className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4">
          <p className="text-[11px] text-[#64748B] dark:text-slate-400">Cycle length</p>
          <p className="text-xl font-bold tabular-nums text-[#1E293B] dark:text-slate-100 mt-1">
            {summary.typicalCycleLength !== null ? `${summary.typicalCycleLength}d` : '—'}
          </p>
        </div>
        <div className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4">
          <p className="text-[11px] text-[#64748B] dark:text-slate-400">Duration</p>
          <p className="text-xl font-bold tabular-nums text-[#1E293B] dark:text-slate-100 mt-1">
            {summary.typicalPeriodDuration !== null ? `${summary.typicalPeriodDuration}d` : '—'}
          </p>
        </div>
        <div className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4">
          <p className="text-[11px] text-[#64748B] dark:text-slate-400">Next window</p>
          <p className="text-xs font-semibold tabular-nums text-[#1E293B] dark:text-slate-100 mt-2">
            {summary.estimatedNextRangeStart && summary.estimatedNextRangeEnd
              ? `${formatDateIN(summary.estimatedNextRangeStart)} – ${formatDateIN(summary.estimatedNextRangeEnd)}`
              : 'Log 2+ cycles'}
          </p>
        </div>
      </div>

      {/* Gentle Opt-in Toggle + Quick Actions */}
      <div className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4 space-y-3">
        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <div>
            <p className="text-sm font-medium text-[#1E293B] dark:text-slate-100">
              Cycle-aware gentle pacing
            </p>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Lighter suggestions in Life Coach during period days
            </p>
          </div>
          <input
            type="checkbox"
            checked={Boolean(profile?.cycleAwarePlanningConsent)}
            onChange={toggleCycleAwareConsent}
            className="w-5 h-5 accent-rose-500 shrink-0"
          />
        </label>

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={() =>
              onOpenQuickAdd('note', { module: 'Health', linkedEntityTitle: 'Health Note' })
            }
            className="flex-1 min-h-[40px] rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.05] text-xs font-medium text-[#1E293B] dark:text-slate-200 inline-flex items-center justify-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5 text-rose-400" /> Doctor note
          </button>
          <button
            type="button"
            onClick={() =>
              onOpenQuickAdd('reminder', {
                module: 'Health',
                linkedEntityTitle: 'Private health reminder',
              })
            }
            className="flex-1 min-h-[40px] rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.05] text-xs font-medium text-[#1E293B] dark:text-slate-200 inline-flex items-center justify-center gap-1.5"
          >
            <Bell className="w-3.5 h-3.5 text-teal-500" /> Reminder
          </button>
        </div>
      </div>

      {/* Cycle History */}
      <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4 space-y-2.5">
        <h2 className="text-sm font-semibold text-[#1E293B] dark:text-slate-100">History</h2>
        {menstrualCycles.length === 0 ? (
          <p className="text-xs text-[#64748B] dark:text-slate-400 py-6 text-center">
            No cycles logged yet. Tap &ldquo;Log period&rdquo; anytime.
          </p>
        ) : (
          <div className="divide-y divide-[#E5ECEA] dark:divide-white/[0.06]">
            {menstrualCycles.map((c) => (
              <div key={c.id} className="py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#1E293B] dark:text-slate-100">
                    {formatDateIN(c.startDate)}
                    {c.endDate ? ` – ${formatDateIN(c.endDate)}` : ''} ·{' '}
                    <span className="capitalize text-rose-500 dark:text-rose-400">
                      {c.flowIntensity}
                    </span>
                  </p>
                  {c.symptoms && c.symptoms.length > 0 && (
                    <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                      {c.symptoms.join(' · ')}
                    </p>
                  )}
                  {c.notes && (
                    <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 italic">
                      {c.notes}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => deleteMenstrualCycle(c.id)}
                  aria-label="Delete cycle record"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Slide-up Log Period Sheet */}
      <BottomSheet
        open={logOpen}
        onClose={() => setLogOpen(false)}
        title="Log period or symptoms"
        subtitle="Saved privately on this device"
      >
        <form onSubmit={handleSaveCycle} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#64748B] dark:text-slate-400 mb-1">
                Start date
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl border border-[#E5ECEA] dark:border-white/[0.1] bg-[#F4F7F6] dark:bg-[#0D1114] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#64748B] dark:text-slate-400 mb-1">
                End date (optional)
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl border border-[#E5ECEA] dark:border-white/[0.1] bg-[#F4F7F6] dark:bg-[#0D1114] px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#64748B] dark:text-slate-400 mb-1.5">Flow</label>
            <div className="grid grid-cols-4 gap-1.5">
              {(['light', 'medium', 'heavy', 'spotting'] as FlowIntensity[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFlowIntensity(f)}
                  className={`min-h-[40px] rounded-2xl text-xs font-medium capitalize border transition-colors ${
                    flowIntensity === f
                      ? 'bg-rose-500/15 border-rose-400 text-rose-600 dark:text-rose-300'
                      : 'border-[#E5ECEA] dark:border-white/[0.08] text-[#64748B] dark:text-slate-300'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#64748B] dark:text-slate-400 mb-1.5">
              Symptoms
            </label>
            <div className="flex flex-wrap gap-1.5">
              {MENSTRUAL_SYMPTOM_OPTIONS.map((sym) => {
                const active = selectedSymptoms.includes(sym);
                return (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => toggleSymptom(sym)}
                    className={`min-h-[36px] px-3 rounded-2xl text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-rose-500/15 border-rose-400 text-rose-600 dark:text-rose-300'
                        : 'border-[#E5ECEA] dark:border-white/[0.08] text-[#64748B] dark:text-slate-300'
                    }`}
                  >
                    {sym}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#64748B] dark:text-slate-400">Discomfort level</span>
              <span className="font-semibold tabular-nums">{symptomIntensity}/5</span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              value={symptomIntensity}
              onChange={(e) => setSymptomIntensity(Number(e.target.value))}
              className="w-full accent-rose-500"
            />
          </div>

          <input
            type="text"
            value={customSymptom}
            onChange={(e) => setCustomSymptom(e.target.value)}
            placeholder="Other symptom (optional)"
            className="w-full min-h-[44px] rounded-2xl border border-[#E5ECEA] dark:border-white/[0.1] bg-[#F4F7F6] dark:bg-[#0D1114] px-3.5 text-sm"
          />

          <input
            type="text"
            value={irregularObs}
            onChange={(e) => setIrregularObs(e.target.value)}
            placeholder="Irregular / late note (optional)"
            className="w-full min-h-[44px] rounded-2xl border border-[#E5ECEA] dark:border-white/[0.1] bg-[#F4F7F6] dark:bg-[#0D1114] px-3.5 text-sm"
          />

          <label className="flex items-center gap-2 text-xs text-[#64748B] dark:text-slate-300">
            <input
              type="checkbox"
              checked={spotting}
              onChange={(e) => setSpotting(e.target.checked)}
              className="h-4 w-4 accent-rose-500"
            />
            Spotting noted
          </label>

          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Private note (optional)"
            className="w-full rounded-2xl border border-[#E5ECEA] dark:border-white/[0.1] bg-[#F4F7F6] dark:bg-[#0D1114] p-3.5 text-sm"
          />

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[46px] rounded-2xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save record'}
          </button>
        </form>
      </BottomSheet>
    </div>
  );
};
