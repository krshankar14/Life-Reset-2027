import React, { useMemo, useState } from 'react';
import {
  Baby,
  Bell,
  CheckSquare,
  FileText,
  Map,
  Search,
  Utensils,
  X,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { formatDateIN } from '../../lib/utils';
import type { LifeAreaModuleId, PrimaryTab } from '../../types/models';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onNavigateTab: (tab: PrimaryTab) => void;
  onOpenModule: (mod: LifeAreaModuleId) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  open,
  onClose,
  onNavigateTab,
  onOpenModule,
}) => {
  const { tasks, notes, phases, mealPlans, reminders, childProfiles } = useAppData();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;

    return {
      tasks: tasks
        .filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q) ||
            (t.description || '').toLowerCase().includes(q)
        )
        .slice(0, 6),
      notes: notes
        .filter(
          (n) =>
            (n.title || '').toLowerCase().includes(q) ||
            n.content.toLowerCase().includes(q) ||
            (n.tags || []).some((tag) => tag.toLowerCase().includes(q))
        )
        .slice(0, 6),
      phases: phases
        .filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            (p.explanation || '').toLowerCase().includes(q)
        )
        .slice(0, 4),
      meals: mealPlans
        .filter(
          (m) =>
            m.title.toLowerCase().includes(q) ||
            (m.ingredients || []).some((i) => i.toLowerCase().includes(q))
        )
        .slice(0, 5),
      reminders: reminders
        .filter((r) => r.title.toLowerCase().includes(q))
        .slice(0, 5),
      children: childProfiles
        .filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            (c.schoolName || '').toLowerCase().includes(q)
        )
        .slice(0, 4),
    };
  }, [query, tasks, notes, phases, mealPlans, reminders, childProfiles]);

  if (!open) return null;

  const totalMatches = results
    ? results.tasks.length +
      results.notes.length +
      results.phases.length +
      results.meals.length +
      results.reminders.length +
      results.children.length
    : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 backdrop-blur-xs p-4 pt-12 sm:pt-20"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-4 py-3 border-b border-[#E2E8F0] dark:border-slate-800">
          <Search className="w-4 h-4 text-[#64748B] shrink-0" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, notes, roadmap phases, meals, reminders, children…"
            className="flex-1 min-h-[40px] bg-transparent text-sm text-[#334155] dark:text-slate-100 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-4 space-y-4">
          {!results ? (
            <p className="text-xs text-[#64748B] dark:text-slate-400 text-center py-6">
              Type a keyword to search across your entire Life Reset 2027 workspace.
            </p>
          ) : totalMatches === 0 ? (
            <p className="text-xs text-[#64748B] dark:text-slate-400 text-center py-6">
              No matching records found for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <>
              {results.tasks.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] flex items-center gap-1">
                    <CheckSquare className="w-3.5 h-3.5" /> Tasks
                  </p>
                  {results.tasks.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        onNavigateTab('planner');
                        onClose();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-sm text-[#334155] dark:text-slate-100"
                    >
                      <p className="font-medium">{t.title}</p>
                      <p className="text-xs text-[#64748B]">
                        {t.category} · {t.status} · {formatDateIN(t.dueDate)}
                      </p>
                    </button>
                  ))}
                </div>
              )}

              {results.notes.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" /> Private Notes
                  </p>
                  {results.notes.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        onOpenModule('notes');
                        onClose();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-sm text-[#334155] dark:text-slate-100"
                    >
                      <p className="font-medium">{n.title || n.content.slice(0, 60)}</p>
                      <p className="text-xs text-[#64748B]">
                        {formatDateIN(n.date)} · {n.module}
                      </p>
                    </button>
                  ))}
                </div>
              )}

              {results.phases.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] flex items-center gap-1">
                    <Map className="w-3.5 h-3.5" /> Roadmap Phases
                  </p>
                  {results.phases.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onNavigateTab('roadmap');
                        onClose();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-sm text-[#334155] dark:text-slate-100"
                    >
                      <p className="font-medium">
                        Phase {p.phaseNumber}: {p.title}
                      </p>
                      <p className="text-xs text-[#64748B]">{p.timeline}</p>
                    </button>
                  ))}
                </div>
              )}

              {results.meals.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] flex items-center gap-1">
                    <Utensils className="w-3.5 h-3.5" /> Meal Plan
                  </p>
                  {results.meals.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        onOpenModule('nutrition');
                        onClose();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-sm text-[#334155] dark:text-slate-100"
                    >
                      <p className="font-medium">{m.title}</p>
                      <p className="text-xs text-[#64748B] capitalize">{m.mealType}</p>
                    </button>
                  ))}
                </div>
              )}

              {results.reminders.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] flex items-center gap-1">
                    <Bell className="w-3.5 h-3.5" /> Reminders
                  </p>
                  {results.reminders.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        onOpenModule('reminders');
                        onClose();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-sm text-[#334155] dark:text-slate-100"
                    >
                      <p className="font-medium">{r.title}</p>
                      <p className="text-xs text-[#64748B]">
                        {formatDateIN(r.date)} · {r.time}
                      </p>
                    </button>
                  ))}
                </div>
              )}

              {results.children.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] flex items-center gap-1">
                    <Baby className="w-3.5 h-3.5" /> Children
                  </p>
                  {results.children.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        onOpenModule('children');
                        onClose();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-sm text-[#334155] dark:text-slate-100"
                    >
                      <p className="font-medium">{c.name}</p>
                      {c.schoolName && (
                        <p className="text-xs text-[#64748B]">{c.schoolName}</p>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
