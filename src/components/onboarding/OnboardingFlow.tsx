import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Plus, Trash2 } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { DEFAULT_CHILD_ROUTINES } from '../../lib/templates';
import { makeSafeId, toISODate } from '../../lib/utils';
import type { ChildProfile, LanguageCode } from '../../types/models';

const FOCUS_OPTIONS = [
  { id: 'Improve sleep', emoji: '🌙', label: 'Better sleep' },
  { id: 'Reduce caffeine', emoji: '☕', label: 'Less caffeine' },
  { id: 'Improve physical health', emoji: '🌿', label: 'Health & food' },
  { id: 'Improve mental well-being', emoji: '🧘', label: 'Calm mind' },
  { id: "Improve children's routines", emoji: '🧸', label: "Kids' routines" },
  { id: 'Manage menstrual health', emoji: '🌸', label: 'Cycle care' },
  { id: 'Organise household responsibilities', emoji: '🏡', label: 'Home rhythm' },
  { id: 'Build financial independence', emoji: '✨', label: 'Growth & career' },
];

export const OnboardingFlow: React.FC = () => {
  const { profile, completeOnboarding } = useAppData();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [saving, setSaving] = useState(false);

  const [preferredName, setPreferredName] = useState(
    profile?.preferredName && profile.preferredName !== 'Friend' ? profile.preferredName : ''
  );
  const [language, setLanguage] = useState<LanguageCode>(profile?.language || 'en');
  const [darkMode, setDarkMode] = useState<boolean>(profile?.darkMode ?? false);
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const [targetSleepBedtime, setTargetSleepBedtime] = useState('22:30');
  const [caffeineCutoffTime, setCaffeineCutoffTime] = useState('15:00');
  const [childNames, setChildNames] = useState<string[]>([]);

  const toggleGoal = (id: string) => {
    setSelectedGoals((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    );
  };

  const handleFinish = async (skipAll = false) => {
    setSaving(true);
    try {
      const children: Omit<ChildProfile, 'ownerId' | 'createdAt' | 'updatedAt'>[] = skipAll
        ? []
        : childNames
            .map((n) => n.trim())
            .filter(Boolean)
            .map((name) => ({
              id: makeSafeId('child'),
              name,
              targetBedtime: '21:00',
              morningPlayTargetMinutes: 30,
              routineMorning: [...DEFAULT_CHILD_ROUTINES.morning],
              routineAfternoon: [...DEFAULT_CHILD_ROUTINES.afternoon],
              routineEvening: [...DEFAULT_CHILD_ROUTINES.evening],
              version: 1,
            }));

      await completeOnboarding(
        {
          preferredName: preferredName.trim() || 'Friend',
          language,
          darkMode,
          timezone: 'Asia/Kolkata',
          currency: 'INR',
          weightUnit: 'kg',
          heightUnit: 'cm',
          dietaryPreference: 'Vegetarian',
          transformationStartDate: toISODate(),
          selectedGoals: skipAll ? [] : selectedGoals,
          targetSleepBedtime,
          caffeineCutoffTime,
          neutralLockScreenNotifications: true,
        },
        children,
        []
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={`min-h-screen flex flex-col items-center justify-center p-5 transition-colors ${
        darkMode ? 'dark bg-[#090C0E] text-slate-100' : 'bg-[#F4F7F6] text-slate-800'
      }`}
    >
      <div className="w-full max-w-md space-y-6">
        {/* Top Brand + Skip */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#E8F6F3] dark:bg-teal-950/70 flex items-center justify-center text-[#0D9488] dark:text-teal-400">
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="12" cy="7.5" r="2.8" />
                <circle cx="16.2" cy="10.8" r="2.8" />
                <circle cx="14.6" cy="15.8" r="2.8" />
                <circle cx="9.4" cy="15.8" r="2.8" />
                <circle cx="7.8" cy="10.8" r="2.8" />
                <circle cx="12" cy="12" r="1.5" fill="currentColor" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight">Life Reset 2027</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                One day at a time.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleFinish(true)}
            className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-teal-600 dark:hover:text-teal-400"
          >
            Skip setup
          </button>
        </div>

        {/* Soft Step Indicator */}
        <div className="flex gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                s <= step
                  ? 'bg-[#14B8A6]'
                  : 'bg-slate-200 dark:bg-white/10'
              }`}
            />
          ))}
        </div>

        {/* Step Card */}
        <div className="rounded-3xl bg-white dark:bg-[#12171B] border border-[#E5ECEA] dark:border-white/[0.08] p-6 shadow-xs space-y-6">
          {step === 1 && (
            <>
              <div className="space-y-1.5">
                <p className="text-2xl">🌱</p>
                <h1 className="text-xl font-bold tracking-tight">
                  Welcome to your calm space
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Saved privately on this phone. No login needed.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                    What should we call you?
                  </label>
                  <input
                    type="text"
                    value={preferredName}
                    onChange={(e) => setPreferredName(e.target.value)}
                    placeholder="Your first name"
                    className="w-full min-h-[48px] px-4 rounded-2xl border border-[#E5ECEA] dark:border-white/10 bg-[#F8FAF9] dark:bg-white/[0.03] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                    Look &amp; feel
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setDarkMode(false)}
                      className={`min-h-[48px] rounded-2xl border text-sm font-medium transition-all ${
                        !darkMode
                          ? 'bg-[#E8F6F3] border-[#14B8A6] text-[#0D766E]'
                          : 'bg-transparent border-[#E5ECEA] dark:border-white/10 text-slate-500'
                      }`}
                    >
                      ☀️ Soft Light
                    </button>
                    <button
                      type="button"
                      onClick={() => setDarkMode(true)}
                      className={`min-h-[48px] rounded-2xl border text-sm font-medium transition-all ${
                        darkMode
                          ? 'bg-teal-500/15 border-[#14B8A6] text-teal-300'
                          : 'bg-transparent border-[#E5ECEA] dark:border-white/10 text-slate-500'
                      }`}
                    >
                      🌙 Calm Dark
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                    Language
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'en', label: 'English' },
                        { id: 'hi', label: 'हिन्दी' },
                        { id: 'hinglish', label: 'Hinglish' },
                      ] as const
                    ).map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setLanguage(l.id)}
                        className={`min-h-[44px] rounded-2xl border text-xs font-semibold transition-all ${
                          language === l.id
                            ? 'bg-[#14B8A6] border-[#14B8A6] text-white'
                            : 'border-[#E5ECEA] dark:border-white/10 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="space-y-1.5">
                <p className="text-2xl">✨</p>
                <h1 className="text-xl font-bold tracking-tight">
                  What matters most right now?
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Pick any areas—you can change this anytime.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {FOCUS_OPTIONS.map((item) => {
                  const active = selectedGoals.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleGoal(item.id)}
                      className={`min-h-[52px] px-3.5 py-2.5 rounded-2xl border text-left flex items-center gap-2.5 text-sm font-medium transition-all ${
                        active
                          ? 'bg-[#E8F6F3] dark:bg-teal-500/15 border-[#14B8A6] text-[#0D766E] dark:text-teal-300'
                          : 'bg-[#F8FAF9] dark:bg-white/[0.03] border-[#E5ECEA] dark:border-white/[0.08] text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <span className="text-base">{item.emoji}</span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="space-y-1.5">
                <p className="text-2xl">🌙</p>
                <h1 className="text-xl font-bold tracking-tight">
                  Gentle daily rhythm
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Optional defaults to start gently.
                </p>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                      Goal bedtime
                    </label>
                    <input
                      type="time"
                      value={targetSleepBedtime}
                      onChange={(e) => setTargetSleepBedtime(e.target.value)}
                      className="w-full min-h-[46px] px-3 rounded-2xl border border-[#E5ECEA] dark:border-white/10 bg-[#F8FAF9] dark:bg-white/[0.03] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                      Caffeine cutoff
                    </label>
                    <input
                      type="time"
                      value={caffeineCutoffTime}
                      onChange={(e) => setCaffeineCutoffTime(e.target.value)}
                      className="w-full min-h-[46px] px-3 rounded-2xl border border-[#E5ECEA] dark:border-white/10 bg-[#F8FAF9] dark:bg-white/[0.03] text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Children&apos;s profiles (optional)
                    </span>
                    <button
                      type="button"
                      onClick={() => setChildNames((prev) => [...prev, ''])}
                      className="text-xs font-semibold text-[#0D9488] dark:text-teal-400 inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add child
                    </button>
                  </div>

                  {childNames.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => setChildNames(['', ''])}
                      className="w-full min-h-[44px] rounded-2xl border border-dashed border-slate-300 dark:border-white/15 text-xs text-slate-500 dark:text-slate-400 hover:border-teal-400"
                    >
                      🧸 Tap to add 2 children (or add later)
                    </button>
                  ) : (
                    <div className="space-y-2">
                      {childNames.map((cn, idx) => (
                        <div key={idx} className="flex gap-2">
                          <input
                            type="text"
                            value={cn}
                            onChange={(e) =>
                              setChildNames((prev) =>
                                prev.map((v, i) => (i === idx ? e.target.value : v))
                              )
                            }
                            placeholder={`Child ${idx + 1} nickname`}
                            className="flex-1 min-h-[44px] px-3.5 rounded-2xl border border-[#E5ECEA] dark:border-white/10 bg-[#F8FAF9] dark:bg-white/[0.03] text-sm"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setChildNames((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label="Remove child"
                            className="min-h-[44px] min-w-[44px] rounded-2xl border border-[#E5ECEA] dark:border-white/10 flex items-center justify-center text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Footer Navigation */}
          <div className="flex items-center justify-between gap-3 pt-2">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="min-h-[48px] px-4 rounded-2xl border border-[#E5ECEA] dark:border-white/10 text-sm font-medium inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                className="min-h-[48px] px-6 rounded-2xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                Next <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleFinish(false)}
                className="min-h-[48px] px-6 rounded-2xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <Check className="w-4 h-4" /> {saving ? 'Starting…' : 'Enter my space'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
