import type {
  MealPlanItem,
  TaskRecord,
  TransformationPhase,
} from '../types/models';
import { addDays, makeSafeId, toISODate } from './utils';

export const ONBOARDING_GOALS = [
  'Improve physical health',
  'Improve sleep',
  'Reduce caffeine',
  'Manage food cravings',
  'Improve fitness',
  'Improve mental well-being',
  'Manage menstrual health',
  "Improve children's routines",
  'Organise household responsibilities',
  'Improve relationship boundaries',
  'Restart professional development',
  'Build financial independence',
];

export const DEFAULT_DASHBOARD_CARDS = [
  'sleep',
  'caffeine',
  'water',
  'movement',
  'personal_time',
  'menstrual',
  'mood',
  'meals',
];

export const MENSTRUAL_SYMPTOM_OPTIONS = [
  'Cramps',
  'Headache',
  'Fatigue',
  'Bloating',
  'Mood changes',
  'Food cravings',
  'Breast tenderness',
  'Sleep disturbances',
  'Brain fog',
  'Back pain',
  'Digestive discomfort',
  'Energy changes',
];

export const CAFFEINE_FREE_ALTERNATIVES = [
  'Warm jeera or ajwain water',
  'Ginger-tulsi herbal infusion',
  'Chamomile or peppermint tea (evening)',
  'Warm turmeric milk (haldi doodh)',
  'Lemon-mint infused water',
  'Roasted barley or chicory blend',
];

export const PERSONAL_RESET_TEMPLATES = [
  {
    id: 'reset_5',
    title: '5-Minute Reset',
    durationMinutes: 5,
    steps: [
      { label: 'Slow 4-4-6 breathing (eyes softened)', minutes: 2 },
      { label: 'Shoulder drop, neck stretch, sip water', minutes: 2 },
      { label: 'Choose one calm next action', minutes: 1 },
    ],
  },
  {
    id: 'reset_10',
    title: '10-Minute Reset',
    durationMinutes: 10,
    steps: [
      { label: 'Quiet breathing away from screens', minutes: 3 },
      { label: 'Gentle mobility or balcony daylight walk', minutes: 4 },
      { label: 'Write down one worry to park for later', minutes: 3 },
    ],
  },
  {
    id: 'reset_20',
    title: '20-Minute Personal Reset',
    durationMinutes: 20,
    steps: [
      { label: 'Five minutes of quiet relaxation & breathing', minutes: 5 },
      { label: 'Ten minutes of gentle movement (stretching or walking, if appropriate)', minutes: 10 },
      { label: 'Five minutes of calm personal reflection', minutes: 5 },
    ],
  },
];

export const DAILY_REFLECTION_PROMPTS = [
  { key: 'reflectionEnergy', label: 'How is my energy today?' },
  { key: 'reflectionStress', label: 'What is causing the most stress?' },
  { key: 'reflectionSelfCare', label: 'What did I do for myself?' },
  { key: 'reflectionSimplify', label: 'What can I simplify tomorrow?' },
  { key: 'reflectionPositive', label: 'What positive action did I complete?' },
] as const;

export const DEFAULT_CHILD_ROUTINES = {
  morning: [
    'Wake up gently',
    'Brush teeth',
    'Drink water',
    'Natural daylight & outdoor play',
    'Age-appropriate movement',
    'Bath',
    'Breakfast',
    'Get dressed',
    'Prepare school bag',
    'Leave for school',
  ],
  afternoon: [
    'Lunch',
    'Rest or nap',
    'Age-appropriate homework',
    'Independent play',
    'Creative activities',
  ],
  evening: [
    'Outdoor play',
    'Sports exposure',
    'Drawing or storytelling',
    'Family time',
    'Dinner',
    'Prepare school items for tomorrow',
    'Brush teeth',
    'Bedtime story',
    'Sleep',
  ],
};

export const WEEK_1_CHECKLIST_ITEMS = [
  {
    id: 'wk1_physician',
    title: 'Arrange physician consultation and review medical reports',
    category: 'Health',
    estimatedMinutes: 30,
    isEssential: true,
    energyLevel: 'low' as const,
  },
  {
    id: 'wk1_paediatric',
    title: 'Arrange paediatric consultation',
    category: 'Children',
    estimatedMinutes: 20,
    isEssential: true,
    energyLevel: 'low' as const,
  },
  {
    id: 'wk1_sleep',
    title: 'Track family sleep and establish bedtime routine',
    category: 'Sleep',
    estimatedMinutes: 15,
    isEssential: true,
    energyLevel: 'low' as const,
  },
  {
    id: 'wk1_caffeine',
    title: 'Track caffeine and reduce late-evening consumption',
    category: 'Caffeine',
    estimatedMinutes: 10,
    isEssential: true,
    energyLevel: 'low' as const,
  },
  {
    id: 'wk1_meals',
    title: 'Prepare a seven-day family meal calendar',
    category: 'Nutrition',
    estimatedMinutes: 25,
    isEssential: true,
    energyLevel: 'normal' as const,
  },
  {
    id: 'wk1_boundaries',
    title: 'Discuss personal space and shared responsibilities, where safe',
    category: 'Relationship',
    estimatedMinutes: 20,
    isEssential: false,
    energyLevel: 'normal' as const,
  },
  {
    id: 'wk1_wellbeing',
    title: 'Reserve 15–20 minutes daily for personal well-being',
    category: 'Wellness',
    estimatedMinutes: 20,
    isEssential: true,
    energyLevel: 'low' as const,
  },
];

export function createInitialSevenPhases(
  ownerId: string,
  startDate: string = toISODate()
): Omit<TransformationPhase, 'createdAt' | 'updatedAt'>[] {
  return [
    {
      id: 'phase_1',
      ownerId,
      phaseNumber: 1,
      title: 'Assessment and stabilisation',
      timeline: 'First 7 days',
      status: 'active',
      targetDate: addDays(startDate, 7),
      estimatedEffort: '15–30 min/day',
      explanation:
        'Build an honest, calm baseline across medical care, family sleep, caffeine intake, weekly meals, and daily recovery time before pushing for intensity.',
      specialistGuidance:
        'Consult qualified physicians and paediatricians for medical reports or recurring symptoms rather than self-diagnosing.',
      completionCriteria: 'Core consultations scheduled, baseline sleep & caffeine observed, and a simple weekly meal plan drafted.',
      objectives: [
        'Physician consultation & medical report review',
        'Paediatric consultation',
        'Mental wellness & household assessment',
        'Family sleep & caffeine baselines',
        'Weekly meal planning & personal recovery time',
      ],
      milestones: [
        { id: 'm1_1', title: 'Schedule medical & paediatric consultations', completed: false, targetDate: addDays(startDate, 3) },
        { id: 'm1_2', title: 'Log 5 days of sleep & caffeine baseline', completed: false, targetDate: addDays(startDate, 5) },
        { id: 'm1_3', title: 'Complete first 7-day meal plan & grocery list', completed: false, targetDate: addDays(startDate, 7) },
      ],
      version: 1,
    },
    {
      id: 'phase_2',
      ownerId,
      phaseNumber: 2,
      title: 'Restore health, sleep and energy',
      timeline: 'Days 8–30',
      status: 'upcoming',
      targetDate: addDays(startDate, 30),
      estimatedEffort: '20–30 min/day',
      explanation:
        'Shift bedtimes gradually, taper late caffeine safely, nourish your body with protein- and fibre-rich Indian meals, and introduce gentle daily movement.',
      specialistGuidance:
        'Follow clinician guidance for nutritional deficiencies or glucose management; avoid abrupt caffeine cessation.',
      completionCriteria: 'Steadier bedtime routine, lower late-day caffeine, consistent balanced meals, and regular daily wellness check-ins.',
      objectives: [
        'Gradual sleep improvement & caffeine reduction',
        'Balanced nutrition & craving awareness',
        'Nutritional deficiency & glucose follow-up with clinician',
        'Gentle physical activity & mental clarity',
      ],
      milestones: [
        { id: 'm2_1', title: 'Maintain caffeine cutoff for 7 days', completed: false, targetDate: addDays(startDate, 18) },
        { id: 'm2_2', title: 'Shift bedtime 30 minutes closer to target', completed: false, targetDate: addDays(startDate, 24) },
        { id: 'm2_3', title: 'Complete 3 weekly progress reviews', completed: false, targetDate: addDays(startDate, 30) },
      ],
      version: 1,
    },
    {
      id: 'phase_3',
      ownerId,
      phaseNumber: 3,
      title: "Household and children's lifestyle",
      timeline: 'Days 15–60',
      status: 'upcoming',
      targetDate: addDays(startDate, 60),
      estimatedEffort: '30 min/day',
      explanation:
        'Create predictable, calm systems for meal preparation, household organisation, shared family responsibilities, and joyful children’s morning, evening, and outdoor routines.',
      specialistGuidance:
        'Prioritise adequate total sleep and playful outdoor movement for children—never shorten children’s sleep merely for earlier waking.',
      completionCriteria: 'Repeatable weekly meal prep, independent child routine checklists, and calmer school mornings.',
      objectives: [
        'Meal prep systems & household organisation',
        'Shared family responsibilities',
        "Children's bedtime, morning & school routines",
        'Outdoor play, creative activities & sports exposure',
      ],
      milestones: [
        { id: 'm3_1', title: 'Establish individual child routine templates', completed: false, targetDate: addDays(startDate, 30) },
        { id: 'm3_2', title: 'Standardise Sunday meal prep & grocery list', completed: false, targetDate: addDays(startDate, 45) },
      ],
      version: 1,
    },
    {
      id: 'phase_4',
      ownerId,
      phaseNumber: 4,
      title: 'Marriage and emotional independence',
      timeline: 'Days 15–90',
      status: 'upcoming',
      targetDate: addDays(startDate, 90),
      estimatedEffort: '15 min/day + weekly reflection',
      explanation:
        'Strengthen personal boundaries, emotional regulation, protected personal space, shared parenting agreements, and calm communication without emotional isolation.',
      specialistGuidance:
        'If conflict feels unsafe or overwhelming, consider qualified individual counselling support.',
      completionCriteria: 'Clear personal boundaries, protected personal reset time, and steady weekly reflection habits.',
      objectives: [
        'Personal boundaries & protected personal space',
        'Emotional regulation & conflict recovery',
        'Healthy communication & shared parenting',
        'Weekly relationship reflection',
      ],
      milestones: [
        { id: 'm4_1', title: 'Clarify core shared family responsibilities', completed: false, targetDate: addDays(startDate, 45) },
        { id: 'm4_2', title: 'Complete 4 weekly calm reflections', completed: false, targetDate: addDays(startDate, 75) },
      ],
      version: 1,
    },
    {
      id: 'phase_5',
      ownerId,
      phaseNumber: 5,
      title: 'Physical transformation and personal development',
      timeline: 'Months 3–6',
      status: 'upcoming',
      targetDate: addDays(startDate, 180),
      estimatedEffort: '30–45 min, 4x/week',
      explanation:
        'Build functional strength, stamina, mobility, and cardiovascular health sustainably while revisiting your existing fitness certifications and personal learning.',
      specialistGuidance:
        'Focus on functional strength, energy, and medical safety rather than appearance-only goals.',
      completionCriteria: 'Consistent strength/mobility routine and structured certification revision schedule.',
      objectives: [
        'Strength, stamina, mobility & cardiovascular fitness',
        'Sustainable body composition & personal confidence',
        'Consistent learning & fitness certification revision',
      ],
      milestones: [
        { id: 'm5_1', title: 'Sustain 4 weeks of balanced strength & mobility', completed: false, targetDate: addDays(startDate, 120) },
        { id: 'm5_2', title: 'Complete certification knowledge refresher', completed: false, targetDate: addDays(startDate, 165) },
      ],
      version: 1,
    },
    {
      id: 'phase_6',
      ownerId,
      phaseNumber: 6,
      title: 'Career and financial independence',
      timeline: 'Months 4–9',
      status: 'upcoming',
      targetDate: addDays(startDate, 270),
      estimatedEffort: '3–5 hrs/week',
      explanation:
        'Select your health and fitness career specialisation, refresh qualifications, build a practical coaching portfolio, explore flexible earning opportunities, and grow personal savings.',
      specialistGuidance:
        'You do not need an "ideal" physique before pursuing professional coaching opportunities—competence and empathy lead.',
      completionCriteria: 'Portfolio live, initial paid or flexible work explored, and personal savings goal tracked.',
      objectives: [
        'Fitness career specialisation & certification review',
        'Portfolio creation & practical coaching experience',
        'Flexible earning opportunities & first independent income',
        'Personal savings & emergency fund',
      ],
      milestones: [
        { id: 'm6_1', title: 'Select specialisation & publish portfolio', completed: false, targetDate: addDays(startDate, 210) },
        { id: 'm6_2', title: 'Reach first independent income milestone', completed: false, targetDate: addDays(startDate, 260) },
      ],
      version: 1,
    },
    {
      id: 'phase_7',
      ownerId,
      phaseNumber: 7,
      title: 'Sustainable lifestyle and independence',
      timeline: 'Months 9–12 & beyond',
      status: 'upcoming',
      targetDate: addDays(startDate, 365),
      estimatedEffort: 'Ongoing calm maintenance',
      explanation:
        'Maintain physical and mental wellness, sustainable family routines, healthy boundaries, career growth, and financial independence as your everyday rhythm.',
      specialistGuidance:
        'Use monthly reviews to adjust routines gently as children grow and life seasons evolve.',
      completionCriteria: 'Self-sustaining daily systems, protected personal space, and steady professional/financial momentum.',
      objectives: [
        'Maintaining physical & mental wellness',
        'Sustainable family routines & healthy boundaries',
        'Ongoing career development & financial independence',
      ],
      milestones: [
        { id: 'm7_1', title: 'Complete quarterly sustainable lifestyle review', completed: false, targetDate: addDays(startDate, 330) },
      ],
      version: 1,
    },
  ];
}

/**
 * Generates unified initial tasks combining:
 * 1) The 7 Week 1 checklist items (respecting which items the user confirmed completed during onboarding)
 * 2) The editable 7-day Transformation Plan (Section 43) aligned with transformationStartDate
 */
export function createInitialTasks(
  ownerId: string,
  startDate: string = toISODate(),
  confirmedWeek1Ids: string[] = []
): Omit<TaskRecord, 'createdAt' | 'updatedAt'>[] {
  const confirmedSet = new Set(confirmedWeek1Ids);
  const nowIso = new Date().toISOString();

  const week1Tasks: Omit<TaskRecord, 'createdAt' | 'updatedAt'>[] = WEEK_1_CHECKLIST_ITEMS.map(
    (item, idx) => {
      const done = confirmedSet.has(item.id);
      return {
        id: item.id,
        ownerId,
        title: item.title,
        category: item.category,
        checklistType: 'phase',
        priority: idx < 4 ? 'high' : 'medium',
        estimatedMinutes: item.estimatedMinutes,
        dueDate: addDays(startDate, Math.min(6, idx)),
        timeOfDay: idx % 3 === 0 ? 'morning' : idx % 3 === 1 ? 'afternoon' : 'evening',
        assignedTo: 'self',
        status: done ? 'completed' : 'pending',
        completedAt: done ? nowIso : undefined,
        recurrence: item.id === 'wk1_wellbeing' ? 'daily' : 'none',
        linkedPhaseId: 'phase_1',
        energyLevel: item.energyLevel,
        isEssential: item.isEssential,
        sortOrder: idx + 1,
        version: 1,
      };
    }
  );

  // Preconfigured 7-Day Transformation Plan (Section 43)
  const sevenDayPlan: {
    dayOffset: number;
    dayTheme: string;
    title: string;
    category: string;
    timeOfDay: 'morning' | 'afternoon' | 'evening';
    minutes: number;
    essential: boolean;
  }[] = [
    // Day 1: Observe
    { dayOffset: 0, dayTheme: 'Day 1: Observe', title: 'Record previous night sleep', category: 'Sleep', timeOfDay: 'morning', minutes: 2, essential: true },
    { dayOffset: 0, dayTheme: 'Day 1: Observe', title: 'Record caffeine intake honestly', category: 'Caffeine', timeOfDay: 'afternoon', minutes: 2, essential: true },
    { dayOffset: 0, dayTheme: 'Day 1: Observe', title: 'Complete a 5–15 min personal reset', category: 'Wellness', timeOfDay: 'evening', minutes: 15, essential: true },
    // Day 2: Nutrition
    { dayOffset: 1, dayTheme: 'Day 2: Nutrition', title: 'Review & edit 7-day Indian meal calendar', category: 'Nutrition', timeOfDay: 'morning', minutes: 20, essential: true },
    { dayOffset: 1, dayTheme: 'Day 2: Nutrition', title: 'Generate consolidated grocery checklist', category: 'Nutrition', timeOfDay: 'afternoon', minutes: 10, essential: false },
    { dayOffset: 1, dayTheme: 'Day 2: Nutrition', title: 'Prep simple protein-rich snacks (roasted chana, curd, nuts)', category: 'Nutrition', timeOfDay: 'evening', minutes: 15, essential: false },
    // Day 3: Improve evenings
    { dayOffset: 2, dayTheme: 'Day 3: Improve evenings', title: 'Introduce calm bedtime preparation 30 min early', category: 'Sleep', timeOfDay: 'evening', minutes: 20, essential: true },
    { dayOffset: 2, dayTheme: 'Day 3: Improve evenings', title: 'Avoid late-evening caffeine past cutoff', category: 'Caffeine', timeOfDay: 'afternoon', minutes: 5, essential: true },
    // Day 4: Relationship alignment
    { dayOffset: 3, dayTheme: 'Day 4: Relationship alignment', title: 'Review family expectations & shared responsibilities', category: 'Relationship', timeOfDay: 'afternoon', minutes: 15, essential: false },
    { dayOffset: 3, dayTheme: 'Day 4: Relationship alignment', title: 'Note agreed actions calmly in journal', category: 'Relationship', timeOfDay: 'evening', minutes: 10, essential: false },
    // Day 5: Improve mornings
    { dayOffset: 4, dayTheme: 'Day 5: Improve mornings', title: 'Prepare school essentials the previous evening', category: 'Children', timeOfDay: 'evening', minutes: 15, essential: true },
    { dayOffset: 4, dayTheme: 'Day 5: Improve mornings', title: 'Begin calm structured morning routine & daylight play if rested', category: 'Children', timeOfDay: 'morning', minutes: 30, essential: false },
    // Day 6: Simplify household
    { dayOffset: 5, dayTheme: 'Day 6: Simplify household', title: 'Organise just one small household area', category: 'Household', timeOfDay: 'afternoon', minutes: 20, essential: false },
    { dayOffset: 5, dayTheme: 'Day 6: Simplify household', title: 'Pre-prep two meal ingredients for the coming week', category: 'Nutrition', timeOfDay: 'evening', minutes: 20, essential: false },
    // Day 7: Review
    { dayOffset: 6, dayTheme: 'Day 7: Review', title: 'Complete Week 1 Progress Review & pick next 3 priorities', category: 'Wellness', timeOfDay: 'evening', minutes: 10, essential: true },
  ];

  const planTasks: Omit<TaskRecord, 'createdAt' | 'updatedAt'>[] = sevenDayPlan.map((p, idx) => ({
    id: `plan_d${p.dayOffset + 1}_${idx + 1}`,
    ownerId,
    title: p.title,
    description: p.dayTheme,
    category: p.category,
    checklistType: 'daily',
    priority: p.essential ? 'high' : 'medium',
    estimatedMinutes: p.minutes,
    dueDate: addDays(startDate, p.dayOffset),
    timeOfDay: p.timeOfDay,
    assignedTo: 'self',
    status: 'pending',
    recurrence: 'none',
    linkedPhaseId: 'phase_1',
    energyLevel: p.essential ? 'low' : 'normal',
    isEssential: p.essential,
    sortOrder: 20 + idx,
    version: 1,
  }));

  return [...week1Tasks, ...planTasks];
}

/**
 * Editable Indian vegetarian 7-day meal calendar example (Section 19).
 * Clearly marked as editable examples, not personalised medical prescriptions.
 */
export function createIndianVegetarianMealTemplate(
  ownerId: string,
  weekStartDate: string
): Omit<MealPlanItem, 'createdAt' | 'updatedAt'>[] {
  const days: {
    dayOfWeek: number;
    breakfast: { title: string; ingredients: string[] };
    lunch: { title: string; ingredients: string[] };
    dinner: { title: string; ingredients: string[] };
    snack: { title: string; ingredients: string[] };
  }[] = [
    {
      dayOfWeek: 0,
      breakfast: { title: 'Moong dal chilla and curd', ingredients: ['Moong dal', 'Curd', 'Ginger', 'Coriander'] },
      lunch: { title: 'Dal, roti and bhindi', ingredients: ['Toor dal', 'Whole wheat atta', 'Bhindi', 'Onion', 'Tomato'] },
      dinner: { title: 'Tofu bhurji and roti', ingredients: ['Tofu', 'Onion', 'Tomato', 'Whole wheat atta'] },
      snack: { title: 'Roasted chana & lemon water', ingredients: ['Roasted chana', 'Lemon'] },
    },
    {
      dayOfWeek: 1,
      breakfast: { title: 'Besan chilla and paneer', ingredients: ['Besan', 'Paneer', 'Onion', 'Coriander'] },
      lunch: { title: 'Rajma and rice', ingredients: ['Rajma', 'Rice', 'Onion', 'Tomato'] },
      dinner: { title: 'Vegetable khichdi and curd', ingredients: ['Moong dal', 'Rice', 'Mixed vegetables', 'Curd'] },
      snack: { title: 'Unsweetened curd with nuts', ingredients: ['Curd', 'Almonds', 'Walnuts'] },
    },
    {
      dayOfWeek: 2,
      breakfast: { title: 'Poha with peanuts and curd', ingredients: ['Poha', 'Peanuts', 'Onion', 'Lemon', 'Curd'] },
      lunch: { title: 'Chana, roti and vegetables', ingredients: ['Kala chana', 'Whole wheat atta', 'Seasonal vegetables'] },
      dinner: { title: 'Palak paneer and roti', ingredients: ['Palak', 'Paneer', 'Whole wheat atta', 'Garlic'] },
      snack: { title: 'Fruit with unsweetened peanut butter', ingredients: ['Seasonal fruit', 'Unsweetened peanut butter'] },
    },
    {
      dayOfWeek: 3,
      breakfast: { title: 'Vegetable oats', ingredients: ['Rolled oats', 'Carrot', 'Peas', 'Onion'] },
      lunch: { title: 'Rice and sambar', ingredients: ['Rice', 'Toor dal', 'Mixed vegetables', 'Tamarind'] },
      dinner: { title: 'Soy chunk curry and roti', ingredients: ['Soy chunks', 'Tomato', 'Onion', 'Whole wheat atta'] },
      snack: { title: 'Cooked sprouts chaat', ingredients: ['Moong sprouts', 'Tomato', 'Lemon'] },
    },
    {
      dayOfWeek: 4,
      breakfast: { title: 'Paneer roti and curd', ingredients: ['Paneer', 'Whole wheat atta', 'Curd'] },
      lunch: { title: 'Masoor dal and vegetables', ingredients: ['Masoor dal', 'Seasonal vegetables', 'Whole wheat atta'] },
      dinner: { title: 'Moong dal khichdi', ingredients: ['Moong dal', 'Rice', 'Ghee'] },
      snack: { title: 'Roasted makhana & nuts', ingredients: ['Makhana', 'Almonds'] },
    },
    {
      dayOfWeek: 5,
      breakfast: { title: 'Idli and sambar', ingredients: ['Idli batter', 'Toor dal', 'Mixed vegetables'] },
      lunch: { title: 'Chole and roti', ingredients: ['Kabuli chana', 'Whole wheat atta', 'Onion', 'Tomato'] },
      dinner: { title: 'Tofu and vegetable stir-fry', ingredients: ['Tofu', 'Bell peppers', 'Carrot', 'Garlic'] },
      snack: { title: 'Paneer cubes with black pepper', ingredients: ['Paneer'] },
    },
    {
      dayOfWeek: 6,
      breakfast: { title: 'Upma and curd', ingredients: ['Suji', 'Peanuts', 'Mixed vegetables', 'Curd'] },
      lunch: { title: 'Balanced family meal (dal, sabzi, salad, roti)', ingredients: ['Toor dal', 'Seasonal vegetables', 'Cucumber', 'Whole wheat atta'] },
      dinner: { title: 'Mixed dal and vegetables', ingredients: ['Mixed dal', 'Seasonal vegetables', 'Whole wheat atta'] },
      snack: { title: 'Warm milk and soaked nuts', ingredients: ['Milk', 'Almonds'] },
    },
  ];

  const items: Omit<MealPlanItem, 'createdAt' | 'updatedAt'>[] = [];
  for (const d of days) {
    const date = addDays(weekStartDate, d.dayOfWeek);
    items.push(
      {
        id: makeSafeId(`meal_b_${d.dayOfWeek}`),
        ownerId,
        weekStartDate,
        dayOfWeek: d.dayOfWeek,
        date,
        mealType: 'breakfast',
        title: d.breakfast.title,
        timing: '08:30',
        isFamilyMeal: true,
        ingredients: d.breakfast.ingredients,
        tags: ['Protein-rich', 'Vegetarian'],
        completed: false,
        version: 1,
      },
      {
        id: makeSafeId(`meal_l_${d.dayOfWeek}`),
        ownerId,
        weekStartDate,
        dayOfWeek: d.dayOfWeek,
        date,
        mealType: 'lunch',
        title: d.lunch.title,
        timing: '13:15',
        isFamilyMeal: true,
        ingredients: d.lunch.ingredients,
        tags: ['Balanced', 'Fibre-rich'],
        completed: false,
        version: 1,
      },
      {
        id: makeSafeId(`meal_d_${d.dayOfWeek}`),
        ownerId,
        weekStartDate,
        dayOfWeek: d.dayOfWeek,
        date,
        mealType: 'dinner',
        title: d.dinner.title,
        timing: '20:00',
        isFamilyMeal: true,
        ingredients: d.dinner.ingredients,
        tags: ['Light dinner', 'Protein-rich'],
        completed: false,
        version: 1,
      },
      {
        id: makeSafeId(`meal_s_${d.dayOfWeek}`),
        ownerId,
        weekStartDate,
        dayOfWeek: d.dayOfWeek,
        date,
        mealType: 'snack',
        title: d.snack.title,
        timing: '16:30',
        isFamilyMeal: true,
        ingredients: d.snack.ingredients,
        tags: ['Satiety'],
        completed: false,
        version: 1,
      }
    );
  }
  return items;
}

export const PLANNED_RELEASES_CATALOG = [
  {
    release: 'Release 2',
    title: 'Health & Family Management',
    modules: [
      'Detailed Medical Records, Lab Trends (HbA1c, Ferritin, Vitamin D/B12) & Report Uploads',
      'Food Cravings Pattern Tracker',
      'Personal Fitness & Mobility Planner',
      "Children's Health, Vaccinations & Holistic Sports Planner",
      'Household Management & Shared Family Responsibilities',
      'Private Marriage & Relationship Reflection Module',
    ],
  },
  {
    release: 'Release 3',
    title: 'Professional & Financial Independence',
    modules: [
      'Health & Fitness Career Development & Certification Revision',
      'Coaching Portfolio & Flexible Opportunities Tracker',
      'Private INR Income, Expense & Emergency Fund Planner',
    ],
  },
  {
    release: 'Release 4',
    title: 'Intelligent Consent-Based Coaching',
    modules: [
      'Optional Gemini AI Specialist Coaches (strict opt-in per category)',
      'Consent-Based Lifestyle Pattern Summaries',
      'Optional Google Calendar Sync & Server-Scheduled Push Reminders',
    ],
  },
];
