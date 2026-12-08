import React, { useMemo, useState } from 'react';
import {
  Baby,
  Check,
  Edit3,
  Plus,
  Sun,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { DEFAULT_CHILD_ROUTINES } from '../../lib/templates';
import { formatTime12h, toISODate } from '../../lib/utils';
import { BottomSheet } from '../common/BottomSheet';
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

export const ChildrenModule: React.FC<ChildrenModuleProps> = () => {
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
  const [selectedDate] = useState(toISODate());
  const [activeBlock, setActiveBlock] = useState<'morning' | 'afternoon' | 'evening'>('morning');
  const [showAddSheet, setShowAddSheet] = useState(false);
  const [showNotesSheet, setShowNotesSheet] = useState(false);
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState('');
  const [ageYears, setAgeYears] = useState('5');
  const [schoolName, setSchoolName] = useState('');
  const [targetBedtime, setTargetBedtime] = useState('21:00');
  const [allergies, setAllergies] = useState('');
  const [customStep, setCustomStep] = useState('');

  const activeChild: ChildProfile | undefined = useMemo(() => {
    if (!childProfiles.length) return undefined;
    return childProfiles.find((c) => c.id === selectedChildId) || childProfiles[0];
  }, [childProfiles, selectedChildId]);

  const activeRoutine = useMemo(() => {
    if (!activeChild) return undefined;
    return childRoutines.find((r) => r.childId === activeChild.id && r.date === selectedDate);
  }, [activeChild, childRoutines, selectedDate]);

  const [morningNoteDraft, setMorningNoteDraft] = useState('');
  const [outdoorDraft, setOutdoorDraft] = useState('');
  const [notesSyncedKey, setNotesSyncedKey] = useState('');

  const syncKey = `${activeChild?.id || ''}_${selectedDate}_${activeRoutine?.id || 'none'}`;
  if (syncKey !== notesSyncedKey) {
    setNotesSyncedKey(syncKey);
    setMorningNoteDraft(activeRoutine?.morningBehaviourNote || '');
    setOutdoorDraft(
      activeRoutine?.outdoorMinutes !== undefined ? String(activeRoutine.outdoorMinutes) : ''
    );
  }

  const resetProfileForm = () => {
    setName('');
    setAgeYears('5');
    setSchoolName('');
    setTargetBedtime('21:00');
    setAllergies('');
    setEditingProfileId(null);
  };

  const openEditProfile = (c: ChildProfile) => {
    setEditingProfileId(c.id);
    setName(c.name);
    setAgeYears(c.ageYears !== undefined ? String(c.ageYears) : '');
    setSchoolName(c.schoolName || '');
    setTargetBedtime(c.targetBedtime || '21:00');
    setAllergies(c.allergies || '');
    setShowAddSheet(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const payload = {
        name: name.trim(),
        ageYears: ageYears ? Number(ageYears) : undefined,
        schoolName: schoolName.trim() || undefined,
        targetBedtime: targetBedtime || undefined,
        allergies: allergies.trim() || undefined,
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
      setShowAddSheet(false);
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
        routineMorning: [...DEFAULT_CHILD_ROUTINES.morning],
        routineAfternoon: [...DEFAULT_CHILD_ROUTINES.afternoon],
        routineEvening: [...DEFAULT_CHILD_ROUTINES.evening],
      });
      await addChildProfile({
        name: 'Child 2',
        ageYears: 5,
        targetBedtime: '21:00',
        routineMorning: [...DEFAULT_CHILD_ROUTINES.morning],
        routineAfternoon: [...DEFAULT_CHILD_ROUTINES.afternoon],
        routineEvening: [...DEFAULT_CHILD_ROUTINES.evening],
      });
      setSelectedChildId(c1.id);
      showToast({ text: 'Created 2 child profiles.', tone: 'success' });
    } finally {
      setBusy(false);
    }
  };

  const toggleRoutineItem = async (itemKey: string) => {
    if (!activeChild) return;
    const current = new Set(activeRoutine?.completedItems || []);
    if (current.has(itemKey)) current.delete(itemKey);
    else current.add(itemKey);
    await upsertChildRoutine(activeChild.id, selectedDate, {
      completedItems: Array.from(current),
    });
  };

  const handleAddCustomStep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChild || !customStep.trim()) return;
    const key =
      activeBlock === 'morning'
        ? 'routineMorning'
        : activeBlock === 'afternoon'
          ? 'routineAfternoon'
          : 'routineEvening';
    const existing = activeChild[key] || DEFAULT_CHILD_ROUTINES[activeBlock];
    if (existing.includes(customStep.trim())) return;
    await updateChildProfile(activeChild.id, { [key]: [...existing, customStep.trim()] });
    setCustomStep('');
  };

  const handleSaveNotes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChild) return;
    setBusy(true);
    try {
      await upsertChildRoutine(activeChild.id, selectedDate, {
        morningBehaviourNote: morningNoteDraft.trim() || undefined,
        outdoorMinutes: outdoorDraft ? Number(outdoorDraft) : undefined,
      });
      showToast({ text: `Saved ${activeChild.name}'s note.`, tone: 'success' });
      setShowNotesSheet(false);
    } finally {
      setBusy(false);
    }
  };

  const itemsByBlock = {
    morning: activeChild?.routineMorning?.length
      ? activeChild.routineMorning
      : DEFAULT_CHILD_ROUTINES.morning,
    afternoon: activeChild?.routineAfternoon?.length
      ? activeChild.routineAfternoon
      : DEFAULT_CHILD_ROUTINES.afternoon,
    evening: activeChild?.routineEvening?.length
      ? activeChild.routineEvening
      : DEFAULT_CHILD_ROUTINES.evening,
  };

  const currentItems = itemsByBlock[activeBlock];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1E293B] dark:text-slate-100">🧸 Children</h1>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Calm daily routines per child
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetProfileForm();
            setShowAddSheet(true);
          }}
          className="min-h-[42px] px-4 rounded-2xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
        >
          <UserPlus className="w-4 h-4" /> Add child
        </button>
      </div>

      {childProfiles.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-pink-500/15 text-pink-500 dark:text-pink-400 flex items-center justify-center mx-auto">
            <Baby className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-[#1E293B] dark:text-slate-100">
            Add your child&apos;s routine
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddSheet(true)}
              className="min-h-[42px] px-4 rounded-2xl bg-[#0D9488] text-white text-xs font-semibold"
            >
              Add 1 child
            </button>
            <button
              type="button"
              onClick={handleAddTwinsStarter}
              disabled={busy}
              className="min-h-[42px] px-4 rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.06] text-xs font-semibold text-[#1E293B] dark:text-slate-200"
            >
              Quick setup: 2 children
            </button>
          </div>
        </div>
      ) : (
        activeChild && (
          <>
            {/* Child selector chips */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {childProfiles.map((c) => {
                  const active = c.id === activeChild.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedChildId(c.id)}
                      className={`min-h-[40px] px-4 rounded-2xl text-xs font-semibold transition-all ${
                        active
                          ? 'bg-[#0D9488] text-white shadow-xs'
                          : 'bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] text-[#1E293B] dark:text-slate-200'
                      }`}
                    >
                      {c.name}
                      {c.ageYears !== undefined ? ` · ${c.ageYears}y` : ''}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEditProfile(activeChild)}
                  aria-label="Edit child"
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] flex items-center justify-center text-[#64748B]"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteChildProfile(activeChild.id)}
                  aria-label="Remove child"
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] flex items-center justify-center text-[#64748B] hover:text-rose-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Compact bedtime & quick day note card */}
            <div className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4 flex items-center justify-between gap-3">
              <div className="text-xs text-[#64748B] dark:text-slate-400 space-y-0.5">
                <p className="font-semibold text-[#1E293B] dark:text-slate-100">
                  {activeChild.name}
                  {activeChild.targetBedtime
                    ? ` · Bedtime ${formatTime12h(activeChild.targetBedtime)}`
                    : ''}
                </p>
                <p>
                  {activeRoutine?.outdoorMinutes
                    ? `☀️ ${activeRoutine.outdoorMinutes}m outdoor play today`
                    : 'Tap to log school & outdoor play'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNotesSheet(true)}
                className="min-h-[38px] px-3.5 rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
              >
                <Sun className="w-3.5 h-3.5" /> Day note
              </button>
            </div>

            {/* Segmented Morning / Afternoon / Evening Routine Switcher */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#EBF1EF] dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08]">
              {(
                [
                  ['morning', '🌅 Morning'],
                  ['afternoon', '☀️ Afternoon'],
                  ['evening', '🌙 Evening'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveBlock(id)}
                  className={`min-h-[38px] rounded-xl text-xs font-semibold transition-all ${
                    activeBlock === id
                      ? 'bg-white dark:bg-white/[0.1] text-[#0D766E] dark:text-teal-300 shadow-xs'
                      : 'text-[#64748B] dark:text-slate-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Active Routine Checklist */}
            <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4 space-y-2.5">
              <div className="space-y-1.5">
                {currentItems.map((item) => {
                  const key = `${activeBlock}:${item}`;
                  const checked = (activeRoutine?.completedItems || []).includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleRoutineItem(key)}
                      className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-2xl text-left flex items-center gap-3 text-sm transition-colors ${
                        checked
                          ? 'bg-teal-500/10 text-[#0D766E] dark:text-teal-300'
                          : 'bg-[#F4F7F6] dark:bg-white/[0.04] text-[#1E293B] dark:text-slate-100'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                          checked
                            ? 'bg-[#0D9488] border-[#0D9488] text-white'
                            : 'border-slate-300 dark:border-white/20'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span className={checked ? 'line-through opacity-75' : ''}>{item}</span>
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleAddCustomStep} className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={customStep}
                  onChange={(e) => setCustomStep(e.target.value)}
                  placeholder={`Add ${activeBlock} step…`}
                  className="flex-1 min-h-[42px] px-3.5 rounded-2xl bg-[#F4F7F6] dark:bg-[#0D1114] text-sm"
                />
                <button
                  type="submit"
                  disabled={!customStep.trim()}
                  className="min-h-[42px] min-w-[42px] rounded-2xl bg-[#0D9488] text-white flex items-center justify-center disabled:opacity-40"
                  aria-label="Add step"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>
            </section>
          </>
        )
      )}

      {/* Add/Edit Child Sheet */}
      <BottomSheet
        open={showAddSheet}
        onClose={() => {
          resetProfileForm();
          setShowAddSheet(false);
        }}
        title={editingProfileId ? 'Edit child' : 'Add child'}
      >
        <form onSubmit={handleSaveProfile} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[#64748B] dark:text-slate-400 mb-1">
              Name or nickname
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Aarav"
              className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E5ECEA] dark:border-white/[0.1] bg-[#F4F7F6] dark:bg-[#0D1114] text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#64748B] dark:text-slate-400 mb-1">Age</label>
              <input
                type="number"
                min="0"
                max="25"
                value={ageYears}
                onChange={(e) => setAgeYears(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E5ECEA] dark:border-white/[0.1] bg-[#F4F7F6] dark:bg-[#0D1114] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#64748B] dark:text-slate-400 mb-1">
                Target bedtime
              </label>
              <input
                type="time"
                value={targetBedtime}
                onChange={(e) => setTargetBedtime(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E5ECEA] dark:border-white/[0.1] bg-[#F4F7F6] dark:bg-[#0D1114] text-sm"
              />
            </div>
          </div>
          <input
            type="text"
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            placeholder="School name (optional)"
            className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E5ECEA] dark:border-white/[0.1] bg-[#F4F7F6] dark:bg-[#0D1114] text-sm"
          />
          <input
            type="text"
            value={allergies}
            onChange={(e) => setAllergies(e.target.value)}
            placeholder="Allergies / dietary notes (optional)"
            className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E5ECEA] dark:border-white/[0.1] bg-[#F4F7F6] dark:bg-[#0D1114] text-sm"
          />
          <button
            type="submit"
            disabled={busy || !name.trim()}
            className="w-full min-h-[46px] rounded-2xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
        </form>
      </BottomSheet>

      {/* Day Observation Sheet */}
      <BottomSheet
        open={showNotesSheet}
        onClose={() => setShowNotesSheet(false)}
        title={`${activeChild?.name || 'Child'} · Today`}
      >
        <form onSubmit={handleSaveNotes} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#64748B] dark:text-slate-400 mb-1">
                School morning
              </label>
              <select
                value={activeRoutine?.schoolPunctuality || 'na'}
                onChange={(e) => {
                  if (!activeChild) return;
                  upsertChildRoutine(activeChild.id, selectedDate, {
                    schoolPunctuality: e.target.value as 'on_time' | 'delayed' | 'holiday' | 'na',
                  });
                }}
                className="w-full min-h-[44px] px-3 rounded-2xl border border-[#E5ECEA] dark:border-white/[0.1] bg-[#F4F7F6] dark:bg-[#0D1114] text-sm"
              >
                <option value="na">Not logged</option>
                <option value="on_time">On time</option>
                <option value="delayed">Ran late</option>
                <option value="holiday">Holiday</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#64748B] dark:text-slate-400 mb-1">
                Outdoor play (min)
              </label>
              <input
                type="number"
                min="0"
                max="360"
                value={outdoorDraft}
                onChange={(e) => setOutdoorDraft(e.target.value)}
                placeholder="30"
                className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E5ECEA] dark:border-white/[0.1] bg-[#F4F7F6] dark:bg-[#0D1114] text-sm"
              />
            </div>
          </div>
          <textarea
            rows={3}
            value={morningNoteDraft}
            onChange={(e) => setMorningNoteDraft(e.target.value)}
            placeholder="Gentle note about mood, sleep, or what helped today…"
            className="w-full p-3.5 rounded-2xl border border-[#E5ECEA] dark:border-white/[0.1] bg-[#F4F7F6] dark:bg-[#0D1114] text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[46px] rounded-2xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Save note'}
          </button>
        </form>
      </BottomSheet>
    </div>
  );
};
