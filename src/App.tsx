import React, { Suspense, useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  Home,
  Moon,
  Plus,
  Sun,
  TrendingUp,
  User,
  Waypoints,
} from 'lucide-react';
import { AppDataProvider, useAppData } from './context/AppDataContext';
import { toHHMM, toISODate } from './lib/utils';
import type {
  LifeAreaModuleId,
  PrimaryTab,
  QuickAddActionType,
  SecondaryOverlay,
} from './types/models';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { OfflineBanner, PWAInstallButton } from './components/common/PWAWidgets';
import { ToastBar } from './components/common/ToastBar';
import { SearchModal } from './components/common/SearchModal';
import { OnboardingFlow } from './components/onboarding/OnboardingFlow';
import { TodayDashboard } from './components/today/TodayDashboard';
import { PlannerView } from './components/planner/PlannerView';
import { RoadmapView } from './components/roadmap/RoadmapView';
import { LifeAreasHub } from './components/areas/LifeAreasHub';
import { ProgressView } from './components/progress/ProgressView';
import { QuickAddSheet } from './components/quickadd/QuickAddSheet';
import { NotesJournalView } from './components/notes/NotesJournalView';
import { RemindersCentreView } from './components/reminders/RemindersCentreView';
import { ProfileHubView } from './components/settings/ProfileHubView';
import { SettingsView } from './components/settings/SettingsView';

const LazyExportImportView = React.lazy(() =>
  import('./components/settings/ExportImportView').then((m) => ({
    default: m.ExportImportView,
  }))
);

function isWithinQuietHours(nowHHMM: string, startHHMM: string, endHHMM: string): boolean {
  if (!startHHMM || !endHHMM) return false;
  if (startHHMM <= endHHMM) {
    return nowHHMM >= startHHMM && nowHHMM <= endHHMM;
  }
  return nowHHMM >= startHHMM || nowHHMM <= endHHMM;
}

const BrandFlowerIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="7.5" r="2.7" />
    <circle cx="16.2" cy="10.8" r="2.7" />
    <circle cx="14.6" cy="15.7" r="2.7" />
    <circle cx="9.4" cy="15.7" r="2.7" />
    <circle cx="7.8" cy="10.8" r="2.7" />
    <circle cx="12" cy="12" r="1.4" fill="currentColor" />
  </svg>
);

const AppShell: React.FC = () => {
  const {
    dataLoading,
    profile,
    reminders,
    updateReminder,
    saveProfilePatch,
    showToast,
  } = useAppData();

  const [activeTab, setActiveTab] = useState<PrimaryTab>('home');
  const [plannerInitialMode, setPlannerInitialMode] = useState<'daily' | 'checklists'>('daily');
  const [activeModule, setActiveModule] = useState<LifeAreaModuleId | null>(null);
  const [secondaryView, setSecondaryView] = useState<SecondaryOverlay>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddAction, setQuickAddAction] = useState<QuickAddActionType>('menu');
  const [quickAddContext, setQuickAddContext] = useState<
    | {
        module?: string;
        linkedEntityType?: string;
        linkedEntityId?: string;
        linkedEntityTitle?: string;
      }
    | undefined
  >(undefined);

  const openQuickAdd = useCallback(
    (
      action: QuickAddActionType,
      linkedContext?: {
        module?: string;
        linkedEntityType?: string;
        linkedEntityId?: string;
        linkedEntityTitle?: string;
      }
    ) => {
      setQuickAddAction(action);
      setQuickAddContext(linkedContext);
      setQuickAddOpen(true);
    },
    []
  );

  const navigateTab = useCallback(
    (tab: PrimaryTab, plannerMode?: 'daily' | 'checklists') => {
      setSecondaryView(null);
      setActiveModule(null);
      if (tab === 'planner' && plannerMode) {
        setPlannerInitialMode(plannerMode);
      }
      setActiveTab(tab);
    },
    []
  );

  const openLifeAreaModule = useCallback((mod: LifeAreaModuleId) => {
    setSecondaryView(null);
    setActiveModule(mod);
  }, []);

  // Gentle in-app due-reminder checker
  useEffect(() => {
    if (!profile?.onboardingCompleted || reminders.length === 0) return;

    const checkDue = () => {
      const now = new Date();
      const todayIso = toISODate(now);
      const nowHHMM = toHHMM(now);
      if (
        isWithinQuietHours(
          nowHHMM,
          profile.quietHoursStart || '22:00',
          profile.quietHoursEnd || '07:00'
        )
      ) {
        return;
      }

      for (const rem of reminders) {
        if (rem.status !== 'active') continue;
        const isDueToday =
          rem.date === todayIso || (rem.recurrence === 'daily' && rem.date <= todayIso);
        if (!isDueToday) continue;
        if (rem.time > nowHHMM) continue;
        if (rem.lastTriggeredAt && rem.lastTriggeredAt.startsWith(todayIso)) continue;

        const bodyText =
          rem.neutralLockScreen || profile.neutralLockScreenNotifications
            ? 'You have a personal reminder in Life Reset 2027.'
            : rem.title;

        showToast({ text: `Reminder: ${rem.title}`, tone: 'info' });
        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification('Life Reset 2027', { body: bodyText });
          } catch {
            // Ignore restricted iframe notification context
          }
        }
        updateReminder(rem.id, { lastTriggeredAt: now.toISOString() }).catch(() => {});
      }
    };

    checkDue();
    const timer = window.setInterval(checkDue, 60_000);
    return () => window.clearInterval(timer);
  }, [profile, reminders, updateReminder, showToast]);

  // Loading Skeleton
  if (dataLoading && !profile) {
    return (
      <div className="min-h-screen bg-[#F4F7F6] dark:bg-[#090C0E] flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-3">
          <div className="h-8 w-44 rounded-2xl bg-slate-200 dark:bg-white/10 animate-pulse mx-auto" />
          <div className="h-32 rounded-3xl bg-white dark:bg-[#13181C] animate-pulse" />
        </div>
      </div>
    );
  }

  // Calm 3-Step Onboarding
  if (profile && !profile.onboardingCompleted) {
    return (
      <>
        <OfflineBanner />
        <OnboardingFlow />
        <ToastBar />
      </>
    );
  }

  const isDark = Boolean(profile?.darkMode);

  // Exact 5 bottom tabs matching attached mockup: Home | Planner | Roadmap | Progress | Profile
  const navItems: { id: PrimaryTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Home', icon: <Home className="w-5 h-5" strokeWidth={1.75} /> },
    { id: 'planner', label: 'Planner', icon: <CalendarDays className="w-5 h-5" strokeWidth={1.75} /> },
    { id: 'roadmap', label: 'Roadmap', icon: <Waypoints className="w-5 h-5" strokeWidth={1.75} /> },
    { id: 'progress', label: 'Progress', icon: <TrendingUp className="w-5 h-5" strokeWidth={1.75} /> },
    { id: 'profile', label: 'Profile', icon: <User className="w-5 h-5" strokeWidth={1.75} /> },
  ];

  const renderMainContent = () => {
    if (secondaryView === 'notes') {
      return (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSecondaryView(null)}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-medium text-[#0D9488] dark:text-teal-400"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <NotesJournalView onOpenQuickAdd={openQuickAdd} />
        </div>
      );
    }
    if (secondaryView === 'reminders') {
      return (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSecondaryView(null)}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-medium text-[#0D9488] dark:text-teal-400"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <RemindersCentreView onOpenQuickAdd={openQuickAdd} />
        </div>
      );
    }
    if (secondaryView === 'export_import') {
      return (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSecondaryView(null)}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-medium text-[#0D9488] dark:text-teal-400"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <Suspense
            fallback={
              <div className="h-64 rounded-3xl bg-white dark:bg-[#13181C] animate-pulse" />
            }
          >
            <LazyExportImportView />
          </Suspense>
        </div>
      );
    }
    if (secondaryView === 'settings') {
      return (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSecondaryView(null)}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-medium text-[#0D9488] dark:text-teal-400"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <SettingsView onOpenExportImport={() => setSecondaryView('export_import')} />
        </div>
      );
    }

    if (activeModule) {
      return (
        <LifeAreasHub
          activeModule={activeModule}
          onBack={() => setActiveModule(null)}
          onOpenQuickAdd={openQuickAdd}
        />
      );
    }

    switch (activeTab) {
      case 'home':
        return (
          <TodayDashboard
            onNavigateTab={navigateTab}
            onOpenModule={openLifeAreaModule}
            onOpenQuickAdd={openQuickAdd}
          />
        );
      case 'planner':
        return (
          <PlannerView
            initialMode={plannerInitialMode}
            onOpenQuickAdd={openQuickAdd}
            onOpenExport={() => setSecondaryView('export_import')}
          />
        );
      case 'roadmap':
        return <RoadmapView onOpenQuickAdd={openQuickAdd} />;
      case 'progress':
        return <ProgressView onOpenExport={() => setSecondaryView('export_import')} />;
      case 'profile':
        return (
          <ProfileHubView
            onOpenSecondary={setSecondaryView}
            onOpenSearch={() => setSearchOpen(true)}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7F6] dark:bg-[#090C0E] text-slate-800 dark:text-slate-100 flex flex-col">
      <OfflineBanner />

      <div className="flex flex-1 min-h-0">
        {/* Serene Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#E5ECEA] dark:border-white/[0.07] bg-white dark:bg-[#0D1114] sticky top-0 h-screen p-5 justify-between">
          <div className="space-y-6">
            <button
              type="button"
              onClick={() => navigateTab('home')}
              className="flex items-center gap-2.5 text-left px-1"
            >
              <span className="text-[#14B8A6]">
                <BrandFlowerIcon className="w-7 h-7" />
              </span>
              <div>
                <p className="text-base font-bold tracking-tight text-slate-800 dark:text-slate-100">
                  Life Reset 2027
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  One day at a time.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => openQuickAdd('menu')}
              className="w-full min-h-[46px] px-4 rounded-2xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" /> Quick Add
            </button>

            <nav className="space-y-1" aria-label="Primary navigation">
              {navItems.map((item) => {
                const isActive = !secondaryView && !activeModule && activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTab(item.id)}
                    className={`w-full min-h-[46px] px-3.5 rounded-2xl text-sm font-medium flex items-center gap-3 transition-colors ${
                      isActive
                        ? 'bg-[#E8F6F3] dark:bg-teal-500/15 text-[#0D766E] dark:text-teal-300 font-semibold'
                        : 'text-slate-500 dark:text-slate-400 hover:bg-[#F4F7F6] dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-[#E5ECEA] dark:border-white/[0.07]">
            <button
              type="button"
              onClick={() => saveProfilePatch({ darkMode: !isDark })}
              className="w-full min-h-[42px] px-3.5 rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.05] text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center justify-center gap-2"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-500" />}
              {isDark ? 'Soft Light Mode' : 'Calm Dark Mode'}
            </button>
            <PWAInstallButton compact />
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Serene Mobile Top Bar matching the attached screenshot */}
          <header className="lg:hidden sticky top-0 z-30 bg-[#F4F7F6]/90 dark:bg-[#090C0E]/90 backdrop-blur-md px-4 pt-3 pb-2 flex items-center justify-between no-print">
            <button
              type="button"
              onClick={() => navigateTab('home')}
              className="flex items-center gap-2.5 text-left"
            >
              <span className="text-[#14B8A6]">
                <BrandFlowerIcon className="w-7 h-7" />
              </span>
              <div>
                <p className="text-base font-bold tracking-tight leading-tight text-slate-800 dark:text-slate-100">
                  Life Reset 2027
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                  One day at a time. One better life.
                </p>
              </div>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => saveProfilePatch({ darkMode: !isDark })}
                aria-label="Toggle light or dark theme"
                className="min-h-[42px] min-w-[42px] rounded-full flex items-center justify-center text-slate-500 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10"
              >
                {isDark ? <Sun className="w-5 h-5 text-amber-300" /> : <Moon className="w-5 h-5" />}
              </button>
              <button
                type="button"
                onClick={() => navigateTab('profile')}
                aria-label="Open profile"
                className="min-h-[42px] min-w-[42px] rounded-full flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10"
              >
                <User className="w-5 h-5" strokeWidth={1.8} />
              </button>
            </div>
          </header>

          {/* Content Container */}
          <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 pb-28 lg:pb-10">
            {renderMainContent()}
          </main>
        </div>
      </div>

      {/* Subtle Soft Floating Quick Add Button on Mobile */}
      <button
        type="button"
        onClick={() => openQuickAdd('menu')}
        aria-label="Quick Add"
        className="lg:hidden fixed right-4 bottom-20 z-30 w-12 h-12 rounded-full bg-[#0D9488] hover:bg-[#0F766E] text-white shadow-lg flex items-center justify-center transition-transform active:scale-95 no-print"
      >
        <Plus className="w-5 h-5" />
      </button>

      {/* Mobile Bottom Nav — Exact 5 Tabs: Home | Planner | Roadmap | Progress | Profile */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#0D1114]/95 backdrop-blur-md border-t border-[#E5ECEA] dark:border-white/[0.08] pb-safe no-print"
      >
        <div className="grid grid-cols-5 h-16">
          {navItems.map((item) => {
            const isActive = !secondaryView && !activeModule && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-[#0D9488] dark:text-teal-400 font-semibold'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Toasts */}
      <QuickAddSheet
        open={quickAddOpen}
        initialAction={quickAddAction}
        linkedContext={quickAddContext}
        onClose={() => setQuickAddOpen(false)}
      />
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigateTab={navigateTab}
        onOpenModule={openLifeAreaModule}
      />
      <ToastBar />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppDataProvider>
        <AppShell />
      </AppDataProvider>
    </ErrorBoundary>
  );
}
