import React from 'react';
import {
  Bell,
  ChevronRight,
  Database,
  FileText,
  Moon,
  Search,
  Settings,
  Sun,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { PWAInstallButton } from '../common/PWAWidgets';
import type { SecondaryOverlay } from '../../types/models';

interface ProfileHubViewProps {
  onOpenSecondary: (view: SecondaryOverlay) => void;
  onOpenSearch: () => void;
}

export const ProfileHubView: React.FC<ProfileHubViewProps> = ({
  onOpenSecondary,
  onOpenSearch,
}) => {
  const { profile, notes, reminders, saveProfilePatch } = useAppData();

  const activeReminders = reminders.filter((r) => r.status === 'active').length;
  const isDark = Boolean(profile?.darkMode);

  const rows: {
    id: string;
    label: string;
    meta: string;
    icon: React.ReactNode;
    onClick: () => void;
  }[] = [
    {
      id: 'notes',
      label: 'My Notes & Journal',
      meta: `${notes.length} private`,
      icon: <FileText className="w-5 h-5 text-teal-500" />,
      onClick: () => onOpenSecondary('notes'),
    },
    {
      id: 'reminders',
      label: 'Reminders',
      meta: `${activeReminders} active`,
      icon: <Bell className="w-5 h-5 text-amber-500" />,
      onClick: () => onOpenSecondary('reminders'),
    },
    {
      id: 'search',
      label: 'Search Everything',
      meta: 'Tasks, notes, meals',
      icon: <Search className="w-5 h-5 text-indigo-500" />,
      onClick: onOpenSearch,
    },
    {
      id: 'export',
      label: 'Backup & Export',
      meta: 'PDF, CSV, JSON, ZIP',
      icon: <Database className="w-5 h-5 text-emerald-500" />,
      onClick: () => onOpenSecondary('export_import'),
    },
    {
      id: 'settings',
      label: 'Settings & Local Backup',
      meta: '1-tap backup, upload restore & privacy',
      icon: <Settings className="w-5 h-5 text-slate-500 dark:text-slate-400" />,
      onClick: () => onOpenSecondary('settings'),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Soft Profile Card */}
      <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#E8F6F3] dark:bg-teal-500/20 text-[#0D766E] dark:text-teal-300 flex items-center justify-center text-lg font-bold">
            {(profile?.preferredName || 'F').slice(0, 1).toUpperCase()}
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100">
              {profile?.preferredName || 'Friend'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Saved on this device · Works offline
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => saveProfilePatch({ darkMode: !isDark })}
          aria-label="Toggle theme"
          className="min-h-[44px] px-3.5 rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.06] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
        >
          {isDark ? (
            <>
              <Sun className="w-4 h-4 text-amber-400" /> Light
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-indigo-500" /> Dark
            </>
          )}
        </button>
      </section>

      {/* Clean Menu List */}
      <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] divide-y divide-[#E5ECEA] dark:divide-white/[0.06] overflow-hidden">
        {rows.map((row) => (
          <button
            key={row.id}
            type="button"
            onClick={row.onClick}
            className="w-full min-h-[62px] px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F8FAF9] dark:hover:bg-white/[0.03] transition-colors text-left"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              {row.icon}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {row.label}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500">{row.meta}</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        ))}
      </section>

      {/* Install PWA App Card */}
      <div className="pt-1">
        <PWAInstallButton />
      </div>
    </div>
  );
};
