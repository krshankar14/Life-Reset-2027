import React, { useMemo, useState } from 'react';
import {
  Baby,
  Check,
  Copy,
  Edit3,
  Plus,
  Sun,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { DEFAULT_CHILD_ROUTINES } from '../../lib/templates';
import { formatDateIN, formatTime12h, toISODate } from '../../lib/utils';
import type { ChildProfile, QuickAddActionType } from '../../types/models';

interface ChildrenModuleProps {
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

export const ChildrenModule: React.FC<ChildrenModuleProps> = ({ onOpenQuickAdd }) => {
  const {
    childProfiles,
    childRoutines,
    addChildProfile,
    updateChildProfile,
    deleteChildProfile,
    upsertChildRoutine,
    showToast,
  } = useAppData();

  const [selectedChildId, setSelectedChildId] = useState<string>(childProfiles[0]?.id || '');
  const [selectedDate, setSelectedDate] = useState(toISODate());
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [copyTargetId, setCopyTargetId] = useState('');
  const [busy, setBusy] = useState(false);

  // Add/Edit child profile fields
  const [name, setName] = useState('');
  const [ageYears, setAgeYears] = useState('5');
  const [schoolName, setSchoolName] = useState('');
  const [schoolStartTime, setSchoolStartTime] = useState('08:30');
  const [schoolEndTime, setSchoolEndTime] = useState('13:00');
  const [interestsRaw, setInterestsRaw] = useState('');
  const [dietaryPreferences, setDietaryPreferences] = useState('Vegetarian');
  const [allergies, setAllergies] = useState('');
  const [targetBedtime, setTargetBedtime] = useState('21:00');
  const [morningPlayTargetMinutes, setMorningPlayTargetMinutes] = useState('30');
  const [customMorningItem, setCustomMorningItem] = useState('');
  const [customAfternoonItem, setCustomAfternoonItem] = useState('');
  const [customEveningItem, setCustomEveningItem] = useState('');

  // Ensure valid active child selection
  const activeChild: ChildProfile | undefined = useMemo(() => {
    if (!childProfiles.length) return undefined;
    return childProfiles.find((c) => c.id === selectedChildId) || childProfiles[0];
  }, [childProfiles, selectedChildId]);

  const activeRoutine = useMemo(() => {
    if (!activeChild) return undefined;
    return childRoutines.find((r) => r.childId === activeChild.id && r.date === selectedDate);
  }, [activeChild, childRoutines, selectedDate]);

  const [morningNoteDraft, setMorningNoteDraft] = useState('');
  const [tantrumDraft, setTantrumDraft] = useState('');
  const [outdoorDraft, setOutdoorDraft] = useState('');
  const [daylightDraft, setDaylightDraft] = useState('');
  const [notesSyncedKey, setNotesSyncedKey] = useState('');

  const syncKey = `${activeChild?.id || ''}_${selectedDate}_${activeRoutine?.id || 'none'}`;
  if (syncKey !== notesSyncedKey) {
    setNotesSyncedKey(syncKey);
    setMorningNoteDraft(activeRoutine?.morningBehaviourNote || '');
    setTantrumDraft(activeRoutine?.tantrumObservation || '');
    setOutdoorDraft(
      activeRoutine?.outdoorMinutes !== undefined ? String(activeRoutine.outdoorMinutes) : ''
    );
    setDaylightDraft(
      activeRoutine?.daylightMinutes !== undefined ? String(activeRoutine.daylightMinutes) : ''
    );
  }

  const resetProfileForm = () => {
    setName('');
    setAgeYears('5');
    setSchoolName('');
    setSchoolStartTime('08:30');
    setSchoolEndTime('13:00');
    setInterestsRaw('');
    setDietaryPreferences('Vegetarian');
    setAllergies('');
    setTargetBedtime('21:00');
    setMorningPlayTargetMinutes('30');
    setEditingProfileId(null);
  };

  const openEditProfile = (c: ChildProfile) => {
    setEditingProfileId(c.id);
    setName(c.name);
    setAgeYears(c.ageYears !== undefined ? String(c.ageYears) : '');
    setSchoolName(c.schoolName || '');
    setSchoolStartTime(c.schoolStartTime || '08:30');
    setSchoolEndTime(c.schoolEndTime || '13:00');
    setInterestsRaw((c.interests || []).join(', '));
    setDietaryPreferences(c.dietaryPreferences || '');
    setAllergies(c.allergies || '');
    setTargetBedtime(c.targetBedtime || '21:00');
    setMorningPlayTargetMinutes(
      c.morningPlayTargetMinutes !== undefined ? String(c.morningPlayTargetMinutes) : '30'
    );
    setShowAddForm(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const interests = interestsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const payload = {
        name: name.trim(),
        ageYears: ageYears ? Number(ageYears) : undefined,
        schoolName: schoolName.trim() || undefined,
        schoolStartTime: schoolStartTime || undefined,
        schoolEndTime: schoolEndTime || undefined,
        interests: interests.length ? interests : undefined,
        dietaryPreferences: dietaryPreferences.trim() || undefined,
        allergies: allergies.trim() || undefined,
        targetBedtime: targetBedtime || undefined,
        morningPlayTargetMinutes: morningPlayTargetMinutes
          ? Number(morningPlayTargetMinutes)
          : undefined,
      };
      if (editingProfileId) {
        await updateChildProfile(editingProfileId, payload);
      } else {
        const created = await addChildProfile({
          ...payload,
          routineMorning: [...DEFAULT_CHILD_ROUTINES.morning],
          routineAfternoon: [...DEFAULT_CHILD_ROUTINES.afternoon],
          routineEvening: [...DEFAULT_CHILD_ROUTINES.evening],
        });
        setSelectedChildId(created.id);
      }
      resetProfileForm();
      setShowAddForm(false);
    } finally {
      setBusy(false);
    }
  };

  const handleAddTwinsStarter = async () => {
    setBusy(true);
    try {
      const c1 = await addChildProfile({
        name: 'Child 1',
        ageYears: 5,
        targetBedtime: '21:00',
        morningPlayTargetMinutes: 30,
        routineMorning: [...DEFAULT_CHILD_ROUTINES.morning],
        routineAfternoon: [...DEFAULT_CHILD_ROUTINES.afternoon],
        routineEvening: [...DEFAULT_CHILD_ROUTINES.evening],
      });
      await addChildProfile({
        name: 'Child 2',
        ageYears: 5,
        targetBedtime: '21:00',
        morningPlayTargetMinutes: 30,
        routineMorning: [...DEFAULT_CHILD_ROUTINES.morning],
        routineAfternoon: [...DEFAULT_CHILD_ROUTINES.afternoon],
        routineEvening: [...DEFAULT_CHILD_ROUTINES.evening],
      });
      setSelectedChildId(c1.id);
      showToast({
        text: 'Created two independent child profiles. Tap Edit anytime to customise names and routines.',
        tone: 'success',
      });
    } finally {
      setBusy(false);
    }
  };

  const toggleRoutineItem = async (itemKey: string) => {
    if (!activeChild) return;
    const current = new Set(activeRoutine?.completedItems || []);
    if (current.has(itemKey)) {
      current.delete(itemKey);
    } else {
      current.add(itemKey);
    }
    await upsertChildRoutine(activeChild.id, selectedDate, {
      completedItems: Array.from(current),
    });
  };

  const handleSaveObservations = async () => {
    if (!activeChild) return;
    setBusy(true);
    try {
      await upsertChildRoutine(activeChild.id, selectedDate, {
        morningBehaviourNote: morningNoteDraft.trim() || undefined,
        tantrumObservation: tantrumDraft.trim() || undefined,
        outdoorMinutes: outdoorDraft ? Number(outdoorDraft) : undefined,
        daylightMinutes: daylightDraft ? Number(daylightDraft) : undefined,
      });
      showToast({ text: `Saved ${activeChild.name}'s daily observations.`, tone: 'success' });
    } finally {
      setBusy(false);
    }
  };

  const handleAddCustomRoutineStep = async (block: 'morning' | 'afternoon' | 'evening') => {
    if (!activeChild) return;
    const text =
      block === 'morning'
        ? customMorningItem.trim()
        : block === 'afternoon'
          ? customAfternoonItem.trim()
          : customEveningItem.trim();
    if (!text) return;

    const key =
      block === 'morning'
        ? 'routineMorning'
        : block === 'afternoon'
          ? 'routineAfternoon'
          : 'routineEvening';
    const existing = activeChild[key] || DEFAULT_CHILD_ROUTINES[block];
    if (existing.includes(text)) return;

    await updateChildProfile(activeChild.id, { [key]: [...existing, text] });
    if (block === 'morning') setCustomMorningItem('');
    if (block === 'afternoon') setCustomAfternoonItem('');
    if (block === 'evening') setCustomEveningItem('');
  };

  const handleCopyRoutineTemplate = async () => {
    if (!activeChild || !copyTargetId || copyTargetId === activeChild.id) return;
    const target = childProfiles.find((c) => c.id === copyTargetId);
    if (!target) return;
    setBusy(true);
    try {
      await updateChildProfile(target.id, {
        routineMorning: [...(activeChild.routineMorning || DEFAULT_CHILD_ROUTINES.morning)],
        routineAfternoon: [...(activeChild.routineAfternoon || DEFAULT_CHILD_ROUTINES.afternoon)],
        routineEvening: [...(activeChild.routineEvening || DEFAULT_CHILD_ROUTINES.evening)],
      });
      setCopyTargetId('');
      showToast({
        text: `Copied routine template to ${target.name}. Daily completion and logs stay 100% separate.`,
        tone: 'success',
      });
    } finally {
      setBusy(false);
    }
  };

  const morningItems = activeChild?.routineMorning?.length
    ? activeChild.routineMorning
    : DEFAULT_CHILD_ROUTINES.morning;
  const afternoonItems = activeChild?.routineAfternoon?.length
    ? activeChild.routineAfternoon
    : DEFAULT_CHILD_ROUTINES.afternoon;
  const eveningItems = activeChild?.routineEvening?.length
    ? activeChild.routineEvening
    : DEFAULT_CHILD_ROUTINES.evening;

  const totalSteps = morningItems.length + afternoonItems.length + eveningItems.length;
  const completedCount = activeRoutine?.completedItems?.length || 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#334155] dark:text-slate-100">
            Children&apos;s Profiles &amp; Daily Routines
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
            Independent records for each child with calm routine checklists and non-judgmental observations.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              resetProfileForm();
              setShowAddForm((v) => !v);
            }}
            className="min-h-[44px] px-4 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-medium inline-flex items-center gap-1.5"
          >
            <UserPlus className="w-4 h-4" /> Add child
          </button>
          {activeChild && (
            <button
              type="button"
              onClick={() =>
                onOpenQuickAdd('note', {
                  module: 'children',
                  linkedEntityType: 'child_profile',
                  linkedEntityId: activeChild.id,
                  linkedEntityTitle: activeChild.name,
                })
              }
              className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-[#334155] dark:text-slate-200"
            >
              Add note for {activeChild.name}
            </button>
          )}
        </div>
      </div>

      {/* Add / Edit Child Form */}
      {showAddForm && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
              {editingProfileId ? 'Edit child profile' : 'Create child profile'}
            </h2>
            <button
              type="button"
              onClick={() => {
                resetProfileForm();
                setShowAddForm(false);
              }}
              className="text-xs font-medium text-[#64748B] hover:underline"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">
                Name or nickname *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter name or nickname"
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">Age (years)</label>
              <input
                type="number"
                min="0"
                max="25"
                value={ageYears}
                onChange={(e) => setAgeYears(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">School name</label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Optional"
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">School start</label>
              <input
                type="time"
                value={schoolStartTime}
                onChange={(e) => setSchoolStartTime(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">School end</label>
              <input
                type="time"
                value={schoolEndTime}
                onChange={(e) => setSchoolEndTime(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">Target bedtime</label>
              <input
                type="time"
                value={targetBedtime}
                onChange={(e) => setTargetBedtime(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">
                Morning daylight/play target (min, optional)
              </label>
              <input
                type="number"
                min="0"
                max="120"
                value={morningPlayTargetMinutes}
                onChange={(e) => setMorningPlayTargetMinutes(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">
                Interests (comma-separated)
              </label>
              <input
                type="text"
                value={interestsRaw}
                onChange={(e) => setInterestsRaw(e.target.value)}
                placeholder="e.g., Drawing, cycling, storytelling"
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">
                Allergies or dietary notes
              </label>
              <input
                type="text"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder="Optional"
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy || !name.trim()}
            className="min-h-[44px] px-5 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold disabled:opacity-50"
          >
            {busy ? 'Saving…' : editingProfileId ? 'Update profile' : 'Save child profile'}
          </button>
        </form>
      )}

      {/* Empty state if no children yet */}
      {childProfiles.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#EAF5F2] dark:bg-teal-950/60 text-[#0D766E] dark:text-teal-300 flex items-center justify-center mx-auto">
            <Baby className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
              No child profiles added yet
            </h2>
            <p className="text-sm text-[#64748B] dark:text-slate-400">
              Add one child or set up independent twin/sibling profiles. Each child gets their own sleep logs, daily routine checklist, and calm observations.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="min-h-[44px] px-4 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-medium"
            >
              Add a child profile
            </button>
            <button
              type="button"
              onClick={handleAddTwinsStarter}
              disabled={busy}
              className="min-h-[44px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-medium text-[#334155] dark:text-slate-200"
            >
              Quick setup: 2 children (twins)
            </button>
          </div>
        </div>
      ) : (
        activeChild && (
          <>
            {/* Child selector bar + date picker */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {childProfiles.map((c) => {
                    const active = c.id === activeChild.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedChildId(c.id)}
                        className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold transition-colors ${
                          active
                            ? 'bg-[#0D9488] text-white'
                            : 'bg-[#F8FAFC] dark:bg-slate-950 text-[#334155] dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-800'
                        }`}
                      >
                        {c.name}
                        {c.ageYears !== undefined ? ` (${c.ageYears}y)` : ''}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    aria-label="Routine date"
                    className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => openEditProfile(activeChild)}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 flex items-center justify-center text-[#64748B] hover:text-[#334155]"
                    aria-label="Edit child profile"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteChildProfile(activeChild.id);
                    }}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 flex items-center justify-center text-[#64748B] hover:text-[#DC2626]"
                    aria-label="Remove child profile"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B] dark:text-slate-400">
                {activeChild.schoolName && <span>School: {activeChild.schoolName}</span>}
                {activeChild.schoolStartTime && (
                  <span>
                    Timings: {formatTime12h(activeChild.schoolStartTime)}–
                    {formatTime12h(activeChild.schoolEndTime)}
                  </span>
                )}
                {activeChild.targetBedtime && (
                  <span>Target bedtime: {formatTime12h(activeChild.targetBedtime)}</span>
                )}
                {activeChild.morningPlayTargetMinutes ? (
                  <span>Morning daylight target: {activeChild.morningPlayTargetMinutes} min</span>
                ) : null}
                {activeChild.allergies && <span>Allergies: {activeChild.allergies}</span>}
                <span className="font-semibold text-[#0D766E] dark:text-teal-400 tabular-nums">
                  {formatDateIN(selectedDate)} · {completedCount}/{totalSteps} routine items checked
                </span>
              </div>

              {/* Copy routine template to sibling/twin */}
              {childProfiles.length > 1 && (
                <div className="pt-2 border-t border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center gap-2">
                  <Copy className="w-4 h-4 text-[#64748B]" />
                  <span className="text-xs text-[#64748B] dark:text-slate-400">
                    Copy {activeChild.name}&apos;s routine template to:
                  </span>
                  <select
                    value={copyTargetId}
                    onChange={(e) => setCopyTargetId(e.target.value)}
                    className="min-h-[40px] px-2.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-[#334155] dark:text-slate-100"
                  >
                    <option value="">Select child…</option>
                    {childProfiles
                      .filter((c) => c.id !== activeChild.id)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    disabled={!copyTargetId || busy}
                    onClick={handleCopyRoutineTemplate}
                    className="min-h-[40px] px-3 rounded-lg bg-[#EAF5F2] dark:bg-teal-950/60 text-[#0D766E] dark:text-teal-300 text-xs font-semibold disabled:opacity-40"
                  >
                    Copy template
                  </button>
                </div>
              )}
            </div>

            {/* Protective sleep note */}
            <div className="rounded-xl bg-[#EAF5F2]/70 dark:bg-teal-950/30 border border-[#0D9488]/20 px-4 py-3 text-xs text-[#0D766E] dark:text-teal-300 leading-relaxed">
              Gentle reminder: Adequate total sleep comes first for young children. Morning outdoor play is optional and works best only after a well-rested night—never shorten children&apos;s sleep just to wake earlier.
            </div>

            {/* 3 Routine Blocks */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {(
                [
                  {
                    block: 'morning' as const,
                    title: 'Morning Routine',
                    items: morningItems,
                    draft: customMorningItem,
                    setDraft: setCustomMorningItem,
                  },
                  {
                    block: 'afternoon' as const,
                    title: 'Afternoon Routine',
                    items: afternoonItems,
                    draft: customAfternoonItem,
                    setDraft: setCustomAfternoonItem,
                  },
                  {
                    block: 'evening' as const,
                    title: 'Evening & Bedtime',
                    items: eveningItems,
                    draft: customEveningItem,
                    setDraft: setCustomEveningItem,
                  },
                ]
              ).map(({ block, title, items, draft, setDraft }) => {
                const doneInBlock = items.filter((item) =>
                  (activeRoutine?.completedItems || []).includes(`${block}:${item}`)
                ).length;

                return (
                  <section
                    key={block}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-[#334155] dark:text-slate-100">
                          {title}
                        </h3>
                        <span className="text-xs font-medium text-[#64748B] tabular-nums">
                          {doneInBlock}/{items.length}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {items.map((item) => {
                          const key = `${block}:${item}`;
                          const checked = (activeRoutine?.completedItems || []).includes(key);
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => toggleRoutineItem(key)}
                              className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center gap-2.5 text-sm transition-colors ${
                                checked
                                  ? 'bg-[#EAF5F2]/70 dark:bg-teal-950/40 border-[#0D9488]/40 text-[#0D766E] dark:text-teal-300'
                                  : 'bg-[#F8FAFC] dark:bg-slate-950 border-[#E2E8F0] dark:border-slate-800 text-[#334155] dark:text-slate-200'
                              }`}
                            >
                              <span
                                className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                                  checked
                                    ? 'bg-[#0D9488] border-[#0D9488] text-white'
                                    : 'border-[#CBD5E1] dark:border-slate-600'
                                }`}
                              >
                                {checked && <Check className="w-3.5 h-3.5" />}
                              </span>
                              <span className={checked ? 'line-through opacity-85' : ''}>{item}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex gap-1.5 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder={`Add ${block} step…`}
                        className="flex-1 min-h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-[#334155] dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddCustomRoutineStep(block)}
                        disabled={!draft.trim()}
                        className="min-h-[40px] min-w-[40px] rounded-xl bg-[#EAF5F2] dark:bg-teal-950/60 text-[#0D766E] dark:text-teal-300 flex items-center justify-center disabled:opacity-40"
                        aria-label={`Add ${block} step`}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </section>
                );
              })}
            </div>

            {/* Calm Daily Observations & School Punctuality (zero punitive scores) */}
            <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Sun className="w-4 h-4 text-[#D97706]" />
                <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
                  {activeChild.name}&apos;s Daily Observations ({formatDateIN(selectedDate)})
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">
                    School morning
                  </label>
                  <select
                    value={activeRoutine?.schoolPunctuality || 'na'}
                    onChange={(e) =>
                      upsertChildRoutine(activeChild.id, selectedDate, {
                        schoolPunctuality: e.target.value as
                          | 'on_time'
                          | 'delayed'
                          | 'holiday'
                          | 'na',
                      })
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
                  >
                    <option value="na">Not logged</option>
                    <option value="on_time">Left on time</option>
                    <option value="delayed">Ran a bit late</option>
                    <option value="holiday">Holiday / Weekend</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">
                    Outdoor play (minutes)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="360"
                    value={outdoorDraft}
                    onChange={(e) => setOutdoorDraft(e.target.value)}
                    placeholder="e.g., 35"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">
                    Morning daylight exposure (minutes)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="180"
                    value={daylightDraft}
                    onChange={(e) => setDaylightDraft(e.target.value)}
                    placeholder="e.g., 20"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">
                    Morning mood &amp; energy observation (supportive notes)
                  </label>
                  <textarea
                    rows={2}
                    value={morningNoteDraft}
                    onChange={(e) => setMorningNoteDraft(e.target.value)}
                    placeholder="What helped mornings feel calmer today?"
                    className="w-full p-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">
                    Tough moments or triggers noticed (non-judgmental)
                  </label>
                  <textarea
                    rows={2}
                    value={tantrumDraft}
                    onChange={(e) => setTantrumDraft(e.target.value)}
                    placeholder="e.g., Tired after late bedtime, hungry before breakfast…"
                    className="w-full p-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleSaveObservations}
                className="min-h-[44px] px-5 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold disabled:opacity-50"
              >
                {busy ? 'Saving…' : 'Save daily observations'}
              </button>
            </section>
          </>
        )
      )}
    </div>
  );
};
