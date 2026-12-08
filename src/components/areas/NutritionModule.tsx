import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Droplets,
  Plus,
  ShoppingBasket,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { createIndianVegetarianMealTemplate } from '../../lib/templates';
import {
  addDays,
  buildDeduplicatedGroceryCandidates,
  formatDateIN,
  getWeekStartMonday,
  makeSafeId,
  toISODate,
} from '../../lib/utils';
import { LOCAL_OWNER_ID } from '../../services/localStorageService';
import { BottomSheet } from '../common/BottomSheet';
import type { MealType, QuickAddActionType } from '../../types/models';

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const FULL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const NutritionModule: React.FC<{
  onOpenQuickAdd: (
    action: QuickAddActionType,
    linkedContext?: {
      module?: string;
      linkedEntityType?: string;
      linkedEntityId?: string;
      linkedEntityTitle?: string;
    }
  ) => void;
}> = () => {
  const {
    mealPlans,
    groceryItems,
    wellnessCheckIns,
    addMealPlanItem,
    addMealPlanBatch,
    updateMealPlanItem,
    deleteMealPlanItem,
    addGroceryItem,
    addGroceryBatch,
    updateGroceryItem,
    deleteGroceryItem,
    upsertTodayWellness,
    showToast,
  } = useAppData();

  const today = toISODate();
  const [subTab, setSubTab] = useState<'meals' | 'grocery' | 'hydration'>('meals');
  const [weekStart, setWeekStart] = useState(getWeekStartMonday(today));
  const [selectedDay, setSelectedDay] = useState((new Date().getDay() + 6) % 7);
  const [addMealOpen, setAddMealOpen] = useState(false);

  const [mealType, setMealType] = useState<MealType>('breakfast');
  const [mealTitle, setMealTitle] = useState('');
  const [ingredientsText, setIngredientsText] = useState('');
  const [isFamilyMeal, setIsFamilyMeal] = useState(true);

  const [newGrocery, setNewGrocery] = useState('');
  const [newGroceryQty, setNewGroceryQty] = useState('');

  const weekMeals = useMemo(
    () => mealPlans.filter((m) => m.weekStartDate === weekStart),
    [mealPlans, weekStart]
  );

  const dayMeals = useMemo(
    () =>
      weekMeals
        .filter((m) => m.dayOfWeek === selectedDay)
        .sort((a, b) => {
          const ord: Record<MealType, number> = { breakfast: 0, lunch: 1, snack: 2, dinner: 3 };
          return ord[a.mealType] - ord[b.mealType];
        }),
    [weekMeals, selectedDay]
  );

  const todayWellness = wellnessCheckIns.find((w) => w.date === today);
  const waterGlasses = todayWellness?.waterGlasses ?? 0;

  const handleLoadIndianTemplate = async () => {
    if (weekMeals.length > 0) {
      showToast({ text: 'This week already has meals.', tone: 'info' });
      return;
    }
    const template = createIndianVegetarianMealTemplate(LOCAL_OWNER_ID, weekStart);
    await addMealPlanBatch(template);
  };

  const handleCopyWeekNext = async () => {
    if (weekMeals.length === 0) return;
    const nextWeek = addDays(weekStart, 7);
    if (mealPlans.some((m) => m.weekStartDate === nextWeek)) {
      showToast({ text: 'Next week already has meals.', tone: 'info' });
      return;
    }
    const cloned = weekMeals.map((m) => ({
      ...m,
      id: makeSafeId(`meal_c_${m.dayOfWeek}`),
      weekStartDate: nextWeek,
      date: addDays(nextWeek, m.dayOfWeek),
      completed: false,
    }));
    await addMealPlanBatch(cloned);
    setWeekStart(nextWeek);
  };

  const handleGenerateGrocery = async () => {
    if (weekMeals.length === 0) {
      showToast({ text: 'Add or load meals first.', tone: 'info' });
      return;
    }
    const candidates = buildDeduplicatedGroceryCandidates(weekMeals, groceryItems, LOCAL_OWNER_ID);
    await addGroceryBatch(candidates);
    setSubTab('grocery');
  };

  const handleAddMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealTitle.trim()) return;
    await addMealPlanItem({
      weekStartDate: weekStart,
      dayOfWeek: selectedDay,
      date: addDays(weekStart, selectedDay),
      mealType,
      title: mealTitle.trim().slice(0, 200),
      isFamilyMeal,
      ingredients: ingredientsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 30),
      completed: false,
    });
    setMealTitle('');
    setIngredientsText('');
    setAddMealOpen(false);
  };

  const handleAddManualGrocery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGrocery.trim()) return;
    const norm = newGrocery.trim().toLowerCase().replace(/\s+/g, ' ');
    if (groceryItems.some((g) => g.normalizedName === norm)) {
      showToast({ text: `"${newGrocery.trim()}" is already listed.`, tone: 'info' });
      return;
    }
    await addGroceryItem({
      name: newGrocery.trim().slice(0, 120),
      normalizedName: norm.slice(0, 120),
      category: 'Pantry',
      quantity: newGroceryQty.trim().slice(0, 64) || undefined,
      checked: false,
      inStock: false,
    });
    setNewGrocery('');
    setNewGroceryQty('');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1E293B] dark:text-slate-100">🥗 Nutrition</h1>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Meals, groceries &amp; water
          </p>
        </div>
        {subTab === 'meals' && (
          <button
            type="button"
            onClick={() => setAddMealOpen(true)}
            className="min-h-[42px] px-4 rounded-2xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add meal
          </button>
        )}
      </div>

      {/* Soft Segmented Tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#EBF1EF] dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08]">
        {(
          [
            ['meals', 'Meals'],
            ['grocery', `Grocery (${groceryItems.filter((g) => !g.checked).length})`],
            ['hydration', `Water (${waterGlasses})`],
          ] as ['meals' | 'grocery' | 'hydration', string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`min-h-[38px] rounded-xl text-xs font-semibold transition-all ${
              subTab === id
                ? 'bg-white dark:bg-white/[0.1] text-[#0D766E] dark:text-teal-300 shadow-xs'
                : 'text-[#64748B] dark:text-slate-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === 'meals' && (
        <div className="space-y-3.5">
          {/* Week strip + quick templates */}
          <div className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
                Week of {formatDateIN(weekStart)}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {weekMeals.length === 0 ? (
                  <button
                    type="button"
                    onClick={handleLoadIndianTemplate}
                    className="min-h-[36px] px-3 rounded-xl bg-teal-500/15 text-[#0D766E] dark:text-teal-300 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Load Indian veg plan
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleGenerateGrocery}
                      className="min-h-[36px] px-3 rounded-xl bg-teal-500/15 text-[#0D766E] dark:text-teal-300 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <ShoppingBasket className="w-3.5 h-3.5" /> Sync grocery
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyWeekNext}
                      className="min-h-[36px] px-3 rounded-xl bg-[#F4F7F6] dark:bg-white/[0.05] text-xs font-medium text-[#1E293B] dark:text-slate-200 inline-flex items-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5" /> Next week
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1">
              {DAY_NAMES.map((day, idx) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(idx)}
                  className={`min-h-[42px] rounded-2xl text-xs font-semibold transition-all ${
                    selectedDay === idx
                      ? 'bg-[#0D9488] text-white shadow-xs'
                      : 'bg-[#F4F7F6] dark:bg-white/[0.04] text-[#64748B] dark:text-slate-300'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>

          {/* Meals list */}
          <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4 space-y-2">
            <h2 className="text-sm font-semibold text-[#1E293B] dark:text-slate-100">
              {FULL_DAYS[selectedDay]}
            </h2>
            {dayMeals.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-slate-400 py-6 text-center">
                No meals planned. Tap &ldquo;Add meal&rdquo; or load the starter plan.
              </p>
            ) : (
              <div className="divide-y divide-[#E5ECEA] dark:divide-white/[0.06]">
                {dayMeals.map((m) => (
                  <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => updateMealPlanItem(m.id, { completed: !m.completed })}
                      className="flex items-center gap-3 text-left flex-1 min-w-0"
                    >
                      <span
                        className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                          m.completed
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'border-slate-300 dark:border-white/20'
                        }`}
                      >
                        {m.completed && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium capitalize text-teal-600 dark:text-teal-400">
                          {m.mealType} {m.isFamilyMeal ? '· Family' : '· Personal'}
                        </p>
                        <p
                          className={`text-sm font-medium truncate ${
                            m.completed
                              ? 'line-through text-[#64748B]'
                              : 'text-[#1E293B] dark:text-slate-100'
                          }`}
                        >
                          {m.title}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMealPlanItem(m.id)}
                      aria-label={`Remove ${m.title}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {subTab === 'grocery' && (
        <div className="space-y-3.5">
          <form
            onSubmit={handleAddManualGrocery}
            className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-3 flex gap-2"
          >
            <input
              type="text"
              required
              value={newGrocery}
              onChange={(e) => setNewGrocery(e.target.value)}
              placeholder="Add item…"
              className="flex-1 min-w-0 min-h-[42px] rounded-2xl bg-[#F4F7F6] dark:bg-[#0D1114] px-3.5 text-sm"
            />
            <input
              type="text"
              value={newGroceryQty}
              onChange={(e) => setNewGroceryQty(e.target.value)}
              placeholder="Qty"
              className="w-20 min-h-[42px] rounded-2xl bg-[#F4F7F6] dark:bg-[#0D1114] px-3 text-sm"
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-2xl bg-[#0D9488] text-white text-xs font-semibold"
            >
              Add
            </button>
          </form>

          <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1E293B] dark:text-slate-100">
                Grocery list
              </h2>
              <button
                type="button"
                onClick={handleGenerateGrocery}
                className="min-h-[34px] px-3 rounded-xl bg-teal-500/15 text-[#0D766E] dark:text-teal-300 text-xs font-semibold"
              >
                Sync meals
              </button>
            </div>
            {groceryItems.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-slate-400 py-6 text-center">
                Your grocery list is clear.
              </p>
            ) : (
              <div className="divide-y divide-[#E5ECEA] dark:divide-white/[0.06]">
                {groceryItems.map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => updateGroceryItem(item.id, { checked: !item.checked })}
                      className="flex items-center gap-3 flex-1 min-w-0 text-left min-h-[40px]"
                    >
                      <span
                        className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${
                          item.checked
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'border-slate-300 dark:border-white/20'
                        }`}
                      >
                        {item.checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span className="min-w-0">
                        <span
                          className={`block text-sm truncate ${
                            item.checked
                              ? 'line-through text-[#64748B]'
                              : 'text-[#1E293B] dark:text-slate-100'
                          }`}
                        >
                          {item.name} {item.quantity ? `(${item.quantity})` : ''}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateGroceryItem(item.id, { inStock: !item.inStock })}
                      className="min-h-[34px] px-2.5 rounded-xl bg-[#F4F7F6] dark:bg-white/[0.05] text-[11px] font-medium text-[#64748B] dark:text-slate-300"
                    >
                      {item.inStock ? 'In stock' : 'To buy'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteGroceryItem(item.id)}
                      aria-label={`Delete ${item.name}`}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {subTab === 'hydration' && (
        <section className="rounded-3xl bg-white dark:bg-[#13181C] border border-[#E5ECEA] dark:border-white/[0.08] p-7 text-center space-y-5">
          <div className="mx-auto w-14 h-14 rounded-3xl bg-sky-500/15 text-sky-500 dark:text-sky-400 flex items-center justify-center">
            <Droplets className="w-7 h-7" />
          </div>
          <div>
            <p className="text-3xl font-bold tabular-nums text-[#1E293B] dark:text-slate-100">
              {waterGlasses} glasses
            </p>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">Today</p>
          </div>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => upsertTodayWellness({ waterGlasses: Math.max(0, waterGlasses - 1) })}
              className="min-h-[46px] px-5 rounded-2xl bg-[#F4F7F6] dark:bg-white/[0.06] text-sm font-semibold text-[#1E293B] dark:text-slate-100"
            >
              − 1
            </button>
            <button
              type="button"
              onClick={() => upsertTodayWellness({ waterGlasses: Math.min(40, waterGlasses + 1) })}
              className="min-h-[46px] px-6 rounded-2xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold shadow-sm"
            >
              + 1 Glass 💧
            </button>
          </div>
        </section>
      )}

      {/* Slide-up Add Meal Sheet */}
      <BottomSheet
        open={addMealOpen}
        onClose={() => setAddMealOpen(false)}
        title={`Add meal · ${FULL_DAYS[selectedDay]}`}
      >
        <form onSubmit={handleAddMeal} className="space-y-4">
          <div className="grid grid-cols-4 gap-1.5">
            {(['breakfast', 'lunch', 'snack', 'dinner'] as MealType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setMealType(t)}
                className={`min-h-[40px] rounded-2xl text-xs font-medium capitalize border transition-colors ${
                  mealType === t
                    ? 'bg-teal-500/15 border-teal-400 text-[#0D766E] dark:text-teal-300'
                    : 'border-[#E5ECEA] dark:border-white/[0.08] text-[#64748B] dark:text-slate-300'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <input
            type="text"
            required
            value={mealTitle}
            onChange={(e) => setMealTitle(e.target.value)}
            placeholder="Meal name (e.g., Besan chilla)"
            className="w-full min-h-[44px] rounded-2xl border border-[#E5ECEA] dark:border-white/[0.1] bg-[#F4F7F6] dark:bg-[#0D1114] px-3.5 text-sm"
          />

          <input
            type="text"
            value={ingredientsText}
            onChange={(e) => setIngredientsText(e.target.value)}
            placeholder="Ingredients (comma separated, optional)"
            className="w-full min-h-[44px] rounded-2xl border border-[#E5ECEA] dark:border-white/[0.1] bg-[#F4F7F6] dark:bg-[#0D1114] px-3.5 text-sm"
          />

          <label className="flex items-center gap-2 text-xs text-[#64748B] dark:text-slate-300">
            <input
              type="checkbox"
              checked={isFamilyMeal}
              onChange={(e) => setIsFamilyMeal(e.target.checked)}
              className="h-4 w-4 accent-[#0D9488]"
            />
            Shared family meal
          </label>

          <button
            type="submit"
            className="w-full min-h-[46px] rounded-2xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold"
          >
            Save meal
          </button>
        </form>
      </BottomSheet>
    </div>
  );
};
