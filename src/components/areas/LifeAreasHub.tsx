import React from 'react';
import { ArrowLeft } from 'lucide-react';
import type { LifeAreaModuleId, QuickAddActionType } from '../../types/models';
import { SleepModule } from './SleepModule';
import { CaffeineModule } from './CaffeineModule';
import { NutritionModule } from './NutritionModule';
import { MenstrualModule } from './MenstrualModule';
import { ChildrenModule } from './ChildrenModule';
import { WellnessResetModule } from './WellnessResetModule';
import { FocusedAreaModule } from './FocusedAreaModule';
import { NotesJournalView } from '../notes/NotesJournalView';
import { RemindersCentreView } from '../reminders/RemindersCentreView';

interface LifeAreasHubProps {
  activeModule: LifeAreaModuleId;
  onBack: () => void;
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
  onBack,
  onOpenQuickAdd,
}) => {
  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-medium text-[#0D9488] dark:text-teal-400 hover:opacity-80"
      >
        <ArrowLeft className="w-4 h-4" /> Home
      </button>

      {activeModule === 'sleep' && <SleepModule onOpenQuickAdd={onOpenQuickAdd} />}
      {activeModule === 'caffeine' && <CaffeineModule onOpenQuickAdd={onOpenQuickAdd} />}
      {activeModule === 'nutrition' && <NutritionModule onOpenQuickAdd={onOpenQuickAdd} />}
      {activeModule === 'health' && <MenstrualModule onOpenQuickAdd={onOpenQuickAdd} />}
      {activeModule === 'children' && <ChildrenModule onOpenQuickAdd={onOpenQuickAdd} />}
      {activeModule === 'mental' && <WellnessResetModule onOpenQuickAdd={onOpenQuickAdd} />}
      {activeModule === 'fitness' && <FocusedAreaModule area="fitness" />}
      {activeModule === 'household' && <FocusedAreaModule area="household" />}
      {activeModule === 'relationship' && <FocusedAreaModule area="relationship" />}
      {activeModule === 'career' && <FocusedAreaModule area="career" />}
      {activeModule === 'independence' && <FocusedAreaModule area="independence" />}
      {activeModule === 'notes' && <NotesJournalView onOpenQuickAdd={onOpenQuickAdd} />}
      {activeModule === 'reminders' && <RemindersCentreView onOpenQuickAdd={onOpenQuickAdd} />}
    </div>
  );
};
