import type {
  CaffeineLog,
  EnergyMode,
  GroceryItem,
  MealPlanItem,
  MenstrualCycle,
  SleepLog,
  TaskRecord,
  UserProfile,
  WellnessCheckIn,
} from '../types/models';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Returns local YYYY-MM-DD for a Date (defaults to today).
 */
export function toISODate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toHHMM(date: Date = new Date()): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/**
 * Formats YYYY-MM-DD into India-friendly DD MMM YYYY (e.g., 07 Dec 2026).
 */
export function formatDateIN(isoDate?: string): string {
  if (!isoDate) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return isoDate;
  const year = match[1];
  const monthIdx = Math.max(0, Math.min(11, parseInt(match[2], 10) - 1));
  const day = match[3];
  return `${day} ${MONTHS_SHORT[monthIdx]} ${year}`;
}

export function formatTime12h(hhmm?: string): string {
  if (!hhmm || !hhmm.includes(':')) return '—';
  const [hStr, mStr] = hhmm.split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const hr12 = h % 12 === 0 ? 12 : h % 12;
  return `${hr12}:${String(m).padStart(2, '0')} ${period}`;
}

export function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  return toISODate(dt);
}

export function diffDays(startIso: string, endIso: string): number {
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  const a = Date.UTC(sy, (sm || 1) - 1, sd || 1);
  const b = Date.UTC(ey, (em || 1) - 1, ed || 1);
  return Math.round((b - a) / 86400000);
}

/**
 * Returns the Monday (YYYY-MM-DD) of the week containing isoDate.
 */
export function getWeekStartMonday(isoDate: string = toISODate()): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const day = dt.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diff);
  return toISODate(dt);
}

/**
 * Generates a Firestore-rules-compliant ID matching ^[a-zA-Z0-9_-]+$ (<= 128 chars).
 */
export function makeSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'rec';
  const rand = Math.random().toString(36).slice(2, 10);
  return `${cleanPrefix}_${Date.now().toString(36)}_${rand}`;
}

/**
 * Accurately calculates sleep duration in minutes across midnight.
 * Example: 01:00 -> 08:30 = 450 min (7h 30m). 23:15 -> 06:45 = 450 min (7h 30m).
 */
export function calculateSleepDurationMinutes(sleepStart: string, wakeUp: string): number {
  const [sh, sm] = sleepStart.split(':').map(Number);
  const [wh, wm] = wakeUp.split(':').map(Number);
  if ([sh, sm, wh, wm].some((n) => Number.isNaN(n))) return 0;
  const startTotal = sh * 60 + sm;
  const wakeTotal = wh * 60 + wm;
  let diff = wakeTotal - startTotal;
  if (diff <= 0) {
    diff += 24 * 60;
  }
  return Math.min(1440, Math.max(0, diff));
}

export function formatDurationMinutes(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes < 0) return '—';
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

/**
 * Task completion metrics strictly following Section 37:
 * - Denominator = applicable tasks (excludes cancelled and intentionally skipped)
 * - Returns completed, applicable, skipped, and percentage (null when applicable === 0)
 */
export function calculateTaskCompletion(tasks: TaskRecord[]): {
  completed: number;
  applicable: number;
  skipped: number;
  cancelled: number;
  percentage: number | null;
} {
  let completed = 0;
  let skipped = 0;
  let cancelled = 0;
  let applicable = 0;

  for (const t of tasks) {
    if (t.status === 'cancelled') {
      cancelled += 1;
      continue;
    }
    if (t.status === 'skipped') {
      skipped += 1;
      continue;
    }
    applicable += 1;
    if (t.status === 'completed') {
      completed += 1;
    }
  }

  return {
    completed,
    applicable,
    skipped,
    cancelled,
    percentage: applicable > 0 ? Math.round((completed / applicable) * 100) : null,
  };
}

/**
 * Honest menstrual cycle analysis strictly following Section 23:
 * - Never assumes a standard 28-day cycle
 * - Never generates confident predictions with < 2 logged cycles
 * - Always presents uncertainty window when enough history exists
 */
export interface CycleSummary {
  hasData: boolean;
  currentCycleDay: number | null;
  latestCycle: MenstrualCycle | null;
  isCurrentlyOnPeriod: boolean;
  typicalCycleLength: number | null;
  typicalPeriodDuration: number | null;
  estimatedNextRangeStart: string | null;
  estimatedNextRangeEnd: string | null;
  uncertaintyDays: number | null;
  statusNote: string;
}

export function analyzeMenstrualCycles(
  cycles: MenstrualCycle[],
  todayIso: string = toISODate()
): CycleSummary {
  if (!cycles.length) {
    return {
      hasData: false,
      currentCycleDay: null,
      latestCycle: null,
      isCurrentlyOnPeriod: false,
      typicalCycleLength: null,
      typicalPeriodDuration: null,
      estimatedNextRangeStart: null,
      estimatedNextRangeEnd: null,
      uncertaintyDays: null,
      statusNote: 'Your period history will appear here after logging your first cycle.',
    };
  }

  const sorted = [...cycles].sort((a, b) => b.startDate.localeCompare(a.startDate));
  const latest = sorted[0];
  const daysSinceStart = diffDays(latest.startDate, todayIso);
  const currentCycleDay = daysSinceStart >= 0 ? daysSinceStart + 1 : null;

  const isCurrentlyOnPeriod =
    daysSinceStart >= 0 &&
    (!latest.endDate ? daysSinceStart <= 7 : todayIso >= latest.startDate && todayIso <= latest.endDate);

  const durations: number[] = [];
  for (const c of sorted) {
    if (c.endDate && c.endDate >= c.startDate) {
      durations.push(diffDays(c.startDate, c.endDate) + 1);
    }
  }
  const typicalPeriodDuration =
    durations.length > 0
      ? Math.round(durations.reduce((s, n) => s + n, 0) / durations.length)
      : null;

  // Cycle lengths computed purely from consecutive recorded start dates
  const lengths: number[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const gap = diffDays(sorted[i + 1].startDate, sorted[i].startDate);
    if (gap >= 15 && gap <= 90) {
      lengths.push(gap);
    }
  }

  if (lengths.length === 0) {
    return {
      hasData: true,
      currentCycleDay,
      latestCycle: latest,
      isCurrentlyOnPeriod,
      typicalCycleLength: null,
      typicalPeriodDuration,
      estimatedNextRangeStart: null,
      estimatedNextRangeEnd: null,
      uncertaintyDays: null,
      statusNote:
        'Log at least two cycle start dates to see an observed cycle length and estimated next date range. Predictions are never based on an assumed 28-day cycle.',
    };
  }

  const avgLength = Math.round(lengths.reduce((s, n) => s + n, 0) / lengths.length);
  const minLen = Math.min(...lengths);
  const maxLen = Math.max(...lengths);
  const spread = Math.max(2, Math.ceil((maxLen - minLen) / 2));
  const estStart = addDays(latest.startDate, Math.max(15, avgLength - spread));
  const estEnd = addDays(latest.startDate, avgLength + spread);

  return {
    hasData: true,
    currentCycleDay,
    latestCycle: latest,
    isCurrentlyOnPeriod,
    typicalCycleLength: avgLength,
    typicalPeriodDuration,
    estimatedNextRangeStart: estStart,
    estimatedNextRangeEnd: estEnd,
    uncertaintyDays: spread,
    statusNote: `Based on ${lengths.length} recorded interval${lengths.length > 1 ? 's' : ''} (±${spread} day uncertainty). For personal planning only; not for contraception or medical diagnosis.`,
  };
}

/**
 * Consolidates ingredients from meals into deduplicated grocery candidates
 * without duplicating existing items (Section 19).
 */
export function buildDeduplicatedGroceryCandidates(
  meals: MealPlanItem[],
  existingItems: GroceryItem[],
  ownerId: string
): Omit<GroceryItem, 'createdAt' | 'updatedAt'>[] {
  const existingMap = new Set(existingItems.map((i) => i.normalizedName.trim().toLowerCase()));
  const byNormalized = new Map<string, { name: string; mealIds: Set<string>; category: string }>();

  for (const meal of meals) {
    for (const raw of meal.ingredients || []) {
      const cleaned = raw.trim();
      if (!cleaned) continue;
      const norm = cleaned.toLowerCase().replace(/\s+/g, ' ');
      if (existingMap.has(norm)) continue;
      const prev = byNormalized.get(norm);
      if (prev) {
        prev.mealIds.add(meal.id);
      } else {
        byNormalized.set(norm, {
          name: cleaned,
          mealIds: new Set([meal.id]),
          category: inferGroceryCategory(norm),
        });
      }
    }
  }

  const result: Omit<GroceryItem, 'createdAt' | 'updatedAt'>[] = [];
  for (const [norm, entry] of byNormalized.entries()) {
    result.push({
      id: makeSafeId('groc'),
      ownerId,
      name: entry.name.slice(0, 120),
      normalizedName: norm.slice(0, 120),
      category: entry.category,
      checked: false,
      inStock: false,
      sourceMealIds: Array.from(entry.mealIds).slice(0, 20),
      version: 1,
    });
  }
  return result;
}

function inferGroceryCategory(normalized: string): string {
  if (/(dal|rajma|chana|chole|rice|oats|poha|suji|besan|atta|roti|flour|idli|soy)/.test(normalized)) {
    return 'Grains & Pulses';
  }
  if (/(curd|paneer|milk|ghee|butter|tofu)/.test(normalized)) {
    return 'Dairy & Protein';
  }
  if (/(bhindi|palak|spinach|onion|tomato|vegetable|carrot|peas|ginger|garlic|lemon|coriander)/.test(normalized)) {
    return 'Fresh Produce';
  }
  if (/(peanut|nut|almond|walnut|seed|chana)/.test(normalized)) {
    return 'Nuts & Snacks';
  }
  return 'Pantry';
}

/**
 * Calm, non-judgmental, rule-based "My Life Coach" guidance (2-3 sentences max).
 * Runs 100% deterministically without requiring AI or external APIs (Section 12H & 38).
 */
export function buildRuleBasedCoachSuggestion(params: {
  profile: UserProfile | null;
  energyMode: EnergyMode;
  todaySleep?: SleepLog;
  todayCaffeineCount: number;
  todayCheckIn?: WellnessCheckIn;
  cycleSummary: CycleSummary;
  pendingTodayCount: number;
}): { headline: string; body: string; basis: string } {
  const {
    profile,
    energyMode,
    todaySleep,
    todayCaffeineCount,
    todayCheckIn,
    cycleSummary,
    pendingTodayCount,
  } = params;

  const lines: string[] = [];
  const signals: string[] = [];

  if (energyMode === 'low') {
    lines.push(
      'Today is set to Low Energy mode—focus only on essential meals, hydration, prescribed routines, and your children’s core needs.'
    );
    signals.push('Low energy mode');
  } else if (energyMode === 'high') {
    lines.push(
      'You have steady energy today. Complete your top three priorities first before picking one optional organisation or learning step.'
    );
    signals.push('High energy mode');
  } else {
    lines.push(
      'Take today one simple block at a time—recovery and consistency matter far more than perfection.'
    );
    signals.push('Normal energy mode');
  }

  if (profile?.cycleAwarePlanningConsent && cycleSummary.isCurrentlyOnPeriod) {
    lines.push(
      'Because you logged an active period and enabled cycle-aware planning, consider gentler movement and extra hydration today.'
    );
    signals.push('Cycle-aware planning');
  } else if (todaySleep && todaySleep.durationMinutes < 390) {
    lines.push(
      `Last night’s sleep was ${formatDurationMinutes(todaySleep.durationMinutes)}—protect a calm 15-minute rest window and aim for an earlier wind-down tonight.`
    );
    signals.push('Recent sleep log');
  } else if (todayCaffeineCount >= 3) {
    lines.push(
      `You have logged ${todayCaffeineCount} caffeinated servings today. Switching to water or herbal tea after ${formatTime12h(profile?.caffeineCutoffTime || '15:00')} can support tonight’s sleep.`
    );
    signals.push('Today’s caffeine log');
  } else if ((todayCheckIn?.personalWellbeingMinutes ?? 0) === 0) {
    lines.push(
      'Even a 5-minute quiet reset counts—consider reserving a short pause for yourself before evening routines begin.'
    );
    signals.push('Personal recovery time');
  } else if (pendingTodayCount > 3) {
    lines.push(
      `You have ${pendingTodayCount} pending items today; keep your focus on the top three and carry the rest forward guilt-free.`
    );
    signals.push('Today’s task load');
  }

  return {
    headline:
      energyMode === 'low'
        ? 'Protect your energy today'
        : energyMode === 'high'
          ? 'Steady momentum, clear pacing'
          : 'Simple steps, calm progress',
    body: lines.slice(0, 2).join(' '),
    basis: signals.length ? `Rule-based guidance · ${signals.join(' · ')}` : 'Rule-based guidance',
  };
}

/**
 * Generates an editable gradual bedtime shift plan (Section 21).
 */
export function buildGradualBedtimePlan(
  currentBedtime: string,
  targetBedtime: string,
  stepMinutes: number = 15
): { week: number; suggestedBedtime: string }[] {
  const parseMin = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return 24 * 60;
    // Normalize times 00:00..05:59 as 24:00..29:59 so shifting earlier from 01:00 to 22:30 works cleanly
    return (h < 6 ? h + 24 : h) * 60 + m;
  };
  const fmt = (mins: number) => {
    const mod = ((mins % 1440) + 1440) % 1440;
    const h = Math.floor(mod / 60);
    const m = mod % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  let cur = parseMin(currentBedtime);
  const tgt = parseMin(targetBedtime);
  if (cur <= tgt) {
    return [{ week: 1, suggestedBedtime: fmt(tgt) }];
  }

  const plan: { week: number; suggestedBedtime: string }[] = [];
  let week = 1;
  while (cur > tgt && week <= 12) {
    cur = Math.max(tgt, cur - Math.max(10, stepMinutes));
    plan.push({ week, suggestedBedtime: fmt(cur) });
    week += 1;
  }
  return plan;
}

export function getGreetingKey(date: Date = new Date()): 'morning' | 'afternoon' | 'evening' {
  const hr = date.getHours();
  if (hr < 12) return 'morning';
  if (hr < 17) return 'afternoon';
  return 'evening';
}

export function getSupportiveDailyMessage(energyMode: EnergyMode): string {
  switch (energyMode) {
    case 'low':
      return 'Recovery comes before intensity. Small, gentle steps are enough today.';
    case 'high':
      return 'Use your energy calmly—systems before willpower, progress without rush.';
    default:
      return 'Consistency before perfection. One thoughtful step at a time.';
  }
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
