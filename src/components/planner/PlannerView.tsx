import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Plus,
  Printer,
  RotateCcw,
  Search,
  SkipForward,
  Trash2,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import {
  addDays,
  analyzeMenstrualCycles,
  calculateTaskCompletion,
  formatDateIN,
  formatTime12h,
  getWeekStartMonday,
  toISODate,
} from '../../lib/utils';
import type {
  AssignedPerson,
  EnergyMode,
  QuickAddActionType,
  TaskPriority,
  TaskRecord,
  TaskRecurrence,
  TimeOfDay,
} from '../../types/models';
import { BottomSheet } from '../common/BottomSheet';

interface PlannerViewProps {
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

type PlannerMode = 'daily' | 'weekly' | 'monthly' | 'checklists';

export const PlannerView: React.FC<PlannerViewProps> = ({ onOpenQuickAdd, onOpenExport }) => {
  const {
    profile,
    tasks,
    mealPlans,
    menstrualCycles,
    phases,
    setEnergyMode,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    showToast,
  } = useAppData();

  const today = toISODate();
  const [mode, setMode] = useState<PlannerMode>('daily');
  const [selectedDate, setSelectedDate] = useState(today);
  const [monthCursor, setMonthCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  // Checklist filters
  const [checklistFilter, setChecklistFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed' | 'skipped'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Task editor / rescheduler sheets
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('Personal');
  const [editChecklistType, setEditChecklistType] = useState('daily');
  const [editPriority, setEditPriority] = useState<TaskPriority>('medium');
  const [editDueDate, setEditDueDate] = useState(today);
  const [editDueTime, setEditDueTime] = useState('');
  const [editTimeOfDay, setEditTimeOfDay] = useState<TimeOfDay>('morning');
  const [editAssignedTo, setEditAssignedTo] = useState<AssignedPerson>('self');
  const [editRecurrence, setEditRecurrence] = useState<TaskRecurrence>('none');
  const [editMinutes, setEditMinutes] = useState('15');
  const [editEssential, setEditEssential] = useState(false);

  // Energy-adaptive proposal requiring explicit user approval (Section 17)
  const [pendingAdaptProposal, setPendingAdaptProposal] = useState<TaskRecord[] | null>(null);

  const energyMode: EnergyMode = profile?.currentEnergyMode || 'normal';

  const dayTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.status !== 'cancelled' &&
          (t.dueDate === selectedDate || (!t.dueDate && selectedDate === today))
      ),
    [tasks, selectedDate, today]
  );

  const overdueTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.status === 'pending' &&
          Boolean(t.dueDate) &&
          (t.dueDate as string) < today
      ),
    [tasks, today]
  );

  // Detect exact time conflicts on selectedDate
  const timeConflicts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of dayTasks) {
      if (t.dueTime && t.status !== 'completed' && t.status !== 'skipped') {
        counts.set(t.dueTime, (counts.get(t.dueTime) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .filter(([, count]) => count > 1)
      .map(([tm]) => tm);
  }, [dayTasks]);

  const handleSelectEnergyMode = async (nextMode: EnergyMode) => {
    await setEnergyMode(nextMode);
    if (nextMode === 'low') {
      const movable = dayTasks.filter(
        (t) => t.status === 'pending' && !t.isEssential && t.category !== 'Health'
      );
      if (movable.length > 0) {
        setPendingAdaptProposal(movable);
      }
    } else {
      setPendingAdaptProposal(null);
    }
  };

  const handleApproveLowEnergyShift = async () => {
    if (!pendingAdaptProposal) return;
    const tomorrow = addDays(selectedDate, 1);
    for (const tk of pendingAdaptProposal) {
      await updateTask(tk.id, { dueDate: tomorrow });
    }
    setPendingAdaptProposal(null);
    showToast({
      text: `Moved ${pendingAdaptProposal.length} non-essential tasks to ${formatDateIN(tomorrow)}. Essential & health tasks stayed in place.`,
      tone: 'success',
    });
  };

  const handleCarryForwardOverdue = async () => {
    for (const tk of overdueTasks) {
      await updateTask(tk.id, { dueDate: today });
    }
    showToast({
      text: `Carried ${overdueTasks.length} pending item(s) forward to today.`,
      tone: 'success',
    });
  };

  const openTaskEditor = (tk: TaskRecord) => {
    setEditingTask(tk);
    setEditTitle(tk.title);
    setEditCategory(tk.category);
    setEditChecklistType(tk.checklistType || 'daily');
    setEditPriority(tk.priority);
    setEditDueDate(tk.dueDate || selectedDate);
    setEditDueTime(tk.dueTime || '');
    setEditTimeOfDay(tk.timeOfDay || 'unscheduled');
    setEditAssignedTo(tk.assignedTo || 'self');
    setEditRecurrence(tk.recurrence || 'none');
    setEditMinutes(String(tk.estimatedMinutes ?? 15));
    setEditEssential(Boolean(tk.isEssential));
  };

  const handleSaveTaskEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask || !editTitle.trim()) return;
    await updateTask(editingTask.id, {
      title: editTitle.trim().slice(0, 200),
      category: editCategory,
      checklistType: editChecklistType,
      priority: editPriority,
      dueDate: editDueDate,
      dueTime: editDueTime,
      timeOfDay: editTimeOfDay,
      assignedTo: editAssignedTo,
      recurrence: editRecurrence,
      estimatedMinutes: Number(editMinutes) || 15,
      isEssential: editEssential,
    });
    setEditingTask(null);
    showToast({ text: 'Task updated.', tone: 'success' });
  };

  const handleDuplicateTask = async (tk: TaskRecord) => {
    await addTask({
      title: `${tk.title} (copy)`.slice(0, 200),
      description: tk.description,
      category: tk.category,
      checklistType: tk.checklistType,
      priority: tk.priority,
      estimatedMinutes: tk.estimatedMinutes,
      dueDate: addDays(tk.dueDate || today, 1),
      dueTime: tk.dueTime,
      timeOfDay: tk.timeOfDay,
      assignedTo: tk.assignedTo,
      status: 'pending',
      recurrence: tk.recurrence,
      linkedPhaseId: tk.linkedPhaseId,
      energyLevel: tk.energyLevel,
      isEssential: tk.isEssential,
    });
  };

  // Weekly planner dates (Mon..Sun containing selectedDate)
  const weekStart = getWeekStartMonday(selectedDate);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  );

  // Monthly calendar days
  const monthGrid = useMemo(() => {
    const first = new Date(monthCursor.year, monthCursor.month, 1);
    const startOffset = (first.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(monthCursor.year, monthCursor.month + 1, 0).getDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(
        `${monthCursor.year}-${String(monthCursor.month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      );
    }
    return cells;
  }, [monthCursor]);

  const cycleSummary = useMemo(
    () => analyzeMenstrualCycles(menstrualCycles, today),
    [menstrualCycles, today]
  );

  // Master checklist filtered list
  const filteredChecklist = useMemo(() => {
    return tasks.filter((t) => {
      if (t.status === 'cancelled') return false;
      if (checklistFilter !== 'all') {
        const matchType =
          t.checklistType.toLowerCase() === checklistFilter.toLowerCase() ||
          t.category.toLowerCase() === checklistFilter.toLowerCase();
        if (!matchType) return false;
      }
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (
          !t.title.toLowerCase().includes(q) &&
          !(t.category || '').toLowerCase().includes(q) &&
          !(t.description || '').toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [tasks, checklistFilter, statusFilter, searchQuery]);

  const renderTaskCard = (tk: TaskRecord) => {
    const done = tk.status === 'completed';
    const skipped = tk.status === 'skipped';
    return (
      <div
        key={tk.id}
        className="flex items-start gap-3 py-3 border-b last:border-b-0 border-[#E2E8F0] dark:border-slate-800"
      >
        <button
          type="button"
          onClick={() => toggleTaskComplete(tk)}
          aria-label={done ? `Undo ${tk.title}` : `Complete ${tk.title}`}
          className="min-h-[44px] min-w-[44px] -ml-2 -my-1 flex items-center justify-center shrink-0"
        >
          <span
            className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center ${
              done
                ? 'bg-[#16A34A] border-[#16A34A] text-white'
                : 'border-slate-300 dark:border-slate-600'
            }`}
          >
            {done && <Check className="w-4 h-4" />}
          </span>
        </button>

        <button
          type="button"
          onClick={() => openTaskEditor(tk)}
          className="flex-1 min-w-0 text-left pt-0.5"
        >
          <p
            className={`text-sm font-medium leading-snug ${
              done || skipped
                ? 'line-through text-[#64748B]'
                : 'text-[#334155] dark:text-slate-100'
            }`}
          >
            {tk.title}
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
            <span>{tk.category}</span>
            {tk.dueTime && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatTime12h(tk.dueTime)}</span>
              </>
            )}
            {tk.estimatedMinutes ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{tk.estimatedMinutes}m</span>
              </>
            ) : null}
            {tk.assignedTo && tk.assignedTo !== 'self' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="capitalize">{tk.assignedTo}</span>
              </>
            )}
            {skipped && (
              <>
                <span aria-hidden="true">·</span>
                <span>Skipped</span>
              </>
            )}
          </p>
        </button>

        <div className="flex items-center shrink-0">
          {!done && !skipped && (
            <button
              type="button"
              onClick={() =>
                updateTask(tk.id, { dueDate: addDays(tk.dueDate || selectedDate, 1) }, `Moved "${tk.title}" to tomorrow`)
              }
              title="Move to tomorrow"
              aria-label={`Move ${tk.title} to tomorrow`}
              className="min-h-[40px] px-2 rounded-lg text-xs text-[#64748B] hover:text-[#0D9488]"
            >
              +1d
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              onOpenQuickAdd('note', {
                module: tk.category,
                linkedEntityType: 'task',
                linkedEntityId: tk.id,
                linkedEntityTitle: tk.title,
              })
            }
            aria-label={`Add note to ${tk.title}`}
            className="min-h-[40px] min-w-[36px] flex items-center justify-center text-[#64748B] hover:text-[#0D9488]"
          >
            <FileText className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              onOpenQuickAdd('reminder', {
                module: tk.category,
                linkedEntityType: 'task',
                linkedEntityId: tk.id,
                linkedEntityTitle: tk.title,
              })
            }
            aria-label={`Reminder for ${tk.title}`}
            className="min-h-[40px] min-w-[36px] flex items-center justify-center text-[#64748B] hover:text-[#D97706]"
          >
            <Bell className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#334155] dark:text-slate-100">
            Planner & Checklists
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Single unified task list across Daily, Weekly, Monthly & Roadmap views.
          </p>
        </div>
        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" /> Print
          </button>
          <button
            type="button"
            onClick={onOpenExport}
            className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium"
          >
            PDF Export
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickAdd('task')}
            className="min-h-[44px] px-4 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Add task
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 no-print">
        {(
          [
            ['daily', 'Daily'],
            ['weekly', 'Weekly'],
            ['monthly', 'Monthly'],
            ['checklists', 'Checklists'],
          ] as [PlannerMode, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            className={`min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              mode === id
                ? 'bg-white dark:bg-slate-800 text-[#0D766E] dark:text-teal-300 shadow-xs'
                : 'text-[#64748B] dark:text-slate-400 hover:text-[#334155]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* DAILY VIEW */}
      {mode === 'daily' && (
        <div className="space-y-4">
          {/* Date navigation + Energy-based Adaptive Mode */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedDate((d) => addDays(d, -1))}
                  aria-label="Previous day"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-slate-700"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-medium"
                />
                <button
                  type="button"
                  onClick={() => setSelectedDate((d) => addDays(d, 1))}
                  aria-label="Next day"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-slate-700"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                {selectedDate !== today && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate(today)}
                    className="min-h-[44px] px-3 rounded-xl text-xs font-semibold text-[#0D766E] dark:text-teal-400"
                  >
                    Today
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {(['low', 'normal', 'high'] as EnergyMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleSelectEnergyMode(m)}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold capitalize border ${
                      energyMode === m
                        ? 'bg-[#EAF5F2] dark:bg-teal-950/60 border-[#0D9488] text-[#0D766E] dark:text-teal-300'
                        : 'border-[#E2E8F0] dark:border-slate-700 text-[#64748B]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {pendingAdaptProposal && (
              <div className="rounded-xl bg-[#EAF5F2] dark:bg-teal-950/40 border border-[#0D9488]/30 p-3.5 space-y-2.5">
                <p className="text-sm font-medium text-[#0D766E] dark:text-teal-200">
                  Low-energy day adjustment (approval required)
                </p>
                <p className="text-xs text-[#334155] dark:text-slate-300">
                  Would you like to move {pendingAdaptProposal.length} non-essential task(s) to tomorrow? Essential, health, and children’s core tasks will stay untouched.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleApproveLowEnergyShift}
                    className="min-h-[40px] px-4 rounded-xl bg-[#0D9488] text-white text-xs font-semibold"
                  >
                    Approve & move to tomorrow
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingAdaptProposal(null)}
                    className="min-h-[40px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
                  >
                    Keep my current plan
                  </button>
                </div>
              </div>
            )}

            {timeConflicts.length > 0 && (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Schedule overlap detected at {timeConflicts.map(formatTime12h).join(', ')}. Tap a task to reschedule.
                </span>
              </div>
            )}

            {overdueTasks.length > 0 && selectedDate === today && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] dark:border-slate-800 text-xs">
                <span className="text-[#64748B] dark:text-slate-400">
                  {overdueTasks.length} earlier pending task(s) can be carried forward calmly.
                </span>
                <button
                  type="button"
                  onClick={handleCarryForwardOverdue}
                  className="min-h-[36px] px-3 rounded-lg bg-[#EAF5F2] dark:bg-teal-950/50 text-[#0D766E] dark:text-teal-300 font-semibold inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Carry forward to today
                </button>
              </div>
            )}
          </div>

          {/* Time-block sections */}
          {(
            [
              ['morning', 'Morning activities'],
              ['afternoon', 'Afternoon activities'],
              ['evening', 'Evening activities'],
              ['unscheduled', 'Flexible / Unscheduled'],
            ] as [TimeOfDay, string][]
          ).map(([block, heading]) => {
            const list = dayTasks.filter((t) => (t.timeOfDay || 'unscheduled') === block);
            if (list.length === 0 && block === 'unscheduled') return null;
            return (
              <section
                key={block}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4 sm:p-5"
              >
                <div className="flex items-center justify-between mb-1">
                  <h2 className="text-sm font-semibold text-[#334155] dark:text-slate-100">
                    {heading}
                  </h2>
                  <span className="text-xs tabular-nums text-[#64748B]">{list.length}</span>
                </div>
                {list.length === 0 ? (
                  <p className="text-xs text-[#64748B] dark:text-slate-400 py-2">
                    Nothing scheduled for {heading.toLowerCase()}.
                  </p>
                ) : (
                  <div>{list.map(renderTaskCard)}</div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* WEEKLY VIEW */}
      {mode === 'weekly' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-4">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => addDays(d, -7))}
              aria-label="Previous week"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-slate-700"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="text-center">
              <p className="text-sm font-semibold text-[#334155] dark:text-slate-100">
                {formatDateIN(weekDays[0])} – {formatDateIN(weekDays[6])}
              </p>
              <p className="text-xs text-[#64748B]">Weekly priorities, meals & routines</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedDate((d) => addDays(d, 7))}
              aria-label="Next week"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-slate-700"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {weekDays.map((iso, idx) => {
              const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
              const items = tasks.filter((t) => t.dueDate === iso && t.status !== 'cancelled');
              const comp = calculateTaskCompletion(items);
              const dayMeals = mealPlans.filter((m) => m.date === iso || (m.weekStartDate === weekStart && m.dayOfWeek === idx));
              return (
                <div
                  key={iso}
                  className={`rounded-2xl bg-white dark:bg-slate-900 border p-4 space-y-2.5 ${
                    iso === today
                      ? 'border-[#0D9488]'
                      : 'border-[#E2E8F0] dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDate(iso);
                        setMode('daily');
                      }}
                      className="text-left"
                    >
                      <p className="text-sm font-semibold text-[#334155] dark:text-slate-100">
                        {dayNames[idx]} · {formatDateIN(iso)}
                      </p>
                    </button>
                    <span className="text-xs font-medium tabular-nums text-[#0D766E] dark:text-teal-400">
                      {comp.completed}/{comp.applicable}
                    </span>
                  </div>
                  {items.length === 0 ? (
                    <p className="text-xs text-[#64748B]">No scheduled tasks</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {items.slice(0, 4).map((tk) => (
                        <li key={tk.id} className="text-xs flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              tk.status === 'completed' ? 'bg-[#16A34A]' : 'bg-[#0D9488]'
                            }`}
                          />
                          <span
                            className={`truncate ${
                              tk.status === 'completed' ? 'line-through text-[#64748B]' : ''
                            }`}
                          >
                            {tk.title}
                          </span>
                        </li>
                      ))}
                      {items.length > 4 && (
                        <li className="text-xs text-[#64748B]">+{items.length - 4} more</li>
                      )}
                    </ul>
                  )}
                  {dayMeals.length > 0 && (
                    <p className="text-[11px] text-[#64748B] pt-1.5 border-t border-[#E2E8F0] dark:border-slate-800 truncate">
                      Meals: {dayMeals.map((m) => m.title).join(' · ')}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MONTHLY VIEW */}
      {mode === 'monthly' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                setMonthCursor((c) =>
                  c.month === 0 ? { year: c.year - 1, month: 11 } : { year: c.year, month: c.month - 1 }
                )
              }
              aria-label="Previous month"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-slate-700"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
              {new Date(monthCursor.year, monthCursor.month, 1).toLocaleString('en-IN', {
                month: 'long',
                year: 'numeric',
              })}
            </h2>
            <button
              type="button"
              onClick={() =>
                setMonthCursor((c) =>
                  c.month === 11 ? { year: c.year + 1, month: 0 } : { year: c.year, month: c.month + 1 }
                )
              }
              aria-label="Next month"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-slate-700"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-[#64748B]">
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
              <div key={i} className="py-1">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {monthGrid.map((iso, idx) => {
              if (!iso) return <div key={`empty_${idx}`} className="h-14" />;
              const count = tasks.filter((t) => t.dueDate === iso && t.status !== 'cancelled').length;
              const isMilestone = phases.some((p) => p.targetDate === iso);
              const isEstPeriod =
                cycleSummary.estimatedNextRangeStart &&
                cycleSummary.estimatedNextRangeEnd &&
                iso >= cycleSummary.estimatedNextRangeStart &&
                iso <= cycleSummary.estimatedNextRangeEnd;
              const isToday = iso === today;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    setSelectedDate(iso);
                    setMode('daily');
                  }}
                  className={`h-14 rounded-xl border p-1 flex flex-col items-center justify-between text-xs transition-colors ${
                    isToday
                      ? 'border-[#0D9488] bg-[#EAF5F2] dark:bg-teal-950/50 font-bold text-[#0D766E] dark:text-teal-200'
                      : 'border-[#E2E8F0] dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <span className="tabular-nums">{parseInt(iso.slice(8, 10), 10)}</span>
                  <span className="text-[10px] tabular-nums text-[#64748B] truncate max-w-full">
                    {count > 0 ? `${count}t` : ''}
                    {isMilestone ? ' ★' : ''}
                    {isEstPeriod ? ' •' : ''}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Tap any day to open its Daily Planner · <span className="font-medium">t</span> = tasks · ★ = phase target · • = estimated period window (only shown when ≥2 cycles logged)
          </p>
        </div>
      )}

      {/* MASTER CHECKLISTS VIEW */}
      {mode === 'checklists' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search checklists and tasks..."
                className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['all', 'daily', 'phase', 'Health', 'Sleep', 'Caffeine', 'Nutrition', 'Children', 'Household', 'Relationship', 'Wellness'].map(
                (f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setChecklistFilter(f)}
                    className={`min-h-[36px] px-3 rounded-xl text-xs font-medium capitalize border ${
                      checklistFilter === f
                        ? 'bg-[#EAF5F2] dark:bg-teal-950/60 border-[#0D9488] text-[#0D766E] dark:text-teal-300'
                        : 'border-[#E2E8F0] dark:border-slate-700 text-[#64748B]'
                    }`}
                  >
                    {f}
                  </button>
                )
              )}
            </div>

            <div className="flex gap-2 pt-1">
              {(['all', 'pending', 'completed', 'skipped'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium capitalize ${
                    statusFilter === s
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-[#64748B]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4 sm:p-5">
            {filteredChecklist.length === 0 ? (
              <p className="text-sm text-center text-[#64748B] py-6">
                No matching tasks found. Adjust your filters or add a new task.
              </p>
            ) : (
              <div>{filteredChecklist.map(renderTaskCard)}</div>
            )}
          </div>
        </div>
      )}

      {/* Edit / Manage Task Bottom Sheet */}
      <BottomSheet
        open={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        title="Edit task"
        subtitle="Changes automatically sync across Today, Planner, Checklists & Roadmap"
      >
        {editingTask && (
          <form onSubmit={handleSaveTaskEdit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">Task title *</label>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Due date</label>
                <input
                  type="date"
                  value={editDueDate}
                  onChange={(e) => setEditDueDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Due time (optional)</label>
                <input
                  type="time"
                  value={editDueTime}
                  onChange={(e) => setEditDueTime(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Time of day</label>
                <select
                  value={editTimeOfDay}
                  onChange={(e) => setEditTimeOfDay(e.target.value as TimeOfDay)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                >
                  <option value="morning">Morning</option>
                  <option value="afternoon">Afternoon</option>
                  <option value="evening">Evening</option>
                  <option value="unscheduled">Unscheduled</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Assigned to</label>
                <select
                  value={editAssignedTo}
                  onChange={(e) => setEditAssignedTo(e.target.value as AssignedPerson)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                >
                  <option value="self">Self</option>
                  <option value="partner">Partner</option>
                  <option value="shared">Shared</option>
                  <option value="external">External help</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Priority</label>
                <select
                  value={editPriority}
                  onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-sm"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Recurrence</label>
                <select
                  value={editRecurrence}
                  onChange={(e) => setEditRecurrence(e.target.value as TaskRecurrence)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-sm"
                >
                  <option value="none">One-time</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Minutes</label>
                <input
                  type="number"
                  min={1}
                  max={480}
                  value={editMinutes}
                  onChange={(e) => setEditMinutes(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-sm"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={editEssential}
                onChange={(e) => setEditEssential(e.target.checked)}
                className="h-4 w-4 accent-[#0D9488]"
              />
              <span>Essential task (protected on Low Energy days)</span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    await handleDuplicateTask(editingTask);
                    setEditingTask(null);
                  }}
                  className="min-h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" /> Duplicate
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await updateTask(editingTask.id, { status: 'skipped' }, `Skipped "${editingTask.title}"`);
                    setEditingTask(null);
                  }}
                  className="min-h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1"
                >
                  <SkipForward className="w-3.5 h-3.5" /> Skip
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteTask(editingTask.id);
                    setEditingTask(null);
                  }}
                  className="min-h-[40px] px-3 rounded-xl border border-red-200 dark:border-red-900/50 text-xs font-medium text-[#DC2626] inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold"
              >
                Save task
              </button>
            </div>
          </form>
        )}
      </BottomSheet>
    </div>
  );
};
