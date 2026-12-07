import React, { useMemo, useState } from 'react';
import { Bell, FileText, Flower2, Lock, Plus, Trash2 } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { MENSTRUAL_SYMPTOM_OPTIONS } from '../../lib/templates';
import { analyzeMenstrualCycles, formatDateIN, toISODate } from '../../lib/utils';
import type { FlowIntensity, QuickAddActionType } from '../../types/models';

export const MenstrualModule: React.FC<{
  onOpenQuickAdd: (
    action: QuickAddActionType,
    linkedContext?: { module?: string; linkedEntityType?: string; linkedEntityId?: string; linkedEntityTitle?: string }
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
    } finally {
      setSaving(false);
    }
  };

  const toggleCycleAwareConsent = async () => {
    const next = !profile?.cycleAwarePlanningConsent;
    await saveProfilePatch({ cycleAwarePlanningConsent: next });
    showToast({
      text: next
        ? 'Cycle-aware planning enabled for your daily coach guidance.'
        : 'Cycle-aware planning turned off.',
      tone: 'info',
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#334155] dark:text-slate-100">
            Period & Menstrual Health
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400 inline-flex items-center gap-1.5 mt-0.5">
            <Lock className="w-3.5 h-3.5 text-[#DB2777]" /> Private by default · Isolated strictly to your account
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onOpenQuickAdd('note', { module: 'Menstrual', linkedEntityTitle: 'Menstrual Health' })}
            className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
          >
            <FileText className="w-4 h-4" /> Note
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickAdd('reminder', { module: 'Menstrual', linkedEntityTitle: 'Personal preparation reminder' })}
            className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Bell className="w-4 h-4" /> Private reminder
          </button>
        </div>
      </div>

      {/* Honest Cycle Overview */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 p-3">
            <p className="text-xs text-[#64748B]">Current cycle day</p>
            <p className="text-xl font-bold tabular-nums text-[#DB2777] mt-0.5">
              {summary.currentCycleDay !== null ? `Day ${summary.currentCycleDay}` : '—'}
            </p>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 p-3">
            <p className="text-xs text-[#64748B]">Recorded cycle length</p>
            <p className="text-xl font-bold tabular-nums text-[#334155] dark:text-slate-100 mt-0.5">
              {summary.typicalCycleLength !== null ? `${summary.typicalCycleLength} days` : '—'}
            </p>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 p-3">
            <p className="text-xs text-[#64748B]">Typical duration</p>
            <p className="text-xl font-bold tabular-nums text-[#334155] dark:text-slate-100 mt-0.5">
              {summary.typicalPeriodDuration !== null ? `${summary.typicalPeriodDuration} days` : '—'}
            </p>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 p-3">
            <p className="text-xs text-[#64748B]">Estimated next window</p>
            <p className="text-sm font-bold tabular-nums text-[#334155] dark:text-slate-100 mt-1">
              {summary.estimatedNextRangeStart && summary.estimatedNextRangeEnd
                ? `${formatDateIN(summary.estimatedNextRangeStart)} – ${formatDateIN(summary.estimatedNextRangeEnd)}`
                : 'Insufficient data'}
            </p>
          </div>
        </div>
        <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
          {summary.statusNote}
        </p>

        {/* Opt-in Cycle-Aware Planning */}
        <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(profile?.cycleAwarePlanningConsent)}
            onChange={toggleCycleAwareConsent}
            className="mt-1 h-4 w-4 accent-[#DB2777]"
          />
          <span className="text-xs text-[#334155] dark:text-slate-300 leading-relaxed">
            <strong>Opt-in cycle-aware planning:</strong> Allow your recorded period status and symptoms to gently inform daily workload, rest, hydration, and movement suggestions inside your private dashboard.
          </span>
        </label>
      </section>

      {/* Log Period & Symptoms */}
      <form
        onSubmit={handleSaveCycle}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4"
      >
        <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100 inline-flex items-center gap-2">
          <Flower2 className="w-4 h-4 text-[#DB2777]" /> Record period or symptoms
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-[#64748B] mb-1">Period start date *</label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#64748B] mb-1">End date (optional)</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#64748B] mb-1">Flow intensity</label>
            <select
              value={flowIntensity}
              onChange={(e) => setFlowIntensity(e.target.value as FlowIntensity)}
              className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            >
              <option value="light">Light</option>
              <option value="medium">Medium</option>
              <option value="heavy">Heavy</option>
              <option value="spotting">Spotting</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#64748B] mb-1.5">Symptoms (select any)</label>
          <div className="flex flex-wrap gap-1.5">
            {MENSTRUAL_SYMPTOM_OPTIONS.map((sym) => {
              const active = selectedSymptoms.includes(sym);
              return (
                <button
                  key={sym}
                  type="button"
                  onClick={() => toggleSymptom(sym)}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-medium border ${
                    active
                      ? 'bg-pink-50 dark:bg-pink-950/40 border-[#DB2777] text-[#DB2777] dark:text-pink-300'
                      : 'border-[#E2E8F0] dark:border-slate-700 text-[#334155] dark:text-slate-300'
                  }`}
                >
                  {sym}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={customSymptom}
            onChange={(e) => setCustomSymptom(e.target.value)}
            placeholder="Custom symptom (optional)"
            className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
          />
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#64748B]">Symptom intensity</span>
              <span className="font-semibold tabular-nums">{symptomIntensity}/5</span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              value={symptomIntensity}
              onChange={(e) => setSymptomIntensity(Number(e.target.value))}
              className="w-full accent-[#DB2777]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={irregularObs}
            onChange={(e) => setIrregularObs(e.target.value)}
            placeholder="Irregular / late / missed period observation (optional)"
            className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={spotting}
              onChange={(e) => setSpotting(e.target.checked)}
              className="h-4 w-4 accent-[#DB2777]"
            />
            <span>Spotting noted</span>
          </label>
        </div>

        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Private personal notes or questions for gynaecologist (optional)"
          className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
        />

        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> {saving ? 'Saving...' : 'Save private cycle record'}
        </button>
      </form>

      {/* Cycle History */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3">
        <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">Cycle history</h2>
        {menstrualCycles.length === 0 ? (
          <p className="text-sm text-[#64748B] py-4 text-center">
            Your period history will appear here after logging your first cycle.
          </p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {menstrualCycles.map((c) => (
              <div key={c.id} className="py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#334155] dark:text-slate-100">
                    {formatDateIN(c.startDate)}
                    {c.endDate ? ` – ${formatDateIN(c.endDate)}` : ''} ·{' '}
                    <span className="capitalize text-[#DB2777]">{c.flowIntensity}</span>
                  </p>
                  {c.symptoms && c.symptoms.length > 0 && (
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Symptoms: {c.symptoms.join(', ')}
                    </p>
                  )}
                  {c.notes && (
                    <p className="text-xs text-[#64748B] mt-0.5 italic">{c.notes}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => deleteMenstrualCycle(c.id)}
                  aria-label="Delete cycle record"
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
