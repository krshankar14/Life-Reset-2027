import React from 'react';
import {
  ArrowLeft,
  Baby,
  Bell,
  ChevronRight,
  Coffee,
  FileText,
  Flower2,
  Heart,
  Layers,
  Moon,
  Utensils,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { PLANNED_RELEASES_CATALOG } from '../../lib/templates';
import {
  analyzeMenstrualCycles,
  formatDurationMinutes,
  toISODate,
} from '../../lib/utils';
import type { LifeAreaModuleId, QuickAddActionType } from '../../types/models';
import { SleepModule } from './SleepModule';
import { CaffeineModule } from './CaffeineModule';
import { NutritionModule } from './NutritionModule';
import { MenstrualModule } from './MenstrualModule';
import { ChildrenModule } from './ChildrenModule';
import { WellnessResetModule } from './WellnessResetModule';
import { NotesJournalView } from '../notes/NotesJournalView';
import { RemindersCentreView } from '../reminders/RemindersCentreView';

interface LifeAreasHubProps {
  activeModule: LifeAreaModuleId | null;
  onSelectModule: (mod: LifeAreaModuleId | null) => void;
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

export const LifeAreasHub: React.FC<LifeAreasHubProps> = ({
  activeModule,
  onSelectModule,
  onOpenQuickAdd,
}) => {
  const {
    profile,
    sleepLogs,
    caffeineLogs,
    mealPlans,
    groceryItems,
    menstrualCycles,
    childProfiles,
    wellnessCheckIns,
    notes,
    reminders,
  } = useAppData();

  const today = toISODate();
  const hiddenSet = new Set(profile?.hiddenModules || []);

  if (activeModule) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => onSelectModule(null)}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm font-medium text-[#0D766E] dark:text-teal-400 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Life Areas
        </button>

        {activeModule === 'sleep' && <SleepModule onOpenQuickAdd={onOpenQuickAdd} />}
        {activeModule === 'caffeine' && <CaffeineModule onOpenQuickAdd={onOpenQuickAdd} />}
        {activeModule === 'nutrition' && <NutritionModule onOpenQuickAdd={onOpenQuickAdd} />}
        {activeModule === 'menstrual' && <MenstrualModule onOpenQuickAdd={onOpenQuickAdd} />}
        {activeModule === 'children' && <ChildrenModule onOpenQuickAdd={onOpenQuickAdd} />}
        {activeModule === 'wellness' && <WellnessResetModule onOpenQuickAdd={onOpenQuickAdd} />}
        {activeModule === 'notes' && <NotesJournalView onOpenQuickAdd={onOpenQuickAdd} />}
        {activeModule === 'reminders' && <RemindersCentreView onOpenQuickAdd={onOpenQuickAdd} />}
      </div>
    );
  }

  const latestSelfSleep = sleepLogs.find((s) => s.subjectId === 'self');
  const todayCafCount = caffeineLogs
    .filter((c) => c.date === today)
    .reduce((sum, c) => sum + c.servings, 0);
  const cycleSummary = analyzeMenstrualCycles(menstrualCycles, today);
  const activeRemindersCount = reminders.filter((r) => r.status === 'active').length;
  const todayWellness = wellnessCheckIns.find((w) => w.date === today);

  const allModules: {
    id: LifeAreaModuleId;
    title: string;
    subtitle: string;
    metric: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'sleep',
      title: 'Sleep Management',
      subtitle: 'Individual & child sleep logs, gradual bedtime shifts',
      metric: latestSelfSleep
        ? `Last: ${formatDurationMinutes(latestSelfSleep.durationMinutes)}`
        : 'No logs yet',
      icon: <Moon className="w-5 h-5 text-[#6366F1]" />,
    },
    {
      id: 'caffeine',
      title: 'Caffeine Management',
      subtitle: 'Honest logging, cutoff time & gentle gradual reduction',
      metric: todayCafCount > 0 ? `${todayCafCount} today` : '0 logged today',
      icon: <Coffee className="w-5 h-5 text-[#D97706]" />,
    },
    {
      id: 'nutrition',
      title: 'Nutrition & Meal Planner',
      subtitle: '7-day Indian meal calendar, deduplicated grocery & water',
      metric: `${mealPlans.length} meals · ${groceryItems.filter((g) => !g.checked).length} to buy`,
      icon: <Utensils className="w-5 h-5 text-[#16A34A]" />,
    },
    {
      id: 'menstrual',
      title: 'Period & Menstrual Health',
      subtitle: 'Private-by-default cycle history, symptoms & opt-in planning',
      metric: cycleSummary.hasData
        ? cycleSummary.currentCycleDay
          ? `Cycle day ${cycleSummary.currentCycleDay}`
          : 'Logged'
        : 'Private · No entries',
      icon: <Flower2 className="w-5 h-5 text-[#DB2777]" />,
    },
    {
      id: 'children',
      title: "Children's Profiles & Routines",
      subtitle: 'Independent twin/child profiles, routines & calm observations',
      metric:
        childProfiles.length > 0
          ? `${childProfiles.length} ${childProfiles.length === 1 ? 'profile' : 'profiles'}`
          : 'Add child profiles',
      icon: <Baby className="w-5 h-5 text-[#0D9488]" />,
    },
    {
      id: 'wellness',
      title: 'Daily Wellness & Personal Reset',
      subtitle: '5 / 10 / 20-min guided resets, check-ins & reflections',
      metric:
        todayWellness?.personalWellbeingMinutes !== undefined
          ? `${todayWellness.personalWellbeingMinutes} min today`
          : 'Start a 5-min reset',
      icon: <Heart className="w-5 h-5 text-[#8B5CF6]" />,
    },
    {
      id: 'notes',
      title: 'My Notes & Journal',
      subtitle: 'Consolidated private notes linked across all modules',
      metric: `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}`,
      icon: <FileText className="w-5 h-5 text-[#0D766E]" />,
    },
    {
      id: 'reminders',
      title: 'Reminders & Notifications',
      subtitle: 'Recurring reminders, quiet hours & neutral lock-screen privacy',
      metric: `${activeRemindersCount} active`,
      icon: <Bell className="w-5 h-5 text-[#D97706]" />,
    },
  ];
  const modules = allModules.filter((m) => !hiddenSet.has(m.id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#334155] dark:text-slate-100">
          Life Areas
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
          All personal health, family, routine, note, and reminder modules in one calm place.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {modules.map((mod) => (
          <button
            key={mod.id}
            type="button"
            onClick={() => onSelectModule(mod.id)}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#0D9488]/60 p-4 text-left flex items-start gap-3.5 transition-colors"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 flex items-center justify-center shrink-0">
              {mod.icon}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100 truncate">
                  {mod.title}
                </h2>
                <ChevronRight className="w-4 h-4 text-[#64748B] shrink-0" />
              </div>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 leading-snug">
                {mod.subtitle}
              </p>
              <p className="text-xs font-semibold text-[#0D766E] dark:text-teal-400 mt-2 tabular-nums">
                {mod.metric}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Transparent roadmap for Releases 2-4 (no dead links) */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#64748B]" />
          <h2 className="text-sm font-semibold text-[#334155] dark:text-slate-100">
            Planned Modules (Releases 2–4)
          </h2>
        </div>
        <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
          Following the controlled release strategy, Release 1 focuses on your complete daily lifestyle foundation. Upcoming modules below are clearly marked as planned rather than showing non-functional buttons.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {PLANNED_RELEASES_CATALOG.map((rel) => (
            <div
              key={rel.release}
              className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 p-3.5 space-y-2"
            >
              <p className="text-xs font-semibold text-[#0D766E] dark:text-teal-400">
                {rel.release} · {rel.title}
              </p>
              <ul className="space-y-1 text-xs text-[#64748B] dark:text-slate-400 list-disc list-inside">
                {rel.modules.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
