import React, { useState } from 'react';
import {
  Bell,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  FileText,
  Pause,
  Play,
  Plus,
  SkipForward,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import {
  calculateTaskCompletion,
  formatDateIN,
  makeSafeId,
  toISODate,
} from '../../lib/utils';
import type { QuickAddActionType, TaskRecord, TransformationPhase } from '../../types/models';
import { BottomSheet } from '../common/BottomSheet';

interface RoadmapViewProps {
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

export const RoadmapView: React.FC<RoadmapViewProps> = ({ onOpenQuickAdd }) => {
  const { phases, tasks, updatePhase, addTask, toggleTaskComplete, updateTask, showToast } =
    useAppData();

  const [expandedId, setExpandedId] = useState<string>(
    phases.find((p) => p.status === 'active')?.id || phases[0]?.id || 'phase_1'
  );
  const [editingPhase, setEditingPhase] = useState<TransformationPhase | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editTargetDate, setEditTargetDate] = useState('');
  const [editEffort, setEditEffort] = useState('');
  const [editNotes, setEditNotes] = useState('');

  const [newMilestoneText, setNewMilestoneText] = useState('');
  const [newTaskText, setNewTaskText] = useState('');
  const [skippingTask, setSkippingTask] = useState<TaskRecord | null>(null);
  const [skipReason, setSkipReason] = useState('');

  const openEditPhase = (p: TransformationPhase) => {
    setEditingPhase(p);
    setEditTitle(p.title);
    setEditTargetDate(p.targetDate || '');
    setEditEffort(p.estimatedEffort || '');
    setEditNotes(p.notes || '');
  };

  const handleSavePhaseEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPhase || !editTitle.trim()) return;
    await updatePhase(editingPhase.id, {
      title: editTitle.trim().slice(0, 160),
      targetDate: editTargetDate || '',
      estimatedEffort: editEffort.trim().slice(0, 80),
      notes: editNotes.trim().slice(0, 2000),
    });
    setEditingPhase(null);
  };

  const handleTogglePhaseStatus = async (
    p: TransformationPhase,
    nextStatus: TransformationPhase['status']
  ) => {
    await updatePhase(p.id, { status: nextStatus });
  };

  const handleToggleMilestone = async (p: TransformationPhase, milestoneId: string) => {
    const nextMilestones = (p.milestones || []).map((m) =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );
    await updatePhase(p.id, { milestones: nextMilestones });
  };

  const handleAddMilestone = async (p: TransformationPhase) => {
    if (!newMilestoneText.trim()) return;
    const current = p.milestones || [];
    if (current.length >= 30) {
      showToast({ text: 'Maximum 30 milestones per phase reached.', tone: 'info' });
      return;
    }
    await updatePhase(p.id, {
      milestones: [
        ...current,
        {
          id: makeSafeId('ms'),
          title: newMilestoneText.trim().slice(0, 160),
          completed: false,
          targetDate: p.targetDate || toISODate(),
        },
      ],
    });
    setNewMilestoneText('');
  };

  const handleAddPhaseTask = async (p: TransformationPhase) => {
    if (!newTaskText.trim()) return;
    await addTask({
      title: newTaskText.trim().slice(0, 200),
      category: `Phase ${p.phaseNumber}`,
      checklistType: 'phase',
      priority: 'medium',
      estimatedMinutes: 20,
      dueDate: toISODate(),
      timeOfDay: 'unscheduled',
      assignedTo: 'self',
      status: 'pending',
      recurrence: 'none',
      linkedPhaseId: p.id,
      energyLevel: 'normal',
      isEssential: false,
    });
    setNewTaskText('');
  };

  const handleConfirmSkip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!skippingTask) return;
    await updateTask(
      skippingTask.id,
      { status: 'skipped', skipReason: skipReason.trim().slice(0, 300) },
      `Skipped "${skippingTask.title}"`
    );
    setSkippingTask(null);
    setSkipReason('');
  };

  const overallCompletion = calculateTaskCompletion(tasks.filter((t) => Boolean(t.linkedPhaseId)));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#334155] dark:text-slate-100">
            Life Transformation Roadmap
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
            Seven gradual phases—multiple phases can run concurrently, and urgent health or family actions are never locked.
          </p>
        </div>
        <div className="text-right">
          <p className="text-xl font-bold tabular-nums text-[#0D766E] dark:text-teal-400">
            {overallCompletion.percentage !== null ? `${overallCompletion.percentage}%` : '—'}
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            {overallCompletion.completed}/{overallCompletion.applicable} roadmap actions
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {phases.map((phase) => {
          const isOpen = expandedId === phase.id;
          const phaseTasks = tasks.filter((t) => t.linkedPhaseId === phase.id);
          const stats = calculateTaskCompletion(phaseTasks);
          const completedMilestones = (phase.milestones || []).filter((m) => m.completed).length;
          const totalMilestones = (phase.milestones || []).length;

          const statusLabel =
            phase.status === 'active'
              ? 'Active'
              : phase.status === 'completed'
                ? 'Completed'
                : phase.status === 'paused'
                  ? 'Paused'
                  : 'Upcoming';

          const statusTextColor =
            phase.status === 'active'
              ? 'text-[#0D766E] dark:text-teal-400'
              : phase.status === 'completed'
                ? 'text-[#16A34A]'
                : phase.status === 'paused'
                  ? 'text-[#D97706]'
                  : 'text-[#64748B] dark:text-slate-400';

          return (
            <section
              key={phase.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? '' : phase.id)}
                className="w-full p-4 sm:p-5 text-left flex items-start justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[#0D766E] dark:text-teal-400">
                      Phase {phase.phaseNumber}
                    </span>
                    <span aria-hidden="true" className="text-[#64748B]">·</span>
                    <span className="text-[#64748B] dark:text-slate-400">{phase.timeline}</span>
                    <span aria-hidden="true" className="text-[#64748B]">·</span>
                    <span className={`font-semibold ${statusTextColor}`}>{statusLabel}</span>
                    {phase.targetDate && (
                      <>
                        <span aria-hidden="true" className="text-[#64748B]">·</span>
                        <span className="text-[#64748B] dark:text-slate-400">
                          Target {formatDateIN(phase.targetDate)}
                        </span>
                      </>
                    )}
                  </div>
                  <h2 className="text-base sm:text-lg font-semibold text-[#334155] dark:text-slate-100">
                    {phase.title}
                  </h2>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0D9488] transition-all"
                        style={{ width: `${stats.percentage ?? 0}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium tabular-nums text-[#64748B] dark:text-slate-400 whitespace-nowrap">
                      {stats.completed}/{stats.applicable} tasks · {completedMilestones}/{totalMilestones} milestones
                    </span>
                  </div>
                </div>
                <span className="min-h-[44px] min-w-[32px] flex items-center justify-center text-[#64748B]">
                  {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </span>
              </button>

              {isOpen && (
                <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-[#E2E8F0] dark:border-slate-800 space-y-5">
                  {/* Phase controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    {phase.status !== 'active' && (
                      <button
                        type="button"
                        onClick={() => handleTogglePhaseStatus(phase, 'active')}
                        className="min-h-[40px] px-3 rounded-xl bg-[#0D9488] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <Play className="w-3.5 h-3.5" /> Activate phase
                      </button>
                    )}
                    {phase.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => handleTogglePhaseStatus(phase, 'paused')}
                        className="min-h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
                      >
                        <Pause className="w-3.5 h-3.5" /> Pause
                      </button>
                    )}
                    {phase.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => handleTogglePhaseStatus(phase, 'completed')}
                        className="min-h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5 text-[#16A34A]" /> Mark completed
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditPhase(phase)}
                      className="min-h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenQuickAdd('note', {
                          module: 'Roadmap',
                          linkedEntityType: 'phase',
                          linkedEntityId: phase.id,
                          linkedEntityTitle: `Phase ${phase.phaseNumber}: ${phase.title}`,
                        })
                      }
                      className="min-h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5" /> Add note
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenQuickAdd('reminder', {
                          module: 'Roadmap',
                          linkedEntityType: 'phase',
                          linkedEntityId: phase.id,
                          linkedEntityTitle: `Phase ${phase.phaseNumber}: ${phase.title}`,
                        })
                      }
                      className="min-h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <Bell className="w-3.5 h-3.5" /> Reminder
                    </button>
                  </div>

                  {/* Explanation & Specialist guidance */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
                        Purpose & objectives
                      </p>
                      <p className="text-[#334155] dark:text-slate-300 leading-relaxed">
                        {phase.explanation}
                      </p>
                      {phase.objectives && phase.objectives.length > 0 && (
                        <ul className="list-disc list-inside text-xs text-[#64748B] dark:text-slate-400 space-y-1 pt-1">
                          {phase.objectives.map((obj) => (
                            <li key={obj}>{obj}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div className="space-y-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 p-3.5 text-xs">
                      {phase.specialistGuidance && (
                        <div>
                          <p className="font-semibold text-[#334155] dark:text-slate-200 mb-0.5">
                            Suggested specialist guidance
                          </p>
                          <p className="text-[#64748B] dark:text-slate-400 leading-relaxed">
                            {phase.specialistGuidance}
                          </p>
                        </div>
                      )}
                      {phase.completionCriteria && (
                        <div>
                          <p className="font-semibold text-[#334155] dark:text-slate-200 mb-0.5">
                            Completion criteria
                          </p>
                          <p className="text-[#64748B] dark:text-slate-400">
                            {phase.completionCriteria}
                          </p>
                        </div>
                      )}
                      {phase.estimatedEffort && (
                        <p className="text-[#64748B] dark:text-slate-400">
                          Estimated effort:{' '}
                          <span className="font-medium text-[#334155] dark:text-slate-200">
                            {phase.estimatedEffort}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Milestones */}
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
                      Milestones
                    </p>
                    <div className="space-y-1.5">
                      {(phase.milestones || []).map((ms) => (
                        <button
                          key={ms.id}
                          type="button"
                          onClick={() => handleToggleMilestone(phase, ms.id)}
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-3 text-left"
                        >
                          <span className="flex items-center gap-2.5 text-sm">
                            <span
                              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                                ms.completed
                                  ? 'bg-[#16A34A] border-[#16A34A] text-white'
                                  : 'border-slate-300 dark:border-slate-600'
                              }`}
                            >
                              {ms.completed && <Check className="w-3.5 h-3.5" />}
                            </span>
                            <span
                              className={
                                ms.completed
                                  ? 'line-through text-[#64748B]'
                                  : 'text-[#334155] dark:text-slate-200'
                              }
                            >
                              {ms.title}
                            </span>
                          </span>
                          {ms.targetDate && (
                            <span className="text-xs text-[#64748B] whitespace-nowrap inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" /> {formatDateIN(ms.targetDate)}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newMilestoneText}
                        onChange={(e) => setNewMilestoneText(e.target.value)}
                        placeholder="Add a milestone..."
                        className="flex-1 min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddMilestone(phase)}
                        className="min-h-[44px] px-4 rounded-xl bg-[#EAF5F2] dark:bg-teal-950/60 text-[#0D766E] dark:text-teal-300 text-xs font-semibold whitespace-nowrap"
                      >
                        <Plus className="w-4 h-4 inline mr-1" /> Add
                      </button>
                    </div>
                  </div>

                  {/* Unified Actionable Checklist for this Phase */}
                  <div className="space-y-2.5 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
                        Actionable checklist (synced with Today & Planner)
                      </p>
                      {stats.skipped > 0 && (
                        <span className="text-xs text-[#64748B]">{stats.skipped} skipped</span>
                      )}
                    </div>

                    {phaseTasks.length === 0 ? (
                      <p className="text-xs text-[#64748B] dark:text-slate-400 py-2">
                        No linked tasks yet for this phase. Add an action below whenever you are ready.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                        {phaseTasks.map((tk) => {
                          const done = tk.status === 'completed';
                          const skipped = tk.status === 'skipped';
                          return (
                            <div key={tk.id} className="py-2.5 flex items-center justify-between gap-3">
                              <button
                                type="button"
                                onClick={() => toggleTaskComplete(tk)}
                                className="flex items-center gap-3 text-left flex-1 min-w-0 min-h-[40px]"
                              >
                                <span
                                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                                    done
                                      ? 'bg-[#16A34A] border-[#16A34A] text-white'
                                      : 'border-slate-300 dark:border-slate-600'
                                  }`}
                                >
                                  {done && <Check className="w-3.5 h-3.5" />}
                                </span>
                                <span className="min-w-0">
                                  <span
                                    className={`block text-sm ${
                                      done || skipped
                                        ? 'line-through text-[#64748B]'
                                        : 'text-[#334155] dark:text-slate-200'
                                    }`}
                                  >
                                    {tk.title}
                                  </span>
                                  <span className="text-xs text-[#64748B]">
                                    {tk.dueDate ? formatDateIN(tk.dueDate) : 'Flexible'}
                                    {skipped && ` · Skipped${tk.skipReason ? `: ${tk.skipReason}` : ''}`}
                                  </span>
                                </span>
                              </button>
                              {!done && !skipped && (
                                <button
                                  type="button"
                                  onClick={() => setSkippingTask(tk)}
                                  aria-label={`Skip ${tk.title}`}
                                  className="min-h-[40px] px-2.5 rounded-lg text-xs text-[#64748B] hover:text-[#334155] inline-flex items-center gap-1"
                                >
                                  <SkipForward className="w-3.5 h-3.5" /> Skip
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newTaskText}
                        onChange={(e) => setNewTaskText(e.target.value)}
                        placeholder={`Add an action to Phase ${phase.phaseNumber}...`}
                        className="flex-1 min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddPhaseTask(phase)}
                        className="min-h-[44px] px-4 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-xs font-semibold whitespace-nowrap"
                      >
                        + Action
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Edit Phase Sheet */}
      <BottomSheet
        open={Boolean(editingPhase)}
        onClose={() => setEditingPhase(null)}
        title={editingPhase ? `Edit Phase ${editingPhase.phaseNumber}` : 'Edit phase'}
      >
        <form onSubmit={handleSavePhaseEdit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1">Phase name *</label>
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
              <label className="block text-xs font-medium text-[#64748B] mb-1">Target date</label>
              <input
                type="date"
                value={editTargetDate}
                onChange={(e) => setEditTargetDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">Estimated effort</label>
              <input
                type="text"
                value={editEffort}
                onChange={(e) => setEditEffort(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1">Personal phase notes</label>
            <textarea
              rows={3}
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold"
          >
            Save changes
          </button>
        </form>
      </BottomSheet>

      {/* Skip Task Sheet */}
      <BottomSheet
        open={Boolean(skippingTask)}
        onClose={() => setSkippingTask(null)}
        title="Skip activity without penalty"
        subtitle="Skipped activities are excluded from completion percentages and tracked separately."
      >
        <form onSubmit={handleConfirmSkip} className="space-y-4">
          <p className="text-sm font-medium text-[#334155] dark:text-slate-200">
            {skippingTask?.title}
          </p>
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1">
              Optional reason
            </label>
            <input
              type="text"
              value={skipReason}
              onChange={(e) => setSkipReason(e.target.value)}
              placeholder="e.g., Rest day, child unwell, rescheduled to next week"
              className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setSkippingTask(null)}
              className="flex-1 min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[44px] rounded-xl bg-[#0D9488] text-white text-sm font-semibold"
            >
              Confirm skip
            </button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
};
