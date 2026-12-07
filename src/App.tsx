import React, { Suspense, useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  CalendarDays,
  Compass,
  Database,
  FileText,
  Home,
  LayoutGrid,
  Plus,
  Search,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import { AppDataProvider, useAppData } from './context/AppDataContext';
import { getTranslations } from './lib/i18n';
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
import { AuthScreen } from './components/auth/AuthScreen';
import { OnboardingFlow } from './components/onboarding/OnboardingFlow';
import { TodayDashboard } from './components/today/TodayDashboard';
import { PlannerView } from './components/planner/PlannerView';
import { RoadmapView } from './components/roadmap/RoadmapView';
import { LifeAreasHub } from './components/areas/LifeAreasHub';
import { ProgressView } from './components/progress/ProgressView';
import { QuickAddSheet } from './components/quickadd/QuickAddSheet';
import { NotesJournalView } from './components/notes/NotesJournalView';
import { RemindersCentreView } from './components/reminders/RemindersCentreView';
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
  // Spans midnight (e.g. 22:00 -> 07:00)
  return nowHHMM >= startHHMM || nowHHMM <= endHHMM;
}

const AppShell: React.FC = () => {
  const {
    authReady,
    user,
    dataLoading,
    accessDeniedMessage,
    profile,
    reminders,
    updateReminder,
    signOutAndClear,
    showToast,
  } = useAppData();

  const [activeTab, setActiveTab] = useState<PrimaryTab>('today');
  const [activeModule, setActiveModule] = useState<LifeAreaModuleId | null>(null);
  const [secondaryView, setSecondaryView] = useState<SecondaryOverlay>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  // Quick Add state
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

  const navigateTab = useCallback((tab: PrimaryTab) => {
    setSecondaryView(null);
    if (tab !== 'areas') {
      setActiveModule(null);
    }
    setActiveTab(tab);
  }, []);

  const openLifeAreaModule = useCallback((mod: LifeAreaModuleId) => {
    setSecondaryView(null);
    setActiveTab('areas');
    setActiveModule(mod);
  }, []);

  // In-app due-reminder checker (respects quiet hours, avoids duplicate firing, uses neutral text if configured)
  useEffect(() => {
    if (!user || !profile?.onboardingCompleted || reminders.length === 0) return;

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
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification('Life Reset 2027', { body: bodyText });
          } catch {
            // Browser may block Notification constructor in some iframe contexts
          }
        }
        updateReminder(rem.id, { lastTriggeredAt: now.toISOString() }).catch(() => {
          // Ignore silent tick update error
        });
      }
    };

    checkDue();
    const timer = window.setInterval(checkDue, 60_000);
    return () => window.clearInterval(timer);
  }, [user, profile, reminders, updateReminder, showToast]);

  // 1. Auth Loading Gate
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="text-lg font-bold text-[#0D766E] dark:text-teal-400">Life Reset 2027</p>
          <p className="text-xs text-[#64748B]">Preparing your private workspace…</p>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated Screen
  if (!user) {
    return <AuthScreen />;
  }

  // 3. Initial Data Loading Skeleton
  if (dataLoading && !profile) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-3">
          <div className="h-8 w-48 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse mx-auto" />
          <div className="h-28 rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 animate-pulse" />
          <div className="h-28 rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 animate-pulse" />
        </div>
      </div>
    );
  }

  // 4. Optional Private Access Allowlist Rejection
  if (accessDeniedMessage) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-6 text-center space-y-4">
          <ShieldAlert className="w-8 h-8 text-[#D97706] mx-auto" />
          <h1 className="text-lg font-bold text-[#334155] dark:text-slate-100">
            Private Access Restricted
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">{accessDeniedMessage}</p>
          <button
            type="button"
            onClick={signOutAndClear}
            className="min-h-[44px] px-5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  // 5. Optional 3-Step Onboarding Flow
  if (profile && !profile.onboardingCompleted) {
    return (
      <>
        <OfflineBanner />
        <OnboardingFlow />
        <ToastBar />
      </>
    );
  }

  const t = getTranslations(profile?.language || 'en');
  const activeReminderCount = reminders.filter((r) => r.status === 'active').length;

  const navItems: { id: PrimaryTab; label: string; icon: React.ReactNode }[] = [
    { id: 'today', label: t.tabs.today, icon: <Home className="w-5 h-5" /> },
    { id: 'planner', label: t.tabs.planner, icon: <CalendarDays className="w-5 h-5" /> },
    { id: 'roadmap', label: t.tabs.roadmap, icon: <Compass className="w-5 h-5" /> },
    { id: 'areas', label: t.tabs.areas, icon: <LayoutGrid className="w-5 h-5" /> },
    { id: 'progress', label: t.tabs.progress, icon: <BarChart3 className="w-5 h-5" /> },
  ];

  const renderMainContent = () => {
    if (secondaryView === 'notes') {
      return (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSecondaryView(null)}
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-[#0D766E] dark:text-teal-400 hover:underline"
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
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-[#0D766E] dark:text-teal-400 hover:underline"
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
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-[#0D766E] dark:text-teal-400 hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <Suspense
            fallback={
              <div className="h-64 rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 animate-pulse" />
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
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-[#0D766E] dark:text-teal-400 hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <SettingsView onOpenExportImport={() => setSecondaryView('export_import')} />
        </div>
      );
    }

    switch (activeTab) {
      case 'today':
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
            onOpenQuickAdd={openQuickAdd}
            onOpenExport={() => setSecondaryView('export_import')}
          />
        );
      case 'roadmap':
        return <RoadmapView onOpenQuickAdd={openQuickAdd} />;
      case 'areas':
        return (
          <LifeAreasHub
            activeModule={activeModule}
            onSelectModule={setActiveModule}
            onOpenQuickAdd={openQuickAdd}
          />
        );
      case 'progress':
        return <ProgressView onOpenExport={() => setSecondaryView('export_import')} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-[#334155] dark:text-slate-100 flex flex-col">
      <OfflineBanner />

      <div className="flex flex-1 min-h-0">
        {/* Desktop Left Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen p-4 justify-between">
          <div className="space-y-5 overflow-y-auto">
            <div className="px-2 pt-1">
              <p className="text-lg font-bold tracking-tight text-[#0D766E] dark:text-teal-400">
                {t.appName}
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5">
                {t.tagline}
              </p>
            </div>

            <button
              type="button"
              onClick={() => openQuickAdd('menu')}
              className="w-full min-h-[44px] px-4 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" /> {t.actions.quickAdd}
            </button>

            <nav className="space-y-1" aria-label="Primary navigation">
              {navItems.map((item) => {
                const isActive = !secondaryView && activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTab(item.id)}
                    className={`w-full min-h-[44px] px-3 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors ${
                      isActive
                        ? 'bg-[#EAF5F2] dark:bg-teal-950/60 text-[#0D766E] dark:text-teal-300 font-semibold'
                        : 'text-[#64748B] dark:text-slate-400 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 hover:text-[#334155] dark:hover:text-slate-100'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 space-y-1">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="w-full min-h-[44px] px-3 rounded-xl text-sm text-[#64748B] dark:text-slate-400 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 flex items-center gap-3"
              >
                <Search className="w-4 h-4" /> Search
              </button>
              <button
                type="button"
                onClick={() => setSecondaryView('notes')}
                className={`w-full min-h-[44px] px-3 rounded-xl text-sm flex items-center gap-3 ${
                  secondaryView === 'notes'
                    ? 'bg-[#EAF5F2] dark:bg-teal-950/60 text-[#0D766E] dark:text-teal-300 font-semibold'
                    : 'text-[#64748B] dark:text-slate-400 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
                }`}
              >
                <FileText className="w-4 h-4" /> My Notes &amp; Journal
              </button>
              <button
                type="button"
                onClick={() => setSecondaryView('reminders')}
                className={`w-full min-h-[44px] px-3 rounded-xl text-sm flex items-center justify-between ${
                  secondaryView === 'reminders'
                    ? 'bg-[#EAF5F2] dark:bg-teal-950/60 text-[#0D766E] dark:text-teal-300 font-semibold'
                    : 'text-[#64748B] dark:text-slate-400 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
                }`}
              >
                <span className="inline-flex items-center gap-3">
                  <Bell className="w-4 h-4" /> Reminders
                </span>
                {activeReminderCount > 0 && (
                  <span className="text-xs font-semibold tabular-nums">{activeReminderCount}</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setSecondaryView('export_import')}
                className={`w-full min-h-[44px] px-3 rounded-xl text-sm flex items-center gap-3 ${
                  secondaryView === 'export_import'
                    ? 'bg-[#EAF5F2] dark:bg-teal-950/60 text-[#0D766E] dark:text-teal-300 font-semibold'
                    : 'text-[#64748B] dark:text-slate-400 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
                }`}
              >
                <Database className="w-4 h-4" /> Export &amp; Backup
              </button>
              <button
                type="button"
                onClick={() => setSecondaryView('settings')}
                className={`w-full min-h-[44px] px-3 rounded-xl text-sm flex items-center gap-3 ${
                  secondaryView === 'settings'
                    ? 'bg-[#EAF5F2] dark:bg-teal-950/60 text-[#0D766E] dark:text-teal-300 font-semibold'
                    : 'text-[#64748B] dark:text-slate-400 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
                }`}
              >
                <Settings className="w-4 h-4" /> Settings &amp; Privacy
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 space-y-2">
            <PWAInstallButton compact />
            <p className="text-[11px] text-[#64748B] dark:text-slate-400 px-1 truncate">
              Private · {profile?.preferredName || user.displayName}
            </p>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Compact Mobile Header (52px high so header + bottom nav stays <= 15% of viewport) */}
          <header className="lg:hidden sticky top-0 z-30 h-13 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-[#E2E8F0] dark:border-slate-800 px-3 flex items-center justify-between no-print">
            <button
              type="button"
              onClick={() => navigateTab('today')}
              className="text-left"
            >
              <span className="text-base font-bold tracking-tight text-[#0D766E] dark:text-teal-400">
                {t.appName}
              </span>
            </button>

            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search"
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#64748B] dark:text-slate-300"
              >
                <Search className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSecondaryView('notes')}
                aria-label="My Notes & Journal"
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#64748B] dark:text-slate-300"
              >
                <FileText className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSecondaryView('reminders')}
                aria-label="Reminders"
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#64748B] dark:text-slate-300 relative"
              >
                <Bell className="w-4 h-4" />
                {activeReminderCount > 0 && (
                  <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#0D9488]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setSecondaryView('settings')}
                aria-label="Settings & Privacy"
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#64748B] dark:text-slate-300"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Main Workspace Container */}
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-28 lg:pb-10">
            {renderMainContent()}
          </main>
        </div>
      </div>

      {/* Mobile Floating Quick Add Button */}
      <button
        type="button"
        onClick={() => openQuickAdd('menu')}
        aria-label="Quick Add"
        className="lg:hidden fixed right-4 bottom-20 z-30 w-13 h-13 rounded-2xl bg-[#0D9488] hover:bg-[#0D766E] text-white shadow-lg flex items-center justify-center transition-transform active:scale-95 no-print"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Mobile Fixed 5-Tab Bottom Navigation */}
      <nav
        aria-label="Mobile primary navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-t border-[#E2E8F0] dark:border-slate-800 pb-safe no-print"
      >
        <div className="grid grid-cols-5 h-15">
          {navItems.map((item) => {
            const isActive = !secondaryView && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-[#0D766E] dark:text-teal-400 font-semibold'
                    : 'text-[#64748B] dark:text-slate-400'
                }`}
              >
                {item.icon}
                <span className="truncate max-w-full px-1">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals, Quick Add Bottom Sheet & Toasts */}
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
