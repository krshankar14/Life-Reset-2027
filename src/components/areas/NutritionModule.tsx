import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Droplets,
  FileText,
  Plus,
  ShoppingBasket,
  Sparkles,
  Trash2,
  Utensils,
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
import type { MealType, QuickAddActionType } from '../../types/models';

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const NutritionModule: React.FC<{
  onOpenQuickAdd: (
    action: QuickAddActionType,
    linkedContext?: { module?: string; linkedEntityType?: string; linkedEntityId?: string; linkedEntityTitle?: string }
  ) => void;
}> = ({ onOpenQuickAdd }) => {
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

  // Add meal form
  const [mealType, setMealType] = useState<MealType>('breakfast');
  const [mealTitle, setMealTitle] = useState('');
  const [ingredientsText, setIngredientsText] = useState('');
  const [isFamilyMeal, setIsFamilyMeal] = useState(true);

  // Add manual grocery item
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
      showToast({
        text: 'This week already has planned meals. Switch to an empty week or edit items directly.',
        tone: 'info',
      });
      return;
    }
    const template = createIndianVegetarianMealTemplate(LOCAL_OWNER_ID, weekStart);
    await addMealPlanBatch(template);
  };

  const handleCopyWeekNext = async () => {
    if (weekMeals.length === 0) return;
    const nextWeek = addDays(weekStart, 7);
    const alreadyExists = mealPlans.some((m) => m.weekStartDate === nextWeek);
    if (alreadyExists) {
      showToast({ text: 'Next week already has planned meals.', tone: 'info' });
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
      showToast({ text: 'Add or load meals for this week first.', tone: 'info' });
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
  };

  const handleAddManualGrocery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGrocery.trim()) return;
    const norm = newGrocery.trim().toLowerCase().replace(/\s+/g, ' ');
    if (groceryItems.some((g) => g.normalizedName === norm)) {
      showToast({ text: `"${newGrocery.trim()}" is already on your grocery list.`, tone: 'info' });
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#334155] dark:text-slate-100">
            Nutrition & Meal Planner
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Balanced Indian personal & family meals, deduplicated grocery list, and hydration.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenQuickAdd('note', { module: 'Nutrition', linkedEntityTitle: 'Meal Planner' })}
          className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
        >
          <FileText className="w-4 h-4" /> Note
        </button>
      </div>

      {/* Sub-navigation */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800">
        {(
          [
            ['meals', '7-Day Meals'],
            ['grocery', `Grocery (${groceryItems.filter((g) => !g.checked).length})`],
            ['hydration', `Water (${waterGlasses})`],
          ] as ['meals' | 'grocery' | 'hydration', string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold ${
              subTab === id
                ? 'bg-white dark:bg-slate-800 text-[#0D766E] dark:text-teal-300 shadow-xs'
                : 'text-[#64748B]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === 'meals' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#334155] dark:text-slate-100">
                Week of {formatDateIN(weekStart)}
              </p>
              <div className="flex flex-wrap gap-2">
                {weekMeals.length === 0 && (
                  <button
                    type="button"
                    onClick={handleLoadIndianTemplate}
                    className="min-h-[40px] px-3 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Load Indian veg template
                  </button>
                )}
                {weekMeals.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={handleGenerateGrocery}
                      className="min-h-[40px] px-3 rounded-xl bg-[#EAF5F2] dark:bg-teal-950/60 text-[#0D766E] dark:text-teal-300 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <ShoppingBasket className="w-3.5 h-3.5" /> Sync grocery list
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyWeekNext}
                      className="min-h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy to next week
                    </button>
                  </>
                )}
              </div>
            </div>

            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Templates are editable examples, not personalised medical prescriptions. Adult calorie targets are never applied to children.
            </p>

            {/* Day selector */}
            <div className="grid grid-cols-7 gap-1">
              {DAY_NAMES.map((day, idx) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(idx)}
                  className={`min-h-[44px] rounded-xl text-xs font-semibold border ${
                    selectedDay === idx
                      ? 'bg-[#0D9488] border-[#0D9488] text-white'
                      : 'border-[#E2E8F0] dark:border-slate-800 text-[#334155] dark:text-slate-300'
                  }`}
                >
                  {day.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>

          {/* Meals for selected day */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3">
            <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
              {DAY_NAMES[selectedDay]} · {formatDateIN(addDays(weekStart, selectedDay))}
            </h2>
            {dayMeals.length === 0 ? (
              <p className="text-sm text-[#64748B] py-4 text-center">
                Add a meal below or load the editable 7-day Indian vegetarian template above.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {dayMeals.map((m) => (
                  <div key={m.id} className="py-3 flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => updateMealPlanItem(m.id, { completed: !m.completed })}
                      className="flex items-start gap-3 text-left flex-1 min-w-0"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          m.completed
                            ? 'bg-[#16A34A] border-[#16A34A] text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {m.completed && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold capitalize text-[#0D766E] dark:text-teal-400">
                          {m.mealType} {m.isFamilyMeal ? '· Family meal' : '· Personal'}
                        </p>
                        <p className={`text-sm font-medium ${m.completed ? 'line-through text-[#64748B]' : ''}`}>
                          {m.title}
                        </p>
                        {m.ingredients && m.ingredients.length > 0 && (
                          <p className="text-xs text-[#64748B] mt-0.5">
                            Ingredients: {m.ingredients.join(', ')}
                          </p>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMealPlanItem(m.id)}
                      aria-label={`Remove ${m.title}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#64748B] hover:text-[#DC2626]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Add Meal Form */}
          <form
            onSubmit={handleAddMeal}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3"
          >
            <h3 className="text-sm font-semibold inline-flex items-center gap-2">
              <Utensils className="w-4 h-4 text-[#16A34A]" /> Add meal for {DAY_NAMES[selectedDay]}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={mealType}
                onChange={(e) => setMealType(e.target.value as MealType)}
                className="min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              >
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="snack">Snack</option>
                <option value="dinner">Dinner</option>
              </select>
              <input
                type="text"
                required
                value={mealTitle}
                onChange={(e) => setMealTitle(e.target.value)}
                placeholder="Meal name (e.g., Besan chilla & paneer)"
                className="sm:col-span-2 min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            </div>
            <input
              type="text"
              value={ingredientsText}
              onChange={(e) => setIngredientsText(e.target.value)}
              placeholder="Ingredients for grocery list (comma separated)"
              className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={isFamilyMeal}
                  onChange={(e) => setIsFamilyMeal(e.target.checked)}
                  className="h-4 w-4 accent-[#0D9488]"
                />
                <span>Shared family meal</span>
              </label>
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add meal
              </button>
            </div>
          </form>
        </div>
      )}

      {subTab === 'grocery' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddManualGrocery}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4 flex flex-wrap gap-2"
          >
            <input
              type="text"
              required
              value={newGrocery}
              onChange={(e) => setNewGrocery(e.target.value)}
              placeholder="Add grocery item..."
              className="flex-1 min-w-[160px] min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            />
            <input
              type="text"
              value={newGroceryQty}
              onChange={(e) => setNewGroceryQty(e.target.value)}
              placeholder="Qty (optional)"
              className="w-28 min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-[#0D9488] text-white text-sm font-semibold"
            >
              Add
            </button>
          </form>

          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Consolidated grocery checklist</h2>
              <button
                type="button"
                onClick={handleGenerateGrocery}
                className="min-h-[36px] px-3 rounded-xl bg-[#EAF5F2] dark:bg-teal-950/60 text-[#0D766E] dark:text-teal-300 text-xs font-semibold"
              >
                Refresh from meals
              </button>
            </div>
            {groceryItems.length === 0 ? (
              <p className="text-sm text-[#64748B] py-4 text-center">
                No grocery items yet. Sync from your weekly meal plan or add items above.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {groceryItems.map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => updateGroceryItem(item.id, { checked: !item.checked })}
                      className="flex items-center gap-3 flex-1 min-w-0 text-left min-h-[40px]"
                    >
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          item.checked
                            ? 'bg-[#16A34A] border-[#16A34A] text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {item.checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span className="min-w-0">
                        <span className={`block text-sm ${item.checked ? 'line-through text-[#64748B]' : ''}`}>
                          {item.name} {item.quantity ? `(${item.quantity})` : ''}
                        </span>
                        <span className="text-xs text-[#64748B]">
                          {item.category} · {item.inStock ? 'In kitchen stock' : 'To buy'}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateGroceryItem(item.id, { inStock: !item.inStock })}
                      className="min-h-[36px] px-2.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-xs text-[#64748B]"
                    >
                      {item.inStock ? 'In stock' : 'Mark stock'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteGroceryItem(item.id)}
                      aria-label={`Delete ${item.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#64748B] hover:text-[#DC2626]"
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
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-6 text-center space-y-5">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-sky-50 dark:bg-sky-950/50 text-sky-600 flex items-center justify-center">
            <Droplets className="w-7 h-7" />
          </div>
          <div>
            <p className="text-3xl font-bold tabular-nums text-[#334155] dark:text-slate-100">
              {waterGlasses} glasses
            </p>
            <p className="text-xs text-[#64748B] mt-1">Today ({formatDateIN(today)})</p>
          </div>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => upsertTodayWellness({ waterGlasses: Math.max(0, waterGlasses - 1) })}
              className="min-h-[48px] px-5 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-sm font-semibold"
            >
              − 1
            </button>
            <button
              type="button"
              onClick={() => upsertTodayWellness({ waterGlasses: Math.min(40, waterGlasses + 1) })}
              className="min-h-[48px] px-6 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold"
            >
              + 1 Glass
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
