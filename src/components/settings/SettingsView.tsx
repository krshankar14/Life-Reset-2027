import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Database,
  HardDrive,
  Moon,
  Sun,
  Trash2,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { getLocalStorageEstimate } from '../../services/localStorageService';
import { PWAInstallButton } from '../common/PWAWidgets';
import type { LanguageCode } from '../../types/models';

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
    saveProfilePatch,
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

  const [showDeleteBox, setShowDeleteBox] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    getLocalStorageEstimate()
      .then((info) => setStorageInfo(info))
      .catch(() => {});
  }, []);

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
      showToast({ text: 'Preferences saved.', tone: 'success' });
    } finally {
      setSaving(false);
    }
  };

  const handlePreDeleteBackup = async () => {
    const { BACKUP_SCHEMA_VERSION, downloadJsonBackup } = await import(
      '../../services/exportImportService'
    );
    downloadJsonBackup(
      {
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
      },
      'life-reset-2027-backup'
    );
    showToast({ text: 'Backup downloaded.', tone: 'success' });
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
        <h1 className="text-xl font-bold text-[#1E293B] dark:text-slate-100">⚙️ Preferences</h1>
        <p className="text-xs text-[#64748B] dark:text-slate-400">
          Saved privately on this device · Works offline
        </p>
      </div>

      {/* Theme & Storage */}
      <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
              <HardDrive className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#1E293B] dark:text-slate-100 truncate">
                On-device storage
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
                {storageInfo?.backend || 'IndexedDB'}
                {storageInfo?.usedKB ? ` · ~${storageInfo.usedKB} KB` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => saveProfilePatch({ darkMode: !profile?.darkMode })}
            className="min-h-[40px] px-3.5 rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.06] text-xs font-semibold text-[#1E293B] dark:text-slate-100 inline-flex items-center gap-1.5 shrink-0"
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onOpenExportImport}
            className="min-h-[42px] w-full px-4 rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.06] text-xs font-semibold text-[#1E293B] dark:text-slate-100 inline-flex items-center justify-center gap-2"
          >
            <Database className="w-4 h-4 text-teal-500" /> Backup &amp; Export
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
              <span>Download a backup first — erasing cannot be undone.</span>
            </div>

            <button
              type="button"
              onClick={handlePreDeleteBackup}
              className="min-h-[38px] px-3.5 rounded-xl bg-white dark:bg-[#13181C] text-xs font-semibold text-[#1E293B] dark:text-slate-100"
            >
              Download JSON backup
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
    </div>
  );
};
