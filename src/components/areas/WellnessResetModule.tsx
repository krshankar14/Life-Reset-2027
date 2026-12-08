import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { PERSONAL_RESET_TEMPLATES } from '../../lib/templates';
import { toISODate } from '../../lib/utils';
import type { QuickAddActionType } from '../../types/models';

const MOOD_OPTIONS = [
  { v: 5, emoji: '😌', label: 'Peaceful' },
  { v: 4, emoji: '🙂', label: 'Steady' },
  { v: 3, emoji: '😐', label: 'Neutral' },
  { v: 2, emoji: '😔', label: 'Heavy' },
  { v: 1, emoji: '😣', label: 'Overwhelmed' },
];

export const WellnessResetModule: React.FC<{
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
  const { wellnessCheckIns, upsertTodayWellness, showToast } = useAppData();
  const today = toISODate();
  const todayEntry = wellnessCheckIns.find((w) => w.date === today);

  const [selectedTemplateId, setSelectedTemplateId] = useState(PERSONAL_RESET_TEMPLATES[0].id);
  const selectedTemplate =
    PERSONAL_RESET_TEMPLATES.find((t) => t.id === selectedTemplateId) ||
    PERSONAL_RESET_TEMPLATES[0];
  const [secondsLeft, setSecondsLeft] = useState(selectedTemplate.durationMinutes * 60);
  const [running, setRunning] = useState(false);

  const [reflectionPositive, setReflectionPositive] = useState(
    todayEntry?.reflectionPositive || ''
  );
  const [reflectionSimplify, setReflectionSimplify] = useState(
    todayEntry?.reflectionSimplify || ''
  );

  const selectTemplate = (id: string) => {
    const found = PERSONAL_RESET_TEMPLATES.find((t) => t.id === id);
    if (!found) return;
    setRunning(false);
    setSelectedTemplateId(id);
    setSecondsLeft(found.durationMinutes * 60);
  };

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [running]);

  useEffect(() => {
    if (secondsLeft === 0 && !running) {
      const current = todayEntry?.personalWellbeingMinutes || 0;
      upsertTodayWellness({
        personalWellbeingMinutes: current + selectedTemplate.durationMinutes,
      })
        .then(() =>
          showToast({
            text: `Logged ${selectedTemplate.durationMinutes} min calm reset 🌿`,
            tone: 'success',
          })
        )
        .catch(() => {});
    }
  }, [secondsLeft, running]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const handleSaveMood = async (mood: number) => {
    await upsertTodayWellness({ mood });
    showToast({ text: 'Mood saved.', tone: 'success' });
  };

  const handleSaveReflection = async (e: React.FormEvent) => {
    e.preventDefault();
    await upsertTodayWellness({
      reflectionPositive: reflectionPositive.trim() || undefined,
      reflectionSimplify: reflectionSimplify.trim() || undefined,
    });
    showToast({ text: 'Reflection saved.', tone: 'success' });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <span className="text-3xl">🧘</span>
        <div>
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">
            Mental Wellness
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {todayEntry?.personalWellbeingMinutes ?? 0} min calm pause today
          </p>
        </div>
      </div>

      {/* 1-Tap Soft Emoji Mood Picker */}
      <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          How are you feeling right now?
        </h2>
        <div className="grid grid-cols-5 gap-2">
          {MOOD_OPTIONS.map((m) => {
            const active = todayEntry?.mood === m.v;
            return (
              <button
                key={m.v}
                type="button"
                onClick={() => handleSaveMood(m.v)}
                className={`min-h-[64px] rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all ${
                  active
                    ? 'bg-[#E8F6F3] dark:bg-teal-500/20 border-[#14B8A6]'
                    : 'bg-[#F8FAF9] dark:bg-white/[0.03] border-[#E5ECEA] dark:border-white/[0.06]'
                }`}
              >
                <span className="text-xl">{m.emoji}</span>
                <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  {m.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Calm Guided Reset Timer */}
      <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-5 space-y-4 text-center">
        <div className="flex items-center justify-center gap-2">
          {PERSONAL_RESET_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => selectTemplate(tpl.id)}
              className={`min-h-[38px] px-4 rounded-2xl text-xs font-semibold transition-all ${
                tpl.id === selectedTemplateId
                  ? 'bg-[#14B8A6] text-white'
                  : 'bg-[#F4F7F6] dark:bg-white/[0.05] text-slate-600 dark:text-slate-300'
              }`}
            >
              {tpl.durationMinutes} min
            </button>
          ))}
        </div>

        <p className="text-5xl font-bold tracking-tight text-slate-800 dark:text-slate-100 tabular-nums py-2">
          {mins}:{secs}
        </p>

        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="min-h-[48px] px-6 rounded-2xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? 'Pause' : 'Start calm reset'}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(selectedTemplate.durationMinutes * 60);
            }}
            aria-label="Reset timer"
            className="min-h-[48px] min-w-[48px] rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.06] flex items-center justify-center text-slate-500"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 2 Short Calm Prompts */}
      <form
        onSubmit={handleSaveReflection}
        className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-5 space-y-3"
      >
        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          ✨ Quick reflection
        </h2>
        <input
          type="text"
          value={reflectionPositive}
          onChange={(e) => setReflectionPositive(e.target.value)}
          placeholder="One good thing I did today…"
          className="w-full min-h-[46px] px-3.5 rounded-2xl bg-[#F8FAF9] dark:bg-white/[0.04] border border-[#E5ECEA] dark:border-white/[0.08] text-sm"
        />
        <input
          type="text"
          value={reflectionSimplify}
          onChange={(e) => setReflectionSimplify(e.target.value)}
          placeholder="One thing to simplify tomorrow…"
          className="w-full min-h-[46px] px-3.5 rounded-2xl bg-[#F8FAF9] dark:bg-white/[0.04] border border-[#E5ECEA] dark:border-white/[0.08] text-sm"
        />
        <button
          type="submit"
          className="min-h-[44px] px-5 rounded-2xl bg-[#0D9488] text-white text-xs font-semibold"
        >
          Save reflection
        </button>
      </form>
    </div>
  );
};
