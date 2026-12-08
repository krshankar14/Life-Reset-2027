import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  SkipForward,
  Trash2,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import {
  addDays,
  calculateTaskCompletion,
  formatDateIN,
  getWeekStartMonday,
  toISODate,
} from '../../lib/utils';
import type {
  QuickAddActionType,
  TaskRecord,
  TimeOfDay,
} from '../../types/models';
import { BottomSheet } from '../common/BottomSheet';

interface PlannerViewProps {
  initialMode?: 'daily' | 'weekly' | 'checklists';
  onOpenQuickAdd: (
    action: QuickAddActionType,
    linkedContext?: {
      module?: string;
      linkedEntityType?: string;
      linkedEntityId?: string;
      linkedEntityTitle?: string;
    }
  ) => void;
  onOpenExport: () => void;
}

type PlannerMode = 'daily' | 'weekly' | 'checklists';

const TIME_BLOCKS: { id: TimeOfDay; emoji: string; label: string }[] = [
  { id: 'morning', emoji: '🌅', label: 'Morning' },
  { id: 'afternoon', emoji: '☀️', label: 'Afternoon' },
  { id: 'evening', emoji: '🌙', label: 'Evening' },
  { id: 'unscheduled', emoji: '🌿', label: 'Anytime' },
];

export const PlannerView: React.FC<PlannerViewProps> = ({
  initialMode = 'daily',
  onOpenQuickAdd,
}) => {
  const {
    profile,
    tasks,
    toggleTaskComplete,
    updateTask,
    deleteTask,
    addTask,
    showToast,
  } = useAppData();

  const [mode, setMode] = useState<PlannerMode>(initialMode);
  const [selectedDate, setSelectedDate] = useState(toISODate());
  const [selectedTask, setSelectedTask] = useState<TaskRecord | null>(null);
  const [quickTitle, setQuickTitle] = useState('');
  const [lowEnergyFilter, setLowEnergyFilter] = useState(
    profile?.currentEnergyMode === 'low'
  );

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const today = toISODate();
  const weekStart = getWeekStartMonday(selectedDate);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  );

  const dayTasks = useMemo(() => {
    return tasks
      .filter((t) => {
        if (t.status === 'cancelled') return false;
        const dueMatch =
          t.dueDate === selectedDate ||
          (selectedDate === today && t.recurrence === 'daily');
        if (!dueMatch) return false;
        if (lowEnergyFilter && !t.isEssential && t.priority !== 'high') return false;
        return true;
      })
      .sort((a, b) => Number(a.status === 'completed') - Number(b.status === 'completed'));
  }, [tasks, selectedDate, today, lowEnergyFilter]);

  const dayStats = useMemo(() => calculateTaskCompletion(dayTasks), [dayTasks]);

  const checklistTasks = useMemo(() => {
    return tasks
      .filter((t) => t.status !== 'cancelled')
      .sort((a, b) => Number(a.status === 'completed') - Number(b.status === 'completed'));
  }, [tasks]);

  const handleQuickInlineAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    await addTask({
      title: quickTitle.trim(),
      category: 'Wellness',
      checklistType: mode === 'checklists' ? 'master' : 'daily',
      priority: 'medium',
      dueDate: selectedDate,
      timeOfDay: 'unscheduled',
      assignedTo: 'self',
      status: 'pending',
      recurrence: 'none',
      energyLevel: 'normal',
      isEssential: false,
    });
    setQuickTitle('');
  };

  const handleSkipTask = async (task: TaskRecord) => {
    await updateTask(task.id, { status: 'skipped', skipReason: 'Rest / rescheduled' }, `Skipped "${task.title}"`);
    setSelectedTask(null);
  };

  const handleMoveTomorrow = async (task: TaskRecord) => {
    const next = addDays(task.dueDate || today, 1);
    await updateTask(task.id, { dueDate: next, status: 'pending' });
    showToast({ text: `Moved to ${formatDateIN(next)}`, tone: 'success' });
    setSelectedTask(null);
  };

  const renderTaskRow = (task: TaskRecord) => {
    const done = task.status === 'completed';
    const skipped = task.status === 'skipped';
    return (
      <div
        key={task.id}
        className={`rounded-2xl border px-3.5 py-3 flex items-center gap-3 transition-all ${
          done
            ? 'bg-[#E8F6F3]/60 dark:bg-teal-950/25 border-teal-500/25'
            : skipped
              ? 'bg-slate-50 dark:bg-white/[0.02] border-[#E5ECEA] dark:border-white/[0.06] opacity-60'
              : 'bg-white dark:bg-[#13181C] border-[#E5ECEA] dark:border-white/[0.08]'
        }`}
      >
        <button
          type="button"
          onClick={() => toggleTaskComplete(task)}
          aria-label={done ? 'Mark incomplete' : 'Mark complete'}
          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
            done
              ? 'bg-[#14B8A6] border-[#14B8A6] text-white'
              : 'border-slate-300 dark:border-slate-600 hover:border-teal-400'
          }`}
        >
          {done && <Check className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => setSelectedTask(task)}
          className="flex-1 min-w-0 text-left"
        >
          <p
            className={`text-sm font-medium leading-snug ${
              done || skipped
                ? 'line-through text-slate-400 dark:text-slate-500'
                : 'text-slate-800 dark:text-slate-100'
            }`}
          >
            {task.title}
          </p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
            {task.category}
            {task.estimatedMinutes ? ` · ${task.estimatedMinutes}m` : ''}
            {skipped ? ' · Skipped' : ''}
          </p>
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header + Segmented Control */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
          {mode === 'checklists' ? 'Checklists' : 'Planner'}
        </h1>

        <div className="inline-flex rounded-2xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-1">
          {(
            [
              { id: 'daily', label: 'Today' },
              { id: 'weekly', label: 'Week' },
              { id: 'checklists', label: 'Checklists' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold transition-all ${
                mode === m.id
                  ? 'bg-[#14B8A6] text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Inline Add Bar */}
      <form onSubmit={handleQuickInlineAdd} className="flex gap-2">
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Add a calm next step…"
          className="flex-1 min-h-[48px] px-4 rounded-2xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
        />
        <button
          type="submit"
          disabled={!quickTitle.trim()}
          aria-label="Add task"
          className="min-h-[48px] min-w-[48px] rounded-2xl bg-[#0D9488] hover:bg-[#0F766E] text-white flex items-center justify-center disabled:opacity-40 transition-colors"
        >
          <Plus className="w-5 h-5" />
        </button>
      </form>

      {/* DAILY VIEW */}
      {mode === 'daily' && (
        <div className="space-y-4">
          {/* Date Strip + Calm Pace Toggle */}
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] px-3 py-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedDate(addDays(selectedDate, -1))}
                aria-label="Previous day"
                className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(today)}
                className="px-2 text-sm font-semibold text-slate-800 dark:text-slate-100"
              >
                {selectedDate === today ? 'Today' : formatDateIN(selectedDate)}
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(addDays(selectedDate, 1))}
                aria-label="Next day"
                className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setLowEnergyFilter((v) => !v)}
              className={`min-h-[34px] px-3 rounded-xl text-xs font-medium transition-colors ${
                lowEnergyFilter
                  ? 'bg-[#E8F6F3] dark:bg-teal-500/20 text-[#0D766E] dark:text-teal-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {lowEnergyFilter ? '😴 Essentials only' : '🌿 All tasks'}
            </button>
          </div>

          {/* Minimal Progress Line */}
          {dayStats.applicable > 0 && (
            <div className="flex items-center gap-3 px-1">
              <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#14B8A6] transition-all"
                  style={{ width: `${dayStats.percentage ?? 0}%` }}
                />
              </div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                {dayStats.completed}/{dayStats.applicable} done
              </span>
            </div>
          )}

          {dayTasks.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-8 text-center space-y-2">
              <p className="text-2xl">🌿</p>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Nothing scheduled here yet
              </p>
              <button
                type="button"
                onClick={() => onOpenQuickAdd('task')}
                className="text-xs font-semibold text-[#0D9488] dark:text-teal-400"
              >
                + Add a gentle action
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {TIME_BLOCKS.map((block) => {
                const items = dayTasks.filter(
                  (t) => (t.timeOfDay || 'unscheduled') === block.id
                );
                if (items.length === 0) return null;
                return (
                  <div key={block.id} className="space-y-2">
                    <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 px-1 flex items-center gap-1.5">
                      <span>{block.emoji}</span>
                      <span>{block.label}</span>
                    </p>
                    <div className="space-y-2">{items.map(renderTaskRow)}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* WEEKLY VIEW */}
      {mode === 'weekly' && (
        <div className="space-y-3">
          <div className="grid grid-cols-7 gap-1.5">
            {weekDays.map((iso) => {
              const dt = new Date(`${iso}T12:00:00`);
              const dayShort = dt.toLocaleDateString('en-IN', { weekday: 'short' });
              const count = tasks.filter(
                (t) => t.dueDate === iso && t.status !== 'completed' && t.status !== 'cancelled'
              ).length;
              const active = iso === selectedDate;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDate(iso)}
                  className={`min-h-[64px] rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all ${
                    active
                      ? 'bg-[#14B8A6] border-[#14B8A6] text-white'
                      : 'bg-white dark:bg-[#13181C] border-[#E5ECEA] dark:border-white/[0.08] text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span className="text-[10px] opacity-80">{dayShort}</span>
                  <span className="text-sm font-bold tabular-nums">{iso.slice(8)}</span>
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      count > 0
                        ? active
                          ? 'bg-white'
                          : 'bg-[#14B8A6]'
                        : 'bg-transparent'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            {dayTasks.length === 0 ? (
              <p className="text-center text-sm text-slate-400 py-6">
                Open day · {formatDateIN(selectedDate)}
              </p>
            ) : (
              dayTasks.map(renderTaskRow)
            )}
          </div>
        </div>
      )}

      {/* CHECKLISTS VIEW */}
      {mode === 'checklists' && (
        <div className="space-y-2">
          {checklistTasks.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-8 text-center space-y-2">
              <p className="text-2xl">✅</p>
              <p className="text-sm text-slate-500">Your checklist is empty.</p>
            </div>
          ) : (
            checklistTasks.map(renderTaskRow)
          )}
        </div>
      )}

      {/* Clean Task Action Sheet (instead of cluttering every row with buttons!) */}
      <BottomSheet
        open={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        title={selectedTask?.title || 'Task'}
      >
        {selectedTask && (
          <div className="space-y-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {selectedTask.category}
              {selectedTask.dueDate ? ` · ${formatDateIN(selectedTask.dueDate)}` : ''}
              {selectedTask.estimatedMinutes ? ` · ${selectedTask.estimatedMinutes} min` : ''}
            </p>
            {selectedTask.description && (
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {selectedTask.description}
              </p>
            )}

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={async () => {
                  await toggleTaskComplete(selectedTask);
                  setSelectedTask(null);
                }}
                className="min-h-[48px] rounded-2xl bg-[#0D9488] text-white text-sm font-semibold"
              >
                {selectedTask.status === 'completed' ? 'Mark as pending' : 'Mark completed'}
              </button>
              <button
                type="button"
                onClick={() => handleMoveTomorrow(selectedTask)}
                className="min-h-[46px] rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.06] text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                📅 Move to tomorrow
              </button>
              <button
                type="button"
                onClick={() => handleSkipTask(selectedTask)}
                className="min-h-[46px] rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.06] text-sm font-medium text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5"
              >
                <SkipForward className="w-4 h-4" /> Skip guilt-free
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteTask(selectedTask.id);
                  setSelectedTask(null);
                }}
                className="min-h-[46px] rounded-2xl text-sm font-medium text-rose-500 inline-flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" /> Delete task
              </button>
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  );
};
