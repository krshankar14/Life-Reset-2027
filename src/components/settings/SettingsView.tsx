import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  HardDrive,
  Moon,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { formatDateIN } from '../../lib/utils';
import { getLocalStorageEstimate } from '../../services/localStorageService';
import { PWAInstallButton } from '../common/PWAWidgets';
import type { ImportPreviewResult } from '../../services/exportImportService';
import type { AppDataBundle, LanguageCode } from '../../types/models';

interface SettingsViewProps {
  onOpenExportImport: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  onOpenExportImport,
}) => {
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
    saveProfilePatch,
    logBackupAction,
    restoreFromBundle,
    deleteAllLocalData,
    showToast,
  } = useAppData();

  const [preferredName, setPreferredName] = useState(profile?.preferredName || '');
  const [language, setLanguage] = useState<LanguageCode>(profile?.language || 'en');
  const [dietaryPreference, setDietaryPreference] = useState(
    profile?.dietaryPreference || 'Vegetarian'
  );
  const [storageInfo, setStorageInfo] = useState<{
    backend: string;
    usedKB: number | null;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  // One-tap local backup & upload restore state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backingUp, setBackingUp] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [importPreview, setImportPreview] = useState<ImportPreviewResult | null>(null);

  // Local erase guard
  const [showDeleteBox, setShowDeleteBox] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    getLocalStorageEstimate()
      .then((info) => setStorageInfo(info))
      .catch(() => {});
  }, []);

  const currentBundle: AppDataBundle = useMemo(
    () => ({
      schemaVersion: '1.0.0',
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

  const lastBackup = useMemo(
    () => backupRecords.find((r) => r.actionType === 'export' && r.format === 'json'),
    [backupRecords]
  );

  const handleOneTapBackup = async () => {
    setBackingUp(true);
    try {
      const { BACKUP_SCHEMA_VERSION, downloadJsonBackup } = await import(
        '../../services/exportImportService'
      );
      const count = downloadJsonBackup(
        { ...currentBundle, schemaVersion: BACKUP_SCHEMA_VERSION },
        'life-reset-2027-backup'
      );
      await logBackupAction({
        actionType: 'export',
        format: 'json',
        recordCount: count,
        schemaVersion: BACKUP_SCHEMA_VERSION,
        summary: `Saved local backup (${count} records)`,
      });
      showToast({ text: 'Backup file saved to your device.', tone: 'success' });
    } finally {
      setBackingUp(false);
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSelectedFileName(file.name);
    try {
      const text = await file.text();
      const { parseAndValidateBackupJson } = await import('../../services/exportImportService');
      const preview = parseAndValidateBackupJson(text, currentBundle);
      setImportPreview(preview);
      if (!preview.valid) {
        showToast({ text: preview.error || 'Invalid backup file.', tone: 'error' });
      }
    } catch {
      setImportPreview({
        valid: false,
        error: 'Could not read this file. Please choose a Life Reset 2027 .json backup.',
        totalRecords: 0,
        countsByCollection: {},
        duplicateCount: 0,
      });
    }
  };

  const handleApplyRestore = async (mode: 'replace' | 'merge') => {
    if (!importPreview?.valid || !importPreview.bundle) return;
    setRestoring(true);
    try {
      await restoreFromBundle(importPreview.bundle, mode);
      setImportPreview(null);
      setSelectedFileName('');
    } finally {
      setRestoring(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!preferredName.trim()) return;
    setSaving(true);
    try {
      await saveProfilePatch({
        preferredName: preferredName.trim(),
        language,
        dietaryPreference: dietaryPreference.trim() || undefined,
      });
      showToast({ text: 'Settings saved.', tone: 'success' });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') return;
    setDeleting(true);
    try {
      await deleteAllLocalData();
      setShowDeleteBox(false);
      setDeleteConfirmText('');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-[#1E293B] dark:text-slate-100">⚙️ Settings</h1>
        <p className="text-xs text-[#64748B] dark:text-slate-400">
          Private on-device storage · Works offline
        </p>
      </div>

      {/* One-Tap Local Backup & Restore */}
      <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
              <HardDrive className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#1E293B] dark:text-slate-100">
                Local Backup &amp; Restore
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums truncate">
                {lastBackup?.createdAt
                  ? `Last backup: ${formatDateIN(String(lastBackup.createdAt).slice(0, 10))}`
                  : 'No backup saved yet'}
                {storageInfo?.usedKB ? ` · ~${storageInfo.usedKB} KB` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => saveProfilePatch({ darkMode: !profile?.darkMode })}
            className="min-h-[38px] px-3 rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.06] text-xs font-semibold text-[#1E293B] dark:text-slate-100 inline-flex items-center gap-1.5 shrink-0"
          >
            {profile?.darkMode ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" /> Light
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-indigo-400" /> Dark
              </>
            )}
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileSelected}
          className="hidden"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={backingUp}
            onClick={handleOneTapBackup}
            className="min-h-[46px] w-full px-4 rounded-2xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {backingUp ? 'Saving…' : 'One-Tap Backup'}
          </button>

          <button
            type="button"
            disabled={restoring}
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[46px] w-full px-4 rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.07] hover:bg-[#E8F0EE] dark:hover:bg-white/[0.11] text-[#1E293B] dark:text-slate-100 text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Upload className="w-4 h-4 text-teal-500" />
            Upload Backup File
          </button>
        </div>

        {/* Inline preview when user selects a local .json backup file */}
        {importPreview && (
          <div
            className={`rounded-2xl p-3.5 space-y-3 border ${
              importPreview.valid
                ? 'bg-teal-500/10 border-teal-500/25'
                : 'bg-rose-500/10 border-rose-500/25'
            }`}
          >
            {importPreview.valid ? (
              <>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-teal-500 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1E293B] dark:text-slate-100 truncate">
                      {selectedFileName}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-slate-300 mt-0.5">
                      {importPreview.totalRecords} records ready to restore
                      {importPreview.bundle?.exportedAt
                        ? ` · Saved ${formatDateIN(importPreview.bundle.exportedAt.slice(0, 10))}`
                        : ''}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={restoring}
                    onClick={() => handleApplyRestore('replace')}
                    className="min-h-[40px] px-3.5 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {restoring ? 'Restoring…' : 'Restore & Replace'}
                  </button>
                  <button
                    type="button"
                    disabled={restoring}
                    onClick={() => handleApplyRestore('merge')}
                    className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#13181C] text-[#1E293B] dark:text-slate-100 text-xs font-semibold disabled:opacity-50"
                  >
                    Merge with Current
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setImportPreview(null);
                      setSelectedFileName('');
                    }}
                    className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#64748B] dark:text-slate-400"
                  >
                    Cancel
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between gap-2 text-xs text-rose-500">
                <span>{importPreview.error}</span>
                <button
                  type="button"
                  onClick={() => {
                    setImportPreview(null);
                    setSelectedFileName('');
                  }}
                  className="font-semibold underline shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onOpenExportImport}
            className="min-h-[42px] w-full px-4 rounded-2xl border border-[#E5ECEA] dark:border-white/[0.08] text-xs font-medium text-[#64748B] dark:text-slate-300 inline-flex items-center justify-center gap-1.5"
          >
            <Database className="w-3.5 h-3.5 text-teal-500" /> PDF, CSV &amp; ZIP exports
          </button>
        </div>
      </section>

      {/* Personal Details */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4 space-y-3.5"
      >
        <h2 className="text-sm font-semibold text-[#1E293B] dark:text-slate-100">Profile</h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-[#64748B] dark:text-slate-400 mb-1">Name</label>
            <input
              type="text"
              required
              value={preferredName}
              onChange={(e) => setPreferredName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E5ECEA] dark:border-white/[0.1] bg-[#F4F7F6] dark:bg-[#0D1114] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-[#64748B] dark:text-slate-400 mb-1">
              Language
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E5ECEA] dark:border-white/[0.1] bg-[#F4F7F6] dark:bg-[#0D1114] text-sm"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
              <option value="hinglish">Hinglish</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#64748B] dark:text-slate-400 mb-1">
              Diet preference
            </label>
            <input
              type="text"
              value={dietaryPreference}
              onChange={(e) => setDietaryPreference(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E5ECEA] dark:border-white/[0.1] bg-[#F4F7F6] dark:bg-[#0D1114] text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 rounded-2xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-xs font-semibold disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </form>

      {/* Privacy toggles */}
      <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4 space-y-2.5">
        <h2 className="text-sm font-semibold text-[#1E293B] dark:text-slate-100">Privacy</h2>
        <label className="min-h-[44px] rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.04] px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer">
          <span className="text-xs text-[#1E293B] dark:text-slate-200">
            Cycle-aware gentle pacing
          </span>
          <input
            type="checkbox"
            checked={Boolean(profile?.cycleAwarePlanningConsent)}
            onChange={(e) => saveProfilePatch({ cycleAwarePlanningConsent: e.target.checked })}
            className="w-4 h-4 accent-rose-500"
          />
        </label>

        <label className="min-h-[44px] rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.04] px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer">
          <span className="text-xs text-[#1E293B] dark:text-slate-200">
            Discreet lock-screen reminders
          </span>
          <input
            type="checkbox"
            checked={profile?.neutralLockScreenNotifications ?? true}
            onChange={(e) =>
              saveProfilePatch({ neutralLockScreenNotifications: e.target.checked })
            }
            className="w-4 h-4 accent-[#0D9488]"
          />
        </label>
      </section>

      {/* Reset Local Data */}
      <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-rose-500/20 p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-rose-500">
            <Trash2 className="w-4 h-4" />
            <h2 className="text-sm font-semibold">Reset device data</h2>
          </div>
          {!showDeleteBox && (
            <button
              type="button"
              onClick={() => setShowDeleteBox(true)}
              className="min-h-[38px] px-3.5 rounded-2xl bg-rose-500/10 text-xs font-semibold text-rose-500"
            >
              Erase…
            </button>
          )}
        </div>

        {showDeleteBox && (
          <div className="rounded-2xl bg-rose-500/10 p-3.5 space-y-3">
            <div className="flex items-center gap-2 text-xs text-rose-500">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Save a backup first — erasing cannot be undone.</span>
            </div>

            <button
              type="button"
              onClick={handleOneTapBackup}
              className="min-h-[38px] px-3.5 rounded-xl bg-white dark:bg-[#13181C] text-xs font-semibold text-[#1E293B] dark:text-slate-100"
            >
              Save backup file first
            </button>

            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="Type DELETE to confirm"
              className="w-full min-h-[42px] px-3.5 rounded-2xl bg-white dark:bg-[#0D1114] text-sm"
            />

            <div className="flex gap-2">
              <button
                type="button"
                disabled={deleting || deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
                onClick={handleConfirmDelete}
                className="min-h-[42px] px-4 rounded-2xl bg-rose-600 text-white text-xs font-semibold disabled:opacity-40"
              >
                {deleting ? 'Clearing…' : 'Erase all data'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDeleteBox(false);
                  setDeleteConfirmText('');
                }}
                className="min-h-[42px] px-4 rounded-2xl bg-white/80 dark:bg-white/[0.08] text-xs font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Settings Page Footer */}
      <footer className="pt-3 pb-2 text-center">
        <p className="text-xs text-[#64748B] dark:text-slate-400">
          Created with ❤️ by{' '}
          <a
            href="https://curiouskumar.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#0D9488] dark:text-teal-400 hover:underline underline-offset-2"
          >
            Curious Kumar
          </a>
        </p>
      </footer>
    </div>
  );
};
