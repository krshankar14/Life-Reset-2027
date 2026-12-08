import React, { useMemo, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { formatDateIN, toISODate } from '../../lib/utils';

export type FocusedAreaKey =
  | 'fitness'
  | 'household'
  | 'relationship'
  | 'career'
  | 'independence';

const AREA_META: Record<
  FocusedAreaKey,
  {
    emoji: string;
    title: string;
    subtitle: string;
    category: string;
    taskPlaceholder: string;
    notePlaceholder: string;
    starterIdeas: string[];
  }
> = {
  fitness: {
    emoji: '🏃‍♀️',
    title: 'Fitness & Movement',
    subtitle: 'Gentle strength, walks, and mobility',
    category: 'Fitness',
    taskPlaceholder: 'Add a workout or gentle walk…',
    notePlaceholder: 'How did movement feel today?',
    starterIdeas: ['15-min walk', '10-min gentle stretch', 'Mobility warm-up'],
  },
  household: {
    emoji: '🏡',
    title: 'Household Rhythm',
    subtitle: 'Calm home systems & shared chores',
    category: 'Household',
    taskPlaceholder: 'Add a small home action…',
    notePlaceholder: 'Note a home routine or shared plan…',
    starterIdeas: ['10-min evening kitchen reset', 'Prep school items tonight', 'Weekly laundry check'],
  },
  relationship: {
    emoji: '🤍',
    title: 'Relationship & Boundaries',
    subtitle: 'Private reflections & shared agreements',
    category: 'Relationship',
    taskPlaceholder: 'Add a calm communication step…',
    notePlaceholder: 'Private reflection (stays only on your device)…',
    starterIdeas: ['Share weekly schedule calmly', 'Protect 15-min personal pause', 'Weekly check-in'],
  },
  career: {
    emoji: '💼',
    title: 'My Career & Learning',
    subtitle: 'Small steady steps toward your goals',
    category: 'Career',
    taskPlaceholder: 'Add a learning or portfolio step…',
    notePlaceholder: 'Jot a career idea or study note…',
    starterIdeas: ['Revise 1 study topic (20m)', 'Draft portfolio outline', 'Explore flexible roles'],
  },
  independence: {
    emoji: '🌱',
    title: 'Independence & Growth',
    subtitle: 'Personal autonomy, savings & confidence',
    category: 'Independence',
    taskPlaceholder: 'Add a personal independence step…',
    notePlaceholder: 'Private financial or growth note…',
    starterIdeas: ['Review monthly INR savings', 'Update personal goal list', 'Plan next milestone'],
  },
};

export const FocusedAreaModule: React.FC<{ area: FocusedAreaKey }> = ({ area }) => {
  const {
    tasks,
    notes,
    wellnessCheckIns,
    addTask,
    toggleTaskComplete,
    deleteTask,
    addNote,
    deleteNote,
    upsertTodayWellness,
    showToast,
  } = useAppData();

  const meta = AREA_META[area];
  const today = toISODate();
  const todayWellness = wellnessCheckIns.find((w) => w.date === today);

  const [taskInput, setTaskInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [stepsDraft, setStepsDraft] = useState(
    todayWellness?.movementSteps !== undefined ? String(todayWellness.movementSteps) : ''
  );

  const areaTasks = useMemo(
    () =>
      tasks
        .filter(
          (t) =>
            t.status !== 'cancelled' &&
            t.category.toLowerCase() === meta.category.toLowerCase()
        )
        .sort((a, b) => Number(a.status === 'completed') - Number(b.status === 'completed')),
    [tasks, meta.category]
  );

  const areaNotes = useMemo(
    () => notes.filter((n) => n.module === area),
    [notes, area]
  );

  const handleAddTask = async (title: string) => {
    const clean = title.trim();
    if (!clean) return;
    await addTask({
      title: clean,
      category: meta.category,
      checklistType: 'daily',
      priority: 'medium',
      dueDate: today,
      timeOfDay: 'unscheduled',
      assignedTo: 'self',
      status: 'pending',
      recurrence: 'none',
      energyLevel: 'normal',
      isEssential: false,
    });
    setTaskInput('');
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    await addNote({
      content: noteInput.trim(),
      module: area,
      date: today,
      pinned: false,
      important: false,
      includeInExport: false,
      privateOnly: true,
    });
    setNoteInput('');
  };

  const handleAddMovementMins = async (mins: number) => {
    const current = todayWellness?.movementMinutes || 0;
    await upsertTodayWellness({ movementMinutes: current + mins });
    showToast({ text: `Logged +${mins} min movement.`, tone: 'success' });
  };

  const handleSaveSteps = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stepsDraft.trim()) return;
    await upsertTodayWellness({ movementSteps: Number(stepsDraft) });
    showToast({ text: 'Steps saved.', tone: 'success' });
  };

  return (
    <div className="space-y-5">
      {/* Calm Header */}
      <div className="flex items-center gap-3">
        <span className="text-3xl">{meta.emoji}</span>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
            {meta.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">{meta.subtitle}</p>
        </div>
      </div>

      {/* Fitness Quick Movement Logger */}
      {area === 'fitness' && (
        <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Today&apos;s movement</p>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 tabular-nums mt-0.5">
                {todayWellness?.movementMinutes ?? 0} min
                {todayWellness?.movementSteps
                  ? ` · ${todayWellness.movementSteps.toLocaleString('en-IN')} steps`
                  : ''}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[10, 20, 30].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => handleAddMovementMins(m)}
                className="min-h-[44px] rounded-2xl bg-[#E8F6F3] dark:bg-teal-500/15 text-[#0D766E] dark:text-teal-300 text-xs font-semibold hover:opacity-90"
              >
                + {m} min
              </button>
            ))}
          </div>

          <form onSubmit={handleSaveSteps} className="flex gap-2">
            <input
              type="number"
              min="0"
              max="60000"
              value={stepsDraft}
              onChange={(e) => setStepsDraft(e.target.value)}
              placeholder="Steps today (optional)"
              className="flex-1 min-h-[44px] px-3.5 rounded-2xl bg-[#F8FAF9] dark:bg-white/[0.04] border border-[#E5ECEA] dark:border-white/[0.08] text-sm"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-2xl bg-[#0D9488] text-white text-xs font-semibold"
            >
              Save
            </button>
          </form>
        </section>
      )}

      {/* Focused Actions */}
      <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-5 space-y-3.5">
        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          Actions
        </h2>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAddTask(taskInput);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={taskInput}
            onChange={(e) => setTaskInput(e.target.value)}
            placeholder={meta.taskPlaceholder}
            className="flex-1 min-h-[44px] px-3.5 rounded-2xl bg-[#F8FAF9] dark:bg-white/[0.04] border border-[#E5ECEA] dark:border-white/[0.08] text-sm"
          />
          <button
            type="submit"
            disabled={!taskInput.trim()}
            aria-label="Add action"
            className="min-h-[44px] min-w-[44px] rounded-2xl bg-[#0D9488] text-white flex items-center justify-center disabled:opacity-40"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>

        {areaTasks.length === 0 ? (
          <div className="flex flex-wrap gap-2 pt-1">
            {meta.starterIdeas.map((idea) => (
              <button
                key={idea}
                type="button"
                onClick={() => handleAddTask(idea)}
                className="min-h-[36px] px-3 rounded-xl bg-[#F4F7F6] dark:bg-white/[0.05] text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-teal-600"
              >
                + {idea}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {areaTasks.map((t) => {
              const done = t.status === 'completed';
              return (
                <div
                  key={t.id}
                  className="rounded-2xl bg-[#F8FAF9] dark:bg-white/[0.03] border border-[#E5ECEA] dark:border-white/[0.06] px-3.5 py-2.5 flex items-center gap-3"
                >
                  <button
                    type="button"
                    onClick={() => toggleTaskComplete(t)}
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                      done
                        ? 'bg-[#14B8A6] border-[#14B8A6] text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {done && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <span
                    className={`flex-1 text-sm ${
                      done
                        ? 'line-through text-slate-400'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {t.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteTask(t.id)}
                    aria-label="Delete"
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Private Reflections & Notes */}
      <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-5 space-y-3.5">
        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          Private Notes
        </h2>

        <form onSubmit={handleAddNote} className="space-y-2">
          <textarea
            rows={2}
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder={meta.notePlaceholder}
            className="w-full p-3.5 rounded-2xl bg-[#F8FAF9] dark:bg-white/[0.04] border border-[#E5ECEA] dark:border-white/[0.08] text-sm"
          />
          <button
            type="submit"
            disabled={!noteInput.trim()}
            className="min-h-[42px] px-4 rounded-2xl bg-[#0D9488] text-white text-xs font-semibold disabled:opacity-40"
          >
            Save note
          </button>
        </form>

        {areaNotes.length > 0 && (
          <div className="space-y-2 pt-1">
            {areaNotes.map((n) => (
              <div
                key={n.id}
                className="rounded-2xl bg-[#F8FAF9] dark:bg-white/[0.03] border border-[#E5ECEA] dark:border-white/[0.06] p-3.5 flex items-start justify-between gap-2"
              >
                <div className="space-y-1">
                  <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
                    {n.content}
                  </p>
                  <p className="text-[11px] text-slate-400">{formatDateIN(n.date)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteNote(n.id)}
                  aria-label="Delete note"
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
