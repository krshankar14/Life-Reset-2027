import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Plus, Trash2 } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import {
  DEFAULT_CHILD_ROUTINES,
  ONBOARDING_GOALS,
  WEEK_1_CHECKLIST_ITEMS,
} from '../../lib/templates';
import { makeSafeId, toISODate } from '../../lib/utils';
import type { ChildProfile, LanguageCode } from '../../types/models';

interface DraftChild {
  id: string;
  name: string;
  ageYears: string;
  schoolStartTime: string;
  schoolEndTime: string;
  targetBedtime: string;
}

export const OnboardingFlow: React.FC = () => {
  const { profile, completeOnboarding } = useAppData();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [saving, setSaving] = useState(false);

  // Step 1: Personal profile
  const [preferredName, setPreferredName] = useState(profile?.preferredName || '');
  const [birthDate, setBirthDate] = useState(profile?.birthDate || '');
  const [language, setLanguage] = useState<LanguageCode>(profile?.language || 'en');
  const [timezone, setTimezone] = useState(profile?.timezone || 'Asia/Kolkata');
  const [dietaryPreference, setDietaryPreference] = useState(
    profile?.dietaryPreference || 'Vegetarian'
  );
  const [transformationStartDate, setTransformationStartDate] = useState(
    profile?.transformationStartDate || toISODate()
  );

  // Step 2: Goals & circumstances (optional)
  const [selectedGoals, setSelectedGoals] = useState<string[]>(profile?.selectedGoals || []);
  const [healthLimitations, setHealthLimitations] = useState(profile?.healthLimitations || '');
  const [confirmedWeek1Ids, setConfirmedWeek1Ids] = useState<string[]>([]);

  // Step 3: Family & routine setup (optional)
  const [childrenDrafts, setChildrenDrafts] = useState<DraftChild[]>([]);
  const [currentSleepBedtime, setCurrentSleepBedtime] = useState(
    profile?.currentSleepBedtime || '23:30'
  );
  const [targetSleepBedtime, setTargetSleepBedtime] = useState(
    profile?.targetSleepBedtime || '22:30'
  );
  const [householdSchedule, setHouseholdSchedule] = useState(profile?.householdSchedule || '');
  const [personalTimePreference, setPersonalTimePreference] = useState(
    profile?.personalTimePreference || '15–20 minutes in the afternoon or evening'
  );
  const [neutralLockScreen, setNeutralLockScreen] = useState(
    profile?.neutralLockScreenNotifications ?? true
  );

  const toggleGoal = (goal: string) => {
    setSelectedGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]
    );
  };

  const toggleWeek1Item = (id: string) => {
    setConfirmedWeek1Ids((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const addChildSlot = (count: number = 1) => {
    const newSlots: DraftChild[] = [];
    for (let i = 0; i < count; i++) {
      const idx = childrenDrafts.length + i + 1;
      newSlots.push({
        id: makeSafeId('child'),
        name: `Child ${idx}`,
        ageYears: '',
        schoolStartTime: '08:00',
        schoolEndTime: '13:00',
        targetBedtime: '21:00',
      });
    }
    setChildrenDrafts((prev) => [...prev, ...newSlots]);
  };

  const handleFinish = async (skipRemaining: boolean = false) => {
    setSaving(true);
    try {
      const childPayloads: Omit<ChildProfile, 'ownerId' | 'createdAt' | 'updatedAt'>[] =
        skipRemaining
          ? []
          : childrenDrafts
              .filter((c) => c.name.trim().length > 0)
              .map((c) => ({
                id: c.id,
                name: c.name.trim().slice(0, 80),
                ageYears: c.ageYears ? Number(c.ageYears) : undefined,
                schoolStartTime: c.schoolStartTime || undefined,
                schoolEndTime: c.schoolEndTime || undefined,
                targetBedtime: c.targetBedtime || '21:00',
                morningPlayTargetMinutes: 45,
                routineMorning: [...DEFAULT_CHILD_ROUTINES.morning],
                routineAfternoon: [...DEFAULT_CHILD_ROUTINES.afternoon],
                routineEvening: [...DEFAULT_CHILD_ROUTINES.evening],
                version: 1,
              }));

      await completeOnboarding(
        {
          preferredName: preferredName.trim() || profile?.preferredName || 'Friend',
          birthDate: birthDate || '',
          language,
          timezone: timezone || 'Asia/Kolkata',
          dietaryPreference: dietaryPreference || 'Vegetarian',
          transformationStartDate: transformationStartDate || toISODate(),
          selectedGoals: skipRemaining ? [] : selectedGoals,
          healthLimitations: skipRemaining ? '' : healthLimitations.trim().slice(0, 1000),
          currentSleepBedtime,
          targetSleepBedtime,
          householdSchedule: householdSchedule.trim().slice(0, 500),
          personalTimePreference: personalTimePreference.trim().slice(0, 120),
          neutralLockScreenNotifications: neutralLockScreen,
        },
        childPayloads,
        confirmedWeek1Ids
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F8FAFC] dark:bg-slate-950 px-4 py-6 sm:py-10">
      <div className="max-w-xl mx-auto space-y-6">
        {/* Header & Step Progress */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#0D766E] dark:text-teal-400">
              Life Reset 2027 · Step {step} of 3
            </p>
            <h1 className="text-2xl font-bold text-[#334155] dark:text-slate-100 mt-0.5">
              {step === 1 && 'Personal profile'}
              {step === 2 && 'Goals & circumstances'}
              {step === 3 && 'Family & routine setup'}
            </h1>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleFinish(true)}
            className="min-h-[44px] px-3 text-sm font-medium text-[#64748B] hover:text-[#334155] dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap"
          >
            Skip for now
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2" aria-label="Onboarding progress">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`h-1.5 rounded-full transition-colors ${
                n <= step ? 'bg-[#0D9488]' : 'bg-[#E2E8F0] dark:bg-slate-800'
              }`}
            />
          ))}
        </div>

        {/* Step Content Card */}
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-3xl p-5 sm:p-6 space-y-5">
          {step === 1 && (
            <>
              <p className="text-sm text-[#64748B] dark:text-slate-400">
                Every sensitive detail is optional and can be updated anytime in Settings.
              </p>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#334155] dark:text-slate-200 mb-1.5">
                    Preferred name <span className="text-[#0D9488]">*</span>
                  </label>
                  <input
                    type="text"
                    value={preferredName}
                    onChange={(e) => setPreferredName(e.target.value)}
                    placeholder="What should we call you?"
                    maxLength={100}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-[#334155] dark:text-slate-100"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[#334155] dark:text-slate-200 mb-1.5">
                      Date of birth <span className="text-xs font-normal text-[#64748B]">(optional)</span>
                    </label>
                    <input
                      type="date"
                      value={birthDate}
                      onChange={(e) => setBirthDate(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-[#334155] dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#334155] dark:text-slate-200 mb-1.5">
                      Transformation start date
                    </label>
                    <input
                      type="date"
                      value={transformationStartDate}
                      onChange={(e) => setTransformationStartDate(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-[#334155] dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[#334155] dark:text-slate-200 mb-1.5">
                      Language
                    </label>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                      className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-[#334155] dark:text-slate-100"
                    >
                      <option value="en">English (Default)</option>
                      <option value="hi">हिन्दी (Hindi)</option>
                      <option value="hinglish">Hinglish</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#334155] dark:text-slate-200 mb-1.5">
                      Dietary preference
                    </label>
                    <select
                      value={dietaryPreference}
                      onChange={(e) => setDietaryPreference(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-[#334155] dark:text-slate-100"
                    >
                      <option value="Vegetarian">Indian Vegetarian</option>
                      <option value="Eggetarian">Eggetarian</option>
                      <option value="Non-Vegetarian">Non-Vegetarian</option>
                      <option value="Vegan">Plant-based / Vegan</option>
                      <option value="Jain Vegetarian">Jain Vegetarian</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#334155] dark:text-slate-200 mb-1.5">
                    Timezone (India default)
                  </label>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-[#334155] dark:text-slate-100"
                  >
                    <option value="Asia/Kolkata">Asia/Kolkata (IST, UTC+5:30)</option>
                    <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                    <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
                    <option value="Europe/London">Europe/London (GMT/BST)</option>
                    <option value="America/New_York">America/New_York (EST/EDT)</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="space-y-3">
                <p className="text-sm text-[#64748B] dark:text-slate-400">
                  Select any areas you want to focus on first (all optional).
                </p>
                <div className="flex flex-wrap gap-2">
                  {ONBOARDING_GOALS.map((goal) => {
                    const active = selectedGoals.includes(goal);
                    return (
                      <button
                        key={goal}
                        type="button"
                        onClick={() => toggleGoal(goal)}
                        className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium border transition-colors text-left ${
                          active
                            ? 'bg-[#EAF5F2] dark:bg-teal-950/60 border-[#0D9488] text-[#0D766E] dark:text-teal-300'
                            : 'bg-white dark:bg-slate-950 border-[#E2E8F0] dark:border-slate-700 text-[#334155] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {goal}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#334155] dark:text-slate-200 mb-1.5">
                  Relevant health considerations or limitations{' '}
                  <span className="text-xs font-normal text-[#64748B]">(optional & private)</span>
                </label>
                <textarea
                  rows={2}
                  value={healthLimitations}
                  onChange={(e) => setHealthLimitations(e.target.value)}
                  maxLength={1000}
                  placeholder="e.g., low energy, joint sensitivity, clinician-advised pacing"
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm text-[#334155] dark:text-slate-100"
                />
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 space-y-2.5">
                <p className="text-sm font-medium text-[#334155] dark:text-slate-200">
                  Week 1 starter checklist — already completed any?{' '}
                  <span className="text-xs font-normal text-[#64748B]">(optional)</span>
                </p>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Confirm only what you have actually done. Unchecked items will appear cleanly in your Week 1 checklist.
                </p>
                <div className="space-y-2">
                  {WEEK_1_CHECKLIST_ITEMS.map((item) => {
                    const checked = confirmedWeek1Ids.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleWeek1Item(item.id)}
                        className={`w-full min-h-[44px] px-3 py-2.5 rounded-xl border flex items-center gap-3 text-left text-sm transition-colors ${
                          checked
                            ? 'bg-[#EAF5F2] dark:bg-teal-950/40 border-[#0D9488] text-[#0D766E] dark:text-teal-200'
                            : 'bg-white dark:bg-slate-950 border-[#E2E8F0] dark:border-slate-800 text-[#334155] dark:text-slate-300'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                            checked
                              ? 'bg-[#0D9488] border-[#0D9488] text-white'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <span className="leading-snug">{item.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-[#334155] dark:text-slate-200">
                      Children’s profiles <span className="text-xs font-normal text-[#64748B]">(optional)</span>
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-slate-400">
                      Each child gets independent routines and sleep records.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {childrenDrafts.length === 0 && (
                      <button
                        type="button"
                        onClick={() => addChildSlot(2)}
                        className="min-h-[40px] px-3 rounded-xl bg-[#EAF5F2] dark:bg-teal-950/60 text-[#0D766E] dark:text-teal-300 text-xs font-semibold whitespace-nowrap"
                      >
                        + Add 2 children (twins)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => addChildSlot(1)}
                      className="min-h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium text-[#334155] dark:text-slate-200 inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add child
                    </button>
                  </div>
                </div>

                {childrenDrafts.map((child, idx) => (
                  <div
                    key={child.id}
                    className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
                        Child profile {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setChildrenDrafts((prev) => prev.filter((c) => c.id !== child.id))
                        }
                        aria-label="Remove child profile"
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#64748B] hover:text-[#DC2626]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={child.name}
                        onChange={(e) =>
                          setChildrenDrafts((prev) =>
                            prev.map((c) => (c.id === child.id ? { ...c, name: e.target.value } : c))
                          )
                        }
                        placeholder="Name or nickname"
                        className="min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                      />
                      <input
                        type="number"
                        min={0}
                        max={20}
                        value={child.ageYears}
                        onChange={(e) =>
                          setChildrenDrafts((prev) =>
                            prev.map((c) =>
                              c.id === child.id ? { ...c, ageYears: e.target.value } : c
                            )
                          )
                        }
                        placeholder="Age (years)"
                        className="min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-xs text-[#64748B] mb-1">School start</label>
                        <input
                          type="time"
                          value={child.schoolStartTime}
                          onChange={(e) =>
                            setChildrenDrafts((prev) =>
                              prev.map((c) =>
                                c.id === child.id ? { ...c, schoolStartTime: e.target.value } : c
                              )
                            )
                          }
                          className="w-full min-h-[40px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#64748B] mb-1">School end</label>
                        <input
                          type="time"
                          value={child.schoolEndTime}
                          onChange={(e) =>
                            setChildrenDrafts((prev) =>
                              prev.map((c) =>
                                c.id === child.id ? { ...c, schoolEndTime: e.target.value } : c
                              )
                            )
                          }
                          className="w-full min-h-[40px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#64748B] mb-1">Target sleep</label>
                        <input
                          type="time"
                          value={child.targetBedtime}
                          onChange={(e) =>
                            setChildrenDrafts((prev) =>
                              prev.map((c) =>
                                c.id === child.id ? { ...c, targetBedtime: e.target.value } : c
                              )
                            )
                          }
                          className="w-full min-h-[40px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
                <div>
                  <label className="block text-sm font-medium text-[#334155] dark:text-slate-200 mb-1.5">
                    Your current bedtime
                  </label>
                  <input
                    type="time"
                    value={currentSleepBedtime}
                    onChange={(e) => setCurrentSleepBedtime(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#334155] dark:text-slate-200 mb-1.5">
                    Target bedtime
                  </label>
                  <input
                    type="time"
                    value={targetSleepBedtime}
                    onChange={(e) => setTargetSleepBedtime(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#334155] dark:text-slate-200 mb-1.5">
                  Personal well-being time preference
                </label>
                <input
                  type="text"
                  value={personalTimePreference}
                  onChange={(e) => setPersonalTimePreference(e.target.value)}
                  maxLength={120}
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#334155] dark:text-slate-200 mb-1.5">
                  Household routine note <span className="text-xs font-normal text-[#64748B]">(optional)</span>
                </label>
                <input
                  type="text"
                  value={householdSchedule}
                  onChange={(e) => setHouseholdSchedule(e.target.value)}
                  maxLength={500}
                  placeholder="e.g., Cook visits 8 AM, quiet reading at 8:30 PM"
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm"
                />
              </div>

              <label className="flex items-start gap-3 p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={neutralLockScreen}
                  onChange={(e) => setNeutralLockScreen(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#0D9488]"
                />
                <span className="text-xs text-[#334155] dark:text-slate-300 leading-relaxed">
                  <strong>Neutral reminder text by default:</strong> Show "You have a personal reminder" instead of sensitive health or menstrual titles on lock screens.
                </span>
              </label>
            </>
          )}

          {/* Footer Navigation */}
          <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#E2E8F0] dark:border-slate-800">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="min-h-[44px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-sm font-medium text-[#334155] dark:text-slate-200 inline-flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
            ) : (
              <span />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                className="min-h-[44px] px-5 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleFinish(false)}
                className="min-h-[44px] px-5 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                {saving ? 'Preparing your workspace...' : 'Start my life reset'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
