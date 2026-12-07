import React, { useState } from 'react';
import {
  AlertTriangle,
  Database,
  Globe,
  Lock,
  LogOut,
  Moon,
  Shield,
  Sun,
  Trash2,
  User,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { PWAInstallButton } from '../common/PWAWidgets';
import type { HeightUnit, LanguageCode, WeightUnit } from '../../types/models';

interface SettingsViewProps {
  onOpenExportImport: () => void;
}

const TOGGLEABLE_MODULES = [
  { id: 'sleep', label: 'Sleep Management' },
  { id: 'caffeine', label: 'Caffeine Management' },
  { id: 'nutrition', label: 'Nutrition & Meal Planner' },
  { id: 'menstrual', label: 'Period & Menstrual Health' },
  { id: 'children', label: "Children's Profiles & Routines" },
  { id: 'wellness', label: 'Daily Wellness & Personal Reset' },
  { id: 'notes', label: 'My Notes & Journal' },
  { id: 'reminders', label: 'Reminders & Notifications' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  onOpenExportImport,
}) => {
  const {
    user,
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
    signOutAndClear,
    deleteAccountAndData,
    showToast,
  } = useAppData();

  const [preferredName, setPreferredName] = useState(profile?.preferredName || '');
  const [birthDate, setBirthDate] = useState(profile?.birthDate || '');
  const [language, setLanguage] = useState<LanguageCode>(profile?.language || 'en');
  const [timezone, setTimezone] = useState(profile?.timezone || 'Asia/Kolkata');
  const [currency, setCurrency] = useState(profile?.currency || 'INR');
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(profile?.weightUnit || 'kg');
  const [heightUnit, setHeightUnit] = useState<HeightUnit>(profile?.heightUnit || 'cm');
  const [dietaryPreference, setDietaryPreference] = useState(
    profile?.dietaryPreference || 'Vegetarian'
  );
  const [approvedEmailsRaw, setApprovedEmailsRaw] = useState(
    (profile?.approvedEmails || []).join(', ')
  );
  const [saving, setSaving] = useState(false);

  // Account deletion guard
  const [showDeleteBox, setShowDeleteBox] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  const hiddenSet = new Set(profile?.hiddenModules || []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!preferredName.trim()) return;
    setSaving(true);
    try {
      const approvedEmails = approvedEmailsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await saveProfilePatch({
        preferredName: preferredName.trim(),
        birthDate: birthDate || undefined,
        language,
        timezone: timezone.trim() || 'Asia/Kolkata',
        currency: currency.trim() || 'INR',
        weightUnit,
        heightUnit,
        dietaryPreference: dietaryPreference.trim() || undefined,
        approvedEmails,
      });
      showToast({ text: 'Settings saved.', tone: 'success' });
    } finally {
      setSaving(false);
    }
  };

  const toggleHiddenModule = async (modId: string) => {
    const next = new Set(hiddenSet);
    if (next.has(modId)) {
      next.delete(modId);
    } else {
      next.add(modId);
    }
    await saveProfilePatch({ hiddenModules: Array.from(next) });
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
      'life-reset-2027-final-backup'
    );
    showToast({ text: 'Safety backup downloaded.', tone: 'success' });
  };

  const handleConfirmDelete = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') return;
    setDeleting(true);
    try {
      await deleteAccountAndData();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#334155] dark:text-slate-100">
          Settings &amp; Privacy
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
          Personal defaults, India-friendly locale settings, privacy consents, and complete control over your data.
        </p>
      </div>

      {/* Google Account & Appearance */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#EAF5F2] dark:bg-teal-950/60 text-[#0D766E] dark:text-teal-300 flex items-center justify-center font-bold">
              {(profile?.preferredName || user?.displayName || 'U').slice(0, 1).toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-semibold text-[#334155] dark:text-slate-100">
                {profile?.preferredName || user?.displayName}
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Google Account · {user?.email || 'Signed in'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => saveProfilePatch({ darkMode: !profile?.darkMode })}
              className="min-h-[44px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 text-xs font-semibold text-[#334155] dark:text-slate-200 inline-flex items-center gap-1.5"
            >
              {profile?.darkMode ? (
                <>
                  <Sun className="w-4 h-4 text-[#D97706]" /> Switch to Light Mode
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-[#6366F1]" /> Switch to Dark Mode
                </>
              )}
            </button>

            <button
              type="button"
              onClick={signOutAndClear}
              className="min-h-[44px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:text-[#DC2626] inline-flex items-center gap-1.5"
            >
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onOpenExportImport}
            className="min-h-[44px] w-full px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-sm font-medium text-[#334155] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-2"
          >
            <Database className="w-4 h-4 text-[#0D9488]" /> Open Backup &amp; Export Centre
          </button>
        </div>
      </section>

      {/* Personal Profile & India Defaults */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <User className="w-4 h-4 text-[#0D9488]" />
          <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
            Personal Profile &amp; Locale
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1">
              Preferred name
            </label>
            <input
              type="text"
              required
              value={preferredName}
              onChange={(e) => setPreferredName(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1">
              Date of birth (optional)
            </label>
            <input
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1 inline-flex items-center gap-1">
              <Globe className="w-3.5 h-3.5" /> Language
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            >
              <option value="en">English (India)</option>
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="hinglish">Hinglish</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1">Timezone</label>
            <input
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1">Currency</label>
            <input
              type="text"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1">
              Dietary preference
            </label>
            <input
              type="text"
              value={dietaryPreference}
              onChange={(e) => setDietaryPreference(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1">Weight unit</label>
            <select
              value={weightUnit}
              onChange={(e) => setWeightUnit(e.target.value as WeightUnit)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            >
              <option value="kg">Kilograms (kg)</option>
              <option value="lb">Pounds (lb)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1">Height unit</label>
            <select
              value={heightUnit}
              onChange={(e) => setHeightUnit(e.target.value as HeightUnit)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            >
              <option value="cm">Centimetres (cm)</option>
              <option value="in">Inches (in)</option>
            </select>
          </div>
        </div>

        {/* Private Approved Email Allowlist */}
        <div className="pt-2 border-t border-[#E2E8F0] dark:border-slate-800 space-y-1.5">
          <label className="block text-xs font-medium text-[#334155] dark:text-slate-200 inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#0D766E]" />
            Optional Private Approved Email List (comma-separated)
          </label>
          <input
            type="text"
            value={approvedEmailsRaw}
            onChange={(e) => setApprovedEmailsRaw(e.target.value)}
            placeholder="Leave empty for single-user private access (recommended)"
            className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
          />
          <p className="text-[11px] text-[#64748B] dark:text-slate-400">
            All records in Cloud Firestore are strictly isolated to your authenticated user ID regardless of this list.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save settings'}
        </button>
      </form>

      {/* Privacy Consents & Module Visibility */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#0D9488]" />
          <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
            Privacy Consents &amp; Visible Life Area Modules
          </h2>
        </div>

        <div className="space-y-2.5">
          <label className="min-h-[44px] rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 px-3.5 py-2.5 flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(profile?.cycleAwarePlanningConsent)}
              onChange={(e) =>
                saveProfilePatch({ cycleAwarePlanningConsent: e.target.checked })
              }
              className="w-4 h-4 accent-[#DB2777]"
            />
            <span className="text-xs text-[#334155] dark:text-slate-200 leading-snug">
              Opt-in Cycle-Aware Planning: gently suggest lower-intensity pacing in Planner &amp; My Life Coach on active period days.
            </span>
          </label>

          <label className="min-h-[44px] rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 px-3.5 py-2.5 flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={profile?.neutralLockScreenNotifications ?? true}
              onChange={(e) =>
                saveProfilePatch({ neutralLockScreenNotifications: e.target.checked })
              }
              className="w-4 h-4 accent-[#0D9488]"
            />
            <span className="text-xs text-[#334155] dark:text-slate-200 leading-snug">
              Neutral Lock-Screen Reminders: never show sensitive health or personal titles on device alerts.
            </span>
          </label>
        </div>

        <div className="pt-2 border-t border-[#E2E8F0] dark:border-slate-800 space-y-2">
          <p className="text-xs font-semibold text-[#334155] dark:text-slate-200">
            Show or hide modules in Life Areas
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {TOGGLEABLE_MODULES.map((m) => {
              const visible = !hiddenSet.has(m.id);
              return (
                <label
                  key={m.id}
                  className="min-h-[44px] rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 px-3 flex items-center gap-2.5 cursor-pointer text-xs text-[#334155] dark:text-slate-200"
                >
                  <input
                    type="checkbox"
                    checked={visible}
                    onChange={() => toggleHiddenModule(m.id)}
                    className="w-4 h-4 accent-[#0D9488]"
                  />
                  {m.label}
                </label>
              );
            })}
          </div>
        </div>
      </section>

      {/* Secure Account & Data Deletion */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/50 p-5 space-y-3">
        <div className="flex items-center gap-2 text-[#DC2626]">
          <Trash2 className="w-4 h-4" />
          <h2 className="text-base font-semibold">Delete All Personal Data</h2>
        </div>
        <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
          Permanently erases your profile, tasks, sleep, caffeine, nutrition, menstrual records, child profiles, notes, reminders, and reviews from your cloud database, then signs you out.
        </p>

        {!showDeleteBox ? (
          <button
            type="button"
            onClick={() => setShowDeleteBox(true)}
            className="min-h-[44px] px-4 rounded-xl border border-red-200 dark:border-red-800 text-xs font-semibold text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            Request data deletion…
          </button>
        ) : (
          <div className="rounded-xl bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-800 p-4 space-y-3">
            <div className="flex items-start gap-2 text-xs text-[#DC2626] dark:text-red-300">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                This cannot be undone. We strongly recommend downloading a JSON backup first.
              </span>
            </div>

            <button
              type="button"
              onClick={handlePreDeleteBackup}
              className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-[#334155] dark:text-slate-200"
            >
              Download safety JSON backup first
            </button>

            <div>
              <label className="block text-xs font-medium text-[#DC2626] dark:text-red-300 mb-1">
                Type DELETE to permanently erase all records
              </label>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="DELETE"
                className="w-full max-w-xs min-h-[44px] px-3 rounded-xl border border-red-300 dark:border-red-800 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={deleting || deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
                onClick={handleConfirmDelete}
                className="min-h-[44px] px-4 rounded-xl bg-[#DC2626] text-white text-xs font-semibold disabled:opacity-40"
              >
                {deleting ? 'Deleting…' : 'Permanently delete my data'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDeleteBox(false);
                  setDeleteConfirmText('');
                }}
                className="min-h-[44px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium text-[#334155] dark:text-slate-200"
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
