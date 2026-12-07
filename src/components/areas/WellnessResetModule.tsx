import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Footprints,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import {
  DAILY_REFLECTION_PROMPTS,
  PERSONAL_RESET_TEMPLATES,
} from '../../lib/templates';
import { formatDateIN, toISODate } from '../../lib/utils';
import type { QuickAddActionType, WellnessCheckIn } from '../../types/models';

interface WellnessResetModuleProps {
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

export const WellnessResetModule: React.FC<WellnessResetModuleProps> = ({
  onOpenQuickAdd,
}) => {
  const { wellnessCheckIns, upsertTodayWellness, showToast } = useAppData();
  const today = toISODate();
  const todayEntry = wellnessCheckIns.find((w) => w.date === today);

  // Personal reset timer state
  const [selectedTemplateId, setSelectedTemplateId] = useState(
    PERSONAL_RESET_TEMPLATES[0].id
  );
  const selectedTemplate =
    PERSONAL_RESET_TEMPLATES.find((t) => t.id === selectedTemplateId) ||
    PERSONAL_RESET_TEMPLATES[0];

  const [secondsLeft, setSecondsLeft] = useState(
    selectedTemplate.durationMinutes * 60
  );
  const [running, setRunning] = useState(false);

  // Movement & personal time quick inputs
  const [stepsInput, setStepsInput] = useState(
    todayEntry?.movementSteps !== undefined ? String(todayEntry.movementSteps) : ''
  );
  const [moveMinInput, setMoveMinInput] = useState(
    todayEntry?.movementMinutes !== undefined
      ? String(todayEntry.movementMinutes)
      : ''
  );

  // 5 daily reflection answers
  const [reflections, setReflections] = useState<Record<string, string>>({
    reflectionEnergy: todayEntry?.reflectionEnergy || '',
    reflectionStress: todayEntry?.reflectionStress || '',
    reflectionSelfCare: todayEntry?.reflectionSelfCare || '',
    reflectionSimplify: todayEntry?.reflectionSimplify || '',
    reflectionPositive: todayEntry?.reflectionPositive || '',
  });
  const [saving, setSaving] = useState(false);

  // Sync reflections when todayEntry loads
  useEffect(() => {
    if (!todayEntry) return;
    setReflections({
      reflectionEnergy: todayEntry.reflectionEnergy || '',
      reflectionStress: todayEntry.reflectionStress || '',
      reflectionSelfCare: todayEntry.reflectionSelfCare || '',
      reflectionSimplify: todayEntry.reflectionSimplify || '',
      reflectionPositive: todayEntry.reflectionPositive || '',
    });
    if (todayEntry.movementSteps !== undefined) {
      setStepsInput(String(todayEntry.movementSteps));
    }
    if (todayEntry.movementMinutes !== undefined) {
      setMoveMinInput(String(todayEntry.movementMinutes));
    }
  }, [todayEntry?.id]);

  // Reset countdown timer when template changes
  const selectTemplate = (id: string) => {
    const found = PERSONAL_RESET_TEMPLATES.find((t) => t.id === id);
    if (!found) return;
    setRunning(false);
    setSelectedTemplateId(id);
    setSecondsLeft(found.durationMinutes * 60);
  };

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running]);

  // Auto-log completed reset when timer hits 0
  useEffect(() => {
    if (secondsLeft === 0 && !running) {
      const currentMins = todayEntry?.personalWellbeingMinutes || 0;
      upsertTodayWellness({
        personalWellbeingMinutes: currentMins + selectedTemplate.durationMinutes,
      })
        .then(() => {
          showToast({
            text: `Logged ${selectedTemplate.durationMinutes} min of personal reset time. Well done.`,
            tone: 'success',
          });
        })
        .catch(() => {
          // Handled upstream
        });
    }
  }, [secondsLeft, running]);

  const handleLogResetManually = async (minutes: number) => {
    setSaving(true);
    try {
      const currentMins = todayEntry?.personalWellbeingMinutes || 0;
      await upsertTodayWellness({
        personalWellbeingMinutes: currentMins + minutes,
      });
      showToast({
        text: `Added ${minutes} min to today's personal well-being time.`,
        tone: 'success',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await upsertTodayWellness({
        movementSteps: stepsInput ? Number(stepsInput) : undefined,
        movementMinutes: moveMinInput ? Number(moveMinInput) : undefined,
      });
      showToast({ text: 'Daily movement saved.', tone: 'success' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveReflections = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const patch: Partial<WellnessCheckIn> = {
        reflectionEnergy: reflections.reflectionEnergy.trim() || undefined,
        reflectionStress: reflections.reflectionStress.trim() || undefined,
        reflectionSelfCare: reflections.reflectionSelfCare.trim() || undefined,
        reflectionSimplify: reflections.reflectionSimplify.trim() || undefined,
        reflectionPositive: reflections.reflectionPositive.trim() || undefined,
      };
      await upsertTodayWellness(patch);
      showToast({ text: 'Daily reflection saved.', tone: 'success' });
    } finally {
      setSaving(false);
    }
  };

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsDisplay = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#334155] dark:text-slate-100">
            Daily Wellness &amp; Personal Reset
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
            Protected daily recovery time, gentle movement, mood check-ins, and calm reflection.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenQuickAdd('mood')}
          className="min-h-[44px] px-4 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-medium inline-flex items-center gap-1.5"
        >
          <Heart className="w-4 h-4" /> Log mood &amp; stress
        </button>
      </div>

      {/* Today's Wellness Snapshot */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4">
          <p className="text-xs text-[#64748B] dark:text-slate-400">Personal Time Today</p>
          <p className="text-xl font-bold text-[#334155] dark:text-slate-100 mt-1 tabular-nums">
            {todayEntry?.personalWellbeingMinutes !== undefined
              ? `${todayEntry.personalWellbeingMinutes} min`
              : 'Not logged'}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4">
          <p className="text-xs text-[#64748B] dark:text-slate-400">Mood</p>
          <p className="text-xl font-bold text-[#334155] dark:text-slate-100 mt-1 tabular-nums">
            {todayEntry?.mood !== undefined ? `${todayEntry.mood} / 5` : 'Not logged'}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4">
          <p className="text-xs text-[#64748B] dark:text-slate-400">Stress</p>
          <p className="text-xl font-bold text-[#334155] dark:text-slate-100 mt-1 tabular-nums">
            {todayEntry?.stress !== undefined ? `${todayEntry.stress} / 5` : 'Not logged'}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4">
          <p className="text-xs text-[#64748B] dark:text-slate-400">Movement</p>
          <p className="text-xl font-bold text-[#334155] dark:text-slate-100 mt-1 tabular-nums">
            {todayEntry?.movementMinutes !== undefined
              ? `${todayEntry.movementMinutes} min`
              : todayEntry?.movementSteps !== undefined
                ? `${todayEntry.movementSteps.toLocaleString('en-IN')} steps`
                : 'Not logged'}
          </p>
        </div>
      </div>

      {/* 5 / 10 / 20-Minute Personal Reset Timer */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#0D9488]" />
            <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
              Guided Personal Reset (5 / 10 / 20 Minutes)
            </h2>
          </div>

          <div className="flex gap-1.5">
            {PERSONAL_RESET_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => selectTemplate(tpl.id)}
                className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold transition-colors ${
                  tpl.id === selectedTemplateId
                    ? 'bg-[#0D9488] text-white'
                    : 'bg-[#F8FAFC] dark:bg-slate-950 text-[#334155] dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-800'
                }`}
              >
                {tpl.durationMinutes} min
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <div className="rounded-2xl bg-[#EAF5F2]/60 dark:bg-teal-950/30 border border-[#0D9488]/20 p-5 text-center space-y-3">
            <p className="text-xs font-medium text-[#0D766E] dark:text-teal-300">
              {selectedTemplate.title}
            </p>
            <p className="text-4xl font-bold tracking-tight text-[#334155] dark:text-slate-100 tabular-nums">
              {minsDisplay}:{secsDisplay}
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="min-h-[44px] px-5 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold inline-flex items-center gap-1.5"
              >
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {running ? 'Pause' : secondsLeft === 0 ? 'Restart' : 'Start calm timer'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(selectedTemplate.durationMinutes * 60);
                }}
                className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-[#64748B]"
                aria-label="Reset timer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleLogResetManually(selectedTemplate.durationMinutes)}
              className="text-xs font-medium text-[#0D766E] dark:text-teal-400 hover:underline inline-flex items-center gap-1"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Already completed? Log +{selectedTemplate.durationMinutes} min
            </button>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Gentle sequence
            </p>
            <ol className="space-y-2">
              {selectedTemplate.steps.map((step, i) => (
                <li
                  key={step.label}
                  className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-2 text-sm text-[#334155] dark:text-slate-200"
                >
                  <span>
                    {i + 1}. {step.label}
                  </span>
                  <span className="text-xs font-semibold text-[#0D766E] dark:text-teal-400 shrink-0 tabular-nums">
                    {step.minutes} min
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Gentle Movement Logger */}
      <form
        onSubmit={handleSaveMovement}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3"
      >
        <div className="flex items-center gap-2">
          <Footprints className="w-4 h-4 text-[#0D9488]" />
          <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
            Gentle Movement Today
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1">
              Active minutes (walk, stretch, yoga)
            </label>
            <input
              type="number"
              min="0"
              max="360"
              value={moveMinInput}
              onChange={(e) => setMoveMinInput(e.target.value)}
              placeholder="e.g., 20"
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1">
              Steps (optional)
            </label>
            <input
              type="number"
              min="0"
              max="60000"
              value={stepsInput}
              onChange={(e) => setStepsInput(e.target.value)}
              placeholder="e.g., 4500"
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] px-4 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold disabled:opacity-50"
          >
            Save movement
          </button>
        </div>
      </form>

      {/* 5 Daily Reflection Questions */}
      <form
        onSubmit={handleSaveReflections}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4"
      >
        <div>
          <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
            Daily Calm Reflection ({formatDateIN(today)})
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
            Answer as many or as few prompts as feel helpful today. Everything stays private.
          </p>
        </div>

        <div className="space-y-3">
          {DAILY_REFLECTION_PROMPTS.map((prompt) => (
            <div key={prompt.key}>
              <label className="block text-xs font-medium text-[#334155] dark:text-slate-200 mb-1">
                {prompt.label}
              </label>
              <textarea
                rows={2}
                value={reflections[prompt.key] || ''}
                onChange={(e) =>
                  setReflections((prev) => ({ ...prev, [prompt.key]: e.target.value }))
                }
                placeholder="Write a brief honest note…"
                className="w-full p-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
              />
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save today’s reflection'}
        </button>
      </form>

      {/* Recent Check-In History */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3">
        <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
          Recent Wellness Check-Ins
        </h2>
        {wellnessCheckIns.length === 0 ? (
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Your daily check-ins, reset minutes, and reflections will appear here once logged.
          </p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {wellnessCheckIns.slice(0, 10).map((entry) => (
              <div key={entry.id} className="py-3 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#334155] dark:text-slate-100">
                    {formatDateIN(entry.date)}
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
                    {entry.energyMode} energy
                    {entry.mood !== undefined ? ` · Mood ${entry.mood}/5` : ''}
                    {entry.stress !== undefined ? ` · Stress ${entry.stress}/5` : ''}
                    {entry.personalWellbeingMinutes !== undefined
                      ? ` · ${entry.personalWellbeingMinutes}m reset`
                      : ''}
                  </p>
                </div>
                {entry.reflectionPositive && (
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Positive step: {entry.reflectionPositive}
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
