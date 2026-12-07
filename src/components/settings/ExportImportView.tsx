import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  History,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import {
  BACKUP_SCHEMA_VERSION,
  countBundleRecords,
  downloadCsvExport,
  downloadJsonBackup,
  downloadPdfReport,
  downloadZipArchive,
  parseAndValidateBackupJson,
  type ExportOptions,
  type ExportPeriodPreset,
  type ImportPreviewResult,
} from '../../services/exportImportService';
import { addDays, formatDateIN, toISODate } from '../../lib/utils';
import type { AppDataBundle } from '../../types/models';

export const ExportImportView: React.FC = () => {
  const {
    profile,
    childProfiles,
    phases,
    tasks,
    wellnessCheckIns,
    sleepLogs,
    caffeineLogs,
    mealPlans,
    groceryItems,
    menstrualCycles,
    childRoutines,
    notes,
    reminders,
    weeklyReviews,
    backupRecords,
    logBackupAction,
    restoreFromBundle,
    showToast,
  } = useAppData();

  const today = toISODate();
  const [period, setPeriod] = useState<ExportPeriodPreset>('30d');
  const [customStart, setCustomStart] = useState(addDays(today, -29));
  const [customEnd, setCustomEnd] = useState(today);
  const [includeMenstrual, setIncludeMenstrual] = useState(false);
  const [includeWellnessReflections, setIncludeWellnessReflections] = useState(true);
  const [includeChildren, setIncludeChildren] = useState(true);
  const [includePrivateNotes, setIncludePrivateNotes] = useState(false);
  const [csvSheet, setCsvSheet] = useState('tasks.csv');
  const [busy, setBusy] = useState(false);

  // Restore state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [preview, setPreview] = useState<ImportPreviewResult | null>(null);
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [confirmReplace, setConfirmReplace] = useState(false);

  const currentBundle = useMemo<AppDataBundle>(
    () => ({
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      profile,
      childProfiles,
      phases,
      tasks,
      wellnessCheckIns,
      sleepLogs,
      caffeineLogs,
      mealPlans,
      groceryItems,
      menstrualCycles,
      childRoutines,
      notes,
      reminders,
      weeklyReviews,
    }),
    [
      profile,
      childProfiles,
      phases,
      tasks,
      wellnessCheckIns,
      sleepLogs,
      caffeineLogs,
      mealPlans,
      groceryItems,
      menstrualCycles,
      childRoutines,
      notes,
      reminders,
      weeklyReviews,
    ]
  );

  const exportOptions: ExportOptions = {
    period,
    customStart,
    customEnd,
    includeMenstrual,
    includeWellnessReflections,
    includeChildren,
    includePrivateNotes,
  };

  const handleDownloadPdf = async () => {
    setBusy(true);
    try {
      const count = downloadPdfReport(currentBundle, exportOptions);
      await logBackupAction({
        actionType: 'export',
        format: 'pdf',
        recordCount: count,
        schemaVersion: BACKUP_SCHEMA_VERSION,
        summary: `A4 PDF report (${period}) · Menstrual: ${includeMenstrual ? 'included' : 'excluded'}`,
      });
      showToast({ text: 'A4 PDF report downloaded.', tone: 'success' });
    } catch {
      showToast({ text: 'Could not generate PDF report.', tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadCsv = async () => {
    setBusy(true);
    try {
      const rows = downloadCsvExport(currentBundle, csvSheet, exportOptions);
      await logBackupAction({
        actionType: 'export',
        format: 'csv',
        recordCount: rows,
        schemaVersion: BACKUP_SCHEMA_VERSION,
        summary: `CSV export (${csvSheet}, ${rows} rows)`,
      });
      showToast({ text: `Downloaded ${csvSheet}.`, tone: 'success' });
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadJson = async () => {
    setBusy(true);
    try {
      const count = downloadJsonBackup(currentBundle);
      await logBackupAction({
        actionType: 'backup',
        format: 'json',
        recordCount: count,
        schemaVersion: BACKUP_SCHEMA_VERSION,
        summary: `Complete JSON backup (${count} records)`,
      });
      showToast({ text: 'Complete JSON backup downloaded.', tone: 'success' });
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadZip = async () => {
    setBusy(true);
    try {
      const count = await downloadZipArchive(currentBundle, exportOptions);
      await logBackupAction({
        actionType: 'backup',
        format: 'zip',
        recordCount: count,
        schemaVersion: BACKUP_SCHEMA_VERSION,
        summary: `Complete ZIP archive (JSON + CSVs, ${count} records)`,
      });
      showToast({ text: 'Complete ZIP archive downloaded.', tone: 'success' });
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = parseAndValidateBackupJson(text, currentBundle);
    setPreview(res);
    setConfirmReplace(false);
  };

  const handleExecuteRestore = async () => {
    if (!preview?.valid || !preview.bundle) return;
    if (restoreMode === 'replace' && !confirmReplace) return;
    setBusy(true);
    try {
      // Automatic safety backup before destructive replace
      if (restoreMode === 'replace' && countBundleRecords(currentBundle) > 0) {
        downloadJsonBackup(currentBundle, 'life-reset-2027-pre-replace-safety-backup');
      }
      await restoreFromBundle(preview.bundle, restoreMode);
      setPreview(null);
      setConfirmReplace(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } finally {
      setBusy(false);
    }
  };

  const totalCurrentRecords = countBundleRecords(currentBundle);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#334155] dark:text-slate-100">
          Data Export, Import &amp; Backup Centre
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
          Your data always belongs to you. Export clean A4 PDF reports, CSV spreadsheets, or full portable JSON/ZIP backups anytime.
        </p>
      </div>

      {/* Period & Privacy Controls for Reports */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#0D9488]" />
          <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
            1. Report Period &amp; Sensitive Privacy Controls
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'today', label: 'Today' },
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: '90d', label: '90 Days' },
              { id: 'month', label: 'This Month' },
              { id: 'year', label: 'This Year' },
              { id: 'all', label: 'All Time' },
              { id: 'custom', label: 'Custom' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold transition-colors ${
                period === p.id
                  ? 'bg-[#0D9488] text-white'
                  : 'bg-[#F8FAFC] dark:bg-slate-950 text-[#334155] dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-800'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {period === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
            <div>
              <label className="block text-xs text-[#64748B] mb-1">Start date</label>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs text-[#64748B] mb-1">End date</label>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <label className="min-h-[44px] rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 px-3.5 py-2 flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={includeWellnessReflections}
              onChange={(e) => setIncludeWellnessReflections(e.target.checked)}
              className="w-4 h-4 accent-[#0D9488]"
            />
            <span className="text-xs text-[#334155] dark:text-slate-200">
              Include mental wellness check-ins &amp; reflections
            </span>
          </label>
          <label className="min-h-[44px] rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 px-3.5 py-2 flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={includeChildren}
              onChange={(e) => setIncludeChildren(e.target.checked)}
              className="w-4 h-4 accent-[#0D9488]"
            />
            <span className="text-xs text-[#334155] dark:text-slate-200">
              Include children&apos;s sleep records in PDF/CSV
            </span>
          </label>
          <label className="min-h-[44px] rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 px-3.5 py-2 flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={includeMenstrual}
              onChange={(e) => setIncludeMenstrual(e.target.checked)}
              className="w-4 h-4 accent-[#DB2777]"
            />
            <span className="text-xs text-[#334155] dark:text-slate-200">
              Include private menstrual cycle records (excluded by default)
            </span>
          </label>
          <label className="min-h-[44px] rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 px-3.5 py-2 flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={includePrivateNotes}
              onChange={(e) => setIncludePrivateNotes(e.target.checked)}
              className="w-4 h-4 accent-[#0D9488]"
            />
            <span className="text-xs text-[#334155] dark:text-slate-200">
              Include export-enabled private notes (excluded by default)
            </span>
          </label>
        </div>
      </section>

      {/* Export Actions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[#0D766E] dark:text-teal-400">
              <FileText className="w-5 h-5" />
              <h3 className="text-base font-semibold text-[#334155] dark:text-slate-100">
                A4 PDF Report
              </h3>
            </div>
            <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
              Clean, print-ready A4 PDF with table of contents, summary metrics, tables, privacy filters, and page numbers—ideal for physician visits or personal archives.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleDownloadPdf}
            className="min-h-[44px] w-full px-4 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Download className="w-4 h-4" /> Download A4 PDF Report
          </button>
        </section>

        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[#16A34A]">
              <FileSpreadsheet className="w-5 h-5" />
              <h3 className="text-base font-semibold text-[#334155] dark:text-slate-100">
                CSV Spreadsheet Export
              </h3>
            </div>
            <select
              value={csvSheet}
              onChange={(e) => setCsvSheet(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            >
              <option value="tasks.csv">Tasks &amp; Checklists (tasks.csv)</option>
              <option value="sleep-logs.csv">Sleep Logs (sleep-logs.csv)</option>
              <option value="caffeine-logs.csv">Caffeine Logs (caffeine-logs.csv)</option>
              <option value="meal-plans.csv">Meal Plans (meal-plans.csv)</option>
              {includeWellnessReflections && (
                <option value="wellness-checkins.csv">Wellness Check-Ins (wellness-checkins.csv)</option>
              )}
              {includeMenstrual && (
                <option value="menstrual-cycles-private.csv">
                  Menstrual Cycles (menstrual-cycles-private.csv)
                </option>
              )}
              {includePrivateNotes && (
                <option value="notes-exportable.csv">Notes (notes-exportable.csv)</option>
              )}
            </select>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleDownloadCsv}
            className="min-h-[44px] w-full px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-[#334155] dark:text-slate-100 text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-[#0D9488]" /> Download CSV File
          </button>
        </section>

        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[#6366F1]">
              <FileJson className="w-5 h-5" />
              <h3 className="text-base font-semibold text-[#334155] dark:text-slate-100">
                Complete JSON Backup ({totalCurrentRecords} records)
              </h3>
            </div>
            <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
              Versioned (v{BACKUP_SCHEMA_VERSION}) full portable snapshot of all your collections for restoring or migrating anytime. Excludes credentials and tokens.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleDownloadJson}
            className="min-h-[44px] w-full px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-[#334155] dark:text-slate-100 text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-[#0D9488]" /> Download JSON Backup
          </button>
        </section>

        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[#D97706]">
              <Archive className="w-5 h-5" />
              <h3 className="text-base font-semibold text-[#334155] dark:text-slate-100">
                Complete ZIP Archive
              </h3>
            </div>
            <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
              Bundles your full JSON backup, CSV spreadsheets for each module, and a human-readable manifest into a single offline archive.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleDownloadZip}
            className="min-h-[44px] w-full px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-[#334155] dark:text-slate-100 text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-[#0D9488]" /> Download ZIP Archive
          </button>
        </section>
      </div>

      {/* Restore & Structured Import */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Upload className="w-4 h-4 text-[#0D9488]" />
          <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
            2. Restore from JSON Backup
          </h2>
        </div>
        <p className="text-xs text-[#64748B] dark:text-slate-400">
          Select a Life Reset 2027 <code>.json</code> backup file to validate, preview record counts, detect duplicates, and choose Merge or Replace.
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleFileChange}
          className="block w-full text-xs text-[#334155] dark:text-slate-300 file:mr-3 file:min-h-[44px] file:px-4 file:rounded-xl file:border-0 file:bg-[#EAF5F2] file:text-[#0D766E] file:font-semibold hover:file:bg-[#d7eee8] cursor-pointer"
        />

        {preview && !preview.valid && (
          <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 p-3.5 text-xs text-[#DC2626] dark:text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{preview.error}</span>
          </div>
        )}

        {preview?.valid && (
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-center gap-2 text-[#16A34A] text-sm font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                Valid backup file (v{preview.bundle?.schemaVersion}) · {preview.totalRecords} records detected
              </span>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
              {Object.entries(preview.countsByCollection)
                .filter(([, count]) => count > 0)
                .map(([key, count]) => (
                  <span key={key}>
                    {key}: {count}
                  </span>
                ))}
            </div>

            {preview.duplicateCount > 0 && (
              <p className="text-xs text-[#D97706] tabular-nums">
                Duplicate detection: {preview.duplicateCount} record ID{preview.duplicateCount === 1 ? '' : 's'} already exist in your account (skipped automatically in Merge mode).
              </p>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setRestoreMode('merge');
                  setConfirmReplace(false);
                }}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold border ${
                  restoreMode === 'merge'
                    ? 'bg-[#EAF5F2] dark:bg-teal-950/60 border-[#0D9488] text-[#0D766E] dark:text-teal-300'
                    : 'bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-700 text-[#334155] dark:text-slate-200'
                }`}
              >
                Merge (keep existing, skip duplicates)
              </button>
              <button
                type="button"
                onClick={() => setRestoreMode('replace')}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold border ${
                  restoreMode === 'replace'
                    ? 'bg-red-50 dark:bg-red-950/40 border-[#DC2626] text-[#DC2626]'
                    : 'bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-700 text-[#334155] dark:text-slate-200'
                }`}
              >
                Replace all current records
              </button>
            </div>

            {restoreMode === 'replace' && (
              <label className="flex items-start gap-2 text-xs text-[#DC2626] dark:text-red-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={confirmReplace}
                  onChange={(e) => setConfirmReplace(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#DC2626]"
                />
                <span>
                  I understand Replace will clear existing records before restoring. An automatic safety JSON backup of my current data will download first.
                </span>
              </label>
            )}

            <button
              type="button"
              disabled={busy || (restoreMode === 'replace' && !confirmReplace)}
              onClick={handleExecuteRestore}
              className="min-h-[44px] px-5 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold disabled:opacity-50"
            >
              {busy
                ? 'Restoring…'
                : restoreMode === 'merge'
                  ? 'Confirm Merge Import'
                  : 'Download Safety Backup & Replace'}
            </button>
          </div>
        )}
      </section>

      {/* Audit History */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-[#64748B]" />
          <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
            Backup &amp; Export History
          </h2>
        </div>
        {backupRecords.length === 0 ? (
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Your backup, export, and restore actions will be recorded here for peace of mind.
          </p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {backupRecords.slice(0, 10).map((b) => (
              <div key={b.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#334155] dark:text-slate-200 capitalize">
                  {b.actionType} ({b.format.toUpperCase()}) · {b.summary || `${b.recordCount} records`}
                </span>
                <span className="text-[#64748B] tabular-nums">v{b.schemaVersion}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
