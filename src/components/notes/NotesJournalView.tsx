import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Download,
  Edit3,
  FileText,
  Lock,
  Pin,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { formatDateIN, toISODate } from '../../lib/utils';
import type { NoteRecord, QuickAddActionType } from '../../types/models';

interface NotesJournalViewProps {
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

const MODULE_FILTERS = [
  { id: 'all', label: 'All modules' },
  { id: 'general', label: 'General & Journal' },
  { id: 'roadmap', label: 'Roadmap' },
  { id: 'sleep', label: 'Sleep' },
  { id: 'caffeine', label: 'Caffeine' },
  { id: 'nutrition', label: 'Nutrition' },
  { id: 'menstrual', label: 'Menstrual' },
  { id: 'children', label: 'Children' },
  { id: 'wellness', label: 'Wellness' },
];

export const NotesJournalView: React.FC<NotesJournalViewProps> = ({
  onOpenQuickAdd,
}) => {
  const { notes, addNote, updateNote, deleteNote, addTask, showToast } =
    useAppData();

  const [query, setQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [onlyPinned, setOnlyPinned] = useState(false);
  const [onlyImportant, setOnlyImportant] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteRecord | null>(null);

  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editModule, setEditModule] = useState('general');
  const [editTags, setEditTags] = useState('');
  const [editIncludeExport, setEditIncludeExport] = useState(false);
  const [showInlineAdd, setShowInlineAdd] = useState(false);
  const [saving, setSaving] = useState(false);

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      if (moduleFilter !== 'all' && n.module !== moduleFilter) return false;
      if (onlyPinned && !n.pinned) return false;
      if (onlyImportant && !n.important) return false;
      if (!q) return true;
      return (
        (n.title || '').toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        (n.linkedEntityTitle || '').toLowerCase().includes(q) ||
        (n.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [notes, query, moduleFilter, onlyPinned, onlyImportant]);

  const startEdit = (note: NoteRecord) => {
    setEditingNote(note);
    setEditTitle(note.title || '');
    setEditContent(note.content);
    setEditModule(note.module || 'general');
    setEditTags((note.tags || []).join(', '));
    setEditIncludeExport(note.includeInExport);
    setShowInlineAdd(true);
  };

  const resetEditor = () => {
    setEditingNote(null);
    setEditTitle('');
    setEditContent('');
    setEditModule('general');
    setEditTags('');
    setEditIncludeExport(false);
    setShowInlineAdd(false);
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editContent.trim()) return;
    setSaving(true);
    try {
      const tags = editTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      if (editingNote) {
        await updateNote(editingNote.id, {
          title: editTitle.trim() || undefined,
          content: editContent.trim(),
          module: editModule,
          tags: tags.length ? tags : undefined,
          includeInExport: editIncludeExport,
        });
        showToast({ text: 'Private note updated.', tone: 'success' });
      } else {
        await addNote({
          title: editTitle.trim() || undefined,
          content: editContent.trim(),
          module: editModule,
          date: toISODate(),
          tags: tags.length ? tags : undefined,
          pinned: false,
          important: false,
          includeInExport: editIncludeExport,
          privateOnly: true,
        });
      }
      resetEditor();
    } finally {
      setSaving(false);
    }
  };

  const handleConvertToTask = async (note: NoteRecord) => {
    const title = (note.title || note.content).slice(0, 120);
    await addTask({
      title,
      description: note.title ? note.content.slice(0, 500) : undefined,
      category:
        note.module === 'general'
          ? 'Wellness'
          : note.module.charAt(0).toUpperCase() + note.module.slice(1),
      checklistType: 'daily',
      priority: note.important ? 'high' : 'medium',
      dueDate: toISODate(),
      timeOfDay: 'unscheduled',
      assignedTo: 'self',
      status: 'pending',
      recurrence: 'none',
      energyLevel: 'normal',
      isEssential: false,
    });
    showToast({ text: 'Converted note into a task for today.', tone: 'success' });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#334155] dark:text-slate-100">
            My Notes &amp; Journal
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5 inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#0D766E] shrink-0" />
            Private by default · Consolidated across every module
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              resetEditor();
              setShowInlineAdd(true);
            }}
            className="min-h-[44px] px-4 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> New note
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickAdd('note', { module: 'general' })}
            className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-[#334155] dark:text-slate-200"
          >
            Quick capture
          </button>
        </div>
      </div>

      {/* Add/Edit Form */}
      {showInlineAdd && (
        <form
          onSubmit={handleSaveNote}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
              {editingNote ? 'Edit private note' : 'Write private note'}
            </h2>
            <button
              type="button"
              onClick={resetEditor}
              className="text-xs font-medium text-[#64748B] hover:underline"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="Optional title"
              className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            />
            <select
              value={editModule}
              onChange={(e) => setEditModule(e.target.value)}
              className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            >
              {MODULE_FILTERS.filter((m) => m.id !== 'all').map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <textarea
            rows={4}
            required
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            placeholder="Write freely—reflections, doctor questions, family observations, ideas…"
            className="w-full p-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <input
              type="text"
              value={editTags}
              onChange={(e) => setEditTags(e.target.value)}
              placeholder="Tags (comma-separated, optional)"
              className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            />
            <label className="min-h-[44px] flex items-center gap-2 text-xs text-[#334155] dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={editIncludeExport}
                onChange={(e) => setEditIncludeExport(e.target.checked)}
                className="w-4 h-4 accent-[#0D9488]"
              />
              Allow this note in PDF/CSV exports when private notes are enabled
            </label>
          </div>

          <button
            type="submit"
            disabled={saving || !editContent.trim()}
            className="min-h-[44px] px-5 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold disabled:opacity-50"
          >
            {saving ? 'Saving…' : editingNote ? 'Update note' : 'Save note'}
          </button>
        </form>
      )}

      {/* Search & Filters */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes, tags, or linked records…"
              className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            />
          </div>
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
          >
            {MODULE_FILTERS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setOnlyPinned((v) => !v)}
            className={`min-h-[40px] px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border ${
              onlyPinned
                ? 'bg-[#EAF5F2] dark:bg-teal-950/60 border-[#0D9488] text-[#0D766E] dark:text-teal-300'
                : 'bg-[#F8FAFC] dark:bg-slate-950 border-[#E2E8F0] dark:border-slate-800 text-[#64748B]'
            }`}
          >
            <Pin className="w-3.5 h-3.5" /> Pinned only
          </button>
          <button
            type="button"
            onClick={() => setOnlyImportant((v) => !v)}
            className={`min-h-[40px] px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border ${
              onlyImportant
                ? 'bg-amber-50 dark:bg-amber-950/40 border-[#D97706] text-[#D97706]'
                : 'bg-[#F8FAFC] dark:bg-slate-950 border-[#E2E8F0] dark:border-slate-800 text-[#64748B]'
            }`}
          >
            <Star className="w-3.5 h-3.5" /> Important only
          </button>
        </div>
      </div>

      {/* Notes List */}
      {filteredNotes.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-8 text-center space-y-2">
          <FileText className="w-7 h-7 text-[#64748B] mx-auto" />
          <p className="text-sm font-medium text-[#334155] dark:text-slate-200">
            {notes.length === 0 ? 'No private notes yet' : 'No notes match your filter'}
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Notes added inside Sleep, Caffeine, Nutrition, Menstrual, Roadmap, or Children appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredNotes.map((note) => (
            <article
              key={note.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  {note.title && (
                    <h3 className="text-base font-semibold text-[#334155] dark:text-slate-100">
                      {note.title}
                    </h3>
                  )}
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                    {formatDateIN(note.date)} · {note.module}
                    {note.linkedEntityTitle ? ` · Linked: ${note.linkedEntityTitle}` : ''}
                    {note.tags && note.tags.length > 0 ? ` · #${note.tags.join(' #')}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateNote(note.id, { pinned: !note.pinned })}
                    className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center ${
                      note.pinned
                        ? 'text-[#0D766E] dark:text-teal-400 bg-[#EAF5F2] dark:bg-teal-950/60'
                        : 'text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                    aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                  >
                    <Pin className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateNote(note.id, { important: !note.important })}
                    className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center ${
                      note.important
                        ? 'text-[#D97706] bg-amber-50 dark:bg-amber-950/40'
                        : 'text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                    aria-label={note.important ? 'Unmark important' : 'Mark important'}
                  >
                    <Star className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(note)}
                    className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
                    aria-label="Edit note"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNote(note.id)}
                    className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#64748B] hover:text-[#DC2626]"
                    aria-label="Delete note"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-sm text-[#334155] dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                {note.content}
              </p>

              <div className="pt-2 border-t border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    updateNote(note.id, { includeInExport: !note.includeInExport })
                  }
                  className="min-h-[36px] inline-flex items-center gap-1.5 text-[#64748B] dark:text-slate-400 hover:text-[#334155]"
                >
                  <Download className="w-3.5 h-3.5" />
                  {note.includeInExport
                    ? 'Included when exporting notes'
                    : 'Excluded from exports (private)'}
                </button>

                <button
                  type="button"
                  onClick={() => handleConvertToTask(note)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 font-medium text-[#0D766E] dark:text-teal-400 hover:underline"
                >
                  <CheckSquare className="w-3.5 h-3.5" /> Convert to task
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
