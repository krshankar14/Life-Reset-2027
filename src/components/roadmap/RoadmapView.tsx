import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Info, Plus } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { toISODate } from '../../lib/utils';
import type { QuickAddActionType, TransformationPhase } from '../../types/models';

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

export const RoadmapView: React.FC<RoadmapViewProps> = () => {
  const { phases, tasks, updatePhase, toggleTaskComplete, addTask } = useAppData();

  const [expandedId, setExpandedId] = useState<string>(
    phases.find((p) => p.status === 'active')?.id || phases[0]?.id || 'phase_1'
  );
  const [showGuidanceFor, setShowGuidanceFor] = useState<string | null>(null);
  const [newActionText, setNewActionText] = useState('');

  const allMilestones = phases.flatMap((p) => p.milestones || []);
  const doneMilestones = allMilestones.filter((m) => m.completed).length;
  const overallPct =
    allMilestones.length > 0
      ? Math.round((doneMilestones / allMilestones.length) * 100)
      : 0;

  const toggleMilestone = async (phase: TransformationPhase, milestoneId: string) => {
    const next = (phase.milestones || []).map((m) =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );
    await updatePhase(phase.id, { milestones: next });
  };

  const handleAddPhaseTask = async (phaseId: string) => {
    if (!newActionText.trim()) return;
    await addTask({
      title: newActionText.trim(),
      category: 'Roadmap',
      checklistType: 'phase',
      priority: 'medium',
      dueDate: toISODate(),
      timeOfDay: 'unscheduled',
      assignedTo: 'self',
      status: 'pending',
      recurrence: 'none',
      linkedPhaseId: phaseId,
      energyLevel: 'normal',
      isEssential: false,
    });
    setNewActionText('');
  };

  return (
    <div className="space-y-5">
      {/* Calm Header & Overall Bar */}
      <div className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
              My Roadmap
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              7 gentle phases · At your own pace
            </p>
          </div>
          <span className="text-lg font-bold text-[#0D9488] dark:text-teal-400 tabular-nums">
            {overallPct}%
          </span>
        </div>

        <div className="h-2 rounded-full bg-slate-100 dark:bg-white/[0.08] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#14B8A6] transition-all duration-500"
            style={{ width: `${Math.max(4, overallPct)}%` }}
          />
        </div>
      </div>

      {/* 7-Phase Clean Vertical Cards */}
      <div className="space-y-3">
        {phases.map((phase) => {
          const isOpen = expandedId === phase.id;
          const phaseTasks = tasks.filter(
            (t) =>
              t.linkedPhaseId === phase.id &&
              t.checklistType === 'phase' &&
              t.status !== 'cancelled'
          );
          const milestones = phase.milestones || [];
          const totalItems = phaseTasks.length + milestones.length;
          const doneItems =
            phaseTasks.filter((t) => t.status === 'completed').length +
            milestones.filter((m) => m.completed).length;
          const pct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;

          return (
            <section
              key={phase.id}
              className={`rounded-3xl bg-white dark:bg-[#13181C] border transition-colors ${
                phase.status === 'active'
                  ? 'border-teal-500/40'
                  : 'border-[#E5ECEA] dark:border-white/[0.08]'
              }`}
            >
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? '' : phase.id)}
                className="w-full p-4 sm:p-5 text-left flex items-center gap-3.5"
              >
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0 ${
                    phase.status === 'completed'
                      ? 'bg-[#14B8A6] text-white'
                      : phase.status === 'active'
                        ? 'bg-[#E8F6F3] dark:bg-teal-500/20 text-[#0D766E] dark:text-teal-300'
                        : 'bg-[#F4F7F6] dark:bg-white/[0.05] text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {phase.status === 'completed' ? <Check className="w-4 h-4" /> : phase.phaseNumber}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {phase.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {phase.timeline} · {pct}%
                  </p>
                </div>

                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                )}
              </button>

              {isOpen && (
                <div className="px-4 sm:px-5 pb-5 space-y-4 border-t border-[#E5ECEA] dark:border-white/[0.06] pt-4">
                  {/* Status Switcher + Guidance Toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-1.5">
                      {(['active', 'paused', 'completed'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updatePhase(phase.id, { status: st })}
                          className={`min-h-[34px] px-3 rounded-xl text-xs font-medium capitalize transition-colors ${
                            phase.status === st
                              ? 'bg-[#14B8A6] text-white'
                              : 'bg-[#F4F7F6] dark:bg-white/[0.05] text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>

                    {phase.explanation && (
                      <button
                        type="button"
                        onClick={() =>
                          setShowGuidanceFor(showGuidanceFor === phase.id ? null : phase.id)
                        }
                        className="min-h-[34px] px-2.5 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 hover:text-teal-500"
                      >
                        <Info className="w-3.5 h-3.5" /> About phase
                      </button>
                    )}
                  </div>

                  {showGuidanceFor === phase.id && phase.explanation && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 bg-[#F4F7F6] dark:bg-white/[0.03] rounded-2xl p-3.5 leading-relaxed">
                      {phase.explanation}
                    </p>
                  )}

                  {/* Checkable Milestones */}
                  {milestones.length > 0 && (
                    <div className="space-y-2">
                      {milestones.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => toggleMilestone(phase, m.id)}
                          className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-2xl border text-left flex items-center gap-3 text-sm transition-colors ${
                            m.completed
                              ? 'bg-[#E8F6F3]/60 dark:bg-teal-950/25 border-teal-500/25 text-slate-400 line-through'
                              : 'bg-[#F8FAF9] dark:bg-white/[0.03] border-[#E5ECEA] dark:border-white/[0.06] text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                              m.completed
                                ? 'bg-[#14B8A6] border-[#14B8A6] text-white'
                                : 'border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {m.completed && <Check className="w-3 h-3" />}
                          </span>
                          <span>{m.title}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Linked Phase Actions */}
                  {phaseTasks.length > 0 && (
                    <div className="space-y-2">
                      {phaseTasks.map((t) => {
                        const done = t.status === 'completed';
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => toggleTaskComplete(t)}
                            className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-2xl border text-left flex items-center gap-3 text-sm transition-colors ${
                              done
                                ? 'bg-[#E8F6F3]/60 dark:bg-teal-950/25 border-teal-500/25 text-slate-400 line-through'
                                : 'bg-white dark:bg-[#13181C] border-[#E5ECEA] dark:border-white/[0.08] text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            <span
                              className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                                done
                                  ? 'bg-[#14B8A6] border-[#14B8A6] text-white'
                                  : 'border-slate-300 dark:border-slate-600'
                              }`}
                            >
                              {done && <Check className="w-3 h-3" />}
                            </span>
                            <span>{t.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Add action inline */}
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={newActionText}
                      onChange={(e) => setNewActionText(e.target.value)}
                      placeholder="Add an action to this phase…"
                      className="flex-1 min-h-[44px] px-3.5 rounded-2xl bg-[#F8FAF9] dark:bg-white/[0.04] border border-[#E5ECEA] dark:border-white/[0.08] text-sm text-slate-800 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      disabled={!newActionText.trim()}
                      onClick={() => handleAddPhaseTask(phase.id)}
                      aria-label="Add phase action"
                      className="min-h-[44px] min-w-[44px] rounded-2xl bg-[#0D9488] text-white flex items-center justify-center disabled:opacity-40"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
