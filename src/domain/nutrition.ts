import type {
  ActivityLevel,
  BodyWeightLog,
  Goal,
  Language,
  NutritionTargets,
  ProteinLog,
  Sex,
} from './types';

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.465,
  active: 1.55,
};

const GOAL_CALORIE_FACTORS: Record<Goal, number> = {
  recomp: 0.95,
  lean_cut: 0.83,
  lean_bulk: 1.07,
};

function roundToNearest(value: number, step: number): number {
  return Math.round(value / step) * step;
}

export function calculateBmr(params: {
  sex: Sex;
  weightKg: number;
  heightCm: number;
  age: number;
}): number {
  const base =
    10 * params.weightKg + 6.25 * params.heightCm - 5 * params.age;
  const sexOffset = params.sex === 'male' ? 5 : -161;
  return Math.round(base + sexOffset);
}

export function calculateTdee(
  bmr: number,
  activityLevel: ActivityLevel,
): number {
  return Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);
}

export function calculateNutritionTargets(params: {
  sex: Sex;
  weightKg: number;
  heightCm: number;
  age: number;
  activityLevel: ActivityLevel;
  goal: Goal;
}): NutritionTargets {
  const bmr = calculateBmr(params);
  const tdee = calculateTdee(bmr, params.activityLevel);
  const targetCalories = roundToNearest(
    tdee * GOAL_CALORIE_FACTORS[params.goal],
    10,
  );

  // Protein: 2.0 g/kg for lean athletic build & recomp
  const proteinGrams = Math.round(params.weightKg * 2.0);
  // Fat floor: 0.8 g/kg for hormonal health
  const fatGrams = Math.round(params.weightKg * 0.8);

  const proteinCals = proteinGrams * 4;
  const fatCals = fatGrams * 9;
  const remainingCals = Math.max(200, targetCalories - proteinCals - fatCals);
  const carbsGrams = Math.round(remainingCals / 4);

  // Water: 35 ml per kg
  const waterLiters = Math.round(params.weightKg * 0.035 * 10) / 10;

  return {
    bmr,
    tdee,
    targetCalories,
    proteinGrams,
    fatGrams,
    carbsGrams,
    waterLiters,
  };
}

export function calculateEstimated1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  // Epley formula
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

function parseIsoDateUtc(dateIso: string): number {
  const [y, m, d] = dateIso.split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

export function calculateSevenDayAverage(
  logs: BodyWeightLog[],
  asOfDateIso: string,
): { averageKg: number | null; sampleCount: number } {
  const asOfMs = parseIsoDateUtc(asOfDateIso);
  const sixDaysMs = 6 * 24 * 60 * 60 * 1000;
  const windowStartMs = asOfMs - sixDaysMs;

  // Deduplicate by date (keep latest entry if multiple on same day)
  const byDate = new Map<string, number>();
  for (const log of logs) {
    const ms = parseIsoDateUtc(log.dateIso);
    if (ms >= windowStartMs && ms <= asOfMs && log.weightKg > 0) {
      byDate.set(log.dateIso, log.weightKg);
    }
  }

  const values = Array.from(byDate.values());
  if (values.length === 0) {
    return { averageKg: null, sampleCount: 0 };
  }

  const sum = values.reduce((acc, v) => acc + v, 0);
  return {
    averageKg: Math.round((sum / values.length) * 10) / 10,
    sampleCount: values.length,
  };
}

export interface MetabolicCalibration {
  status:
    | 'collecting_data'
    | 'on_track'
    | 'reduce_slightly'
    | 'increase_slightly';
  loggedDaysCount: number;
  weightSamplesCount: number;
  weeklyWeightDeltaKg: number | null;
  avgLoggedCalories: number | null;
  estimatedTdee?: number;
  suggestedAdjustmentKcal: number;
}

export function computeMetabolicCalibration(params: {
  proteinLogs: ProteinLog[];
  bodyWeights: BodyWeightLog[];
  targetCalories: number;
  goal: Goal;
  asOfDateIso: string;
}): MetabolicCalibration {
  const asOfMs = parseIsoDateUtc(params.asOfDateIso);
  const windowMs = 14 * 24 * 60 * 60 * 1000;
  const startMs = asOfMs - windowMs;

  const recentCalories = params.proteinLogs.filter((p) => {
    const ms = parseIsoDateUtc(p.dateIso);
    return (
      ms >= startMs &&
      ms <= asOfMs &&
      (p.caloriesEstimated ?? 0) >= 800
    );
  });

  const sortedWeights = [...params.bodyWeights]
    .filter((w) => {
      const ms = parseIsoDateUtc(w.dateIso);
      return ms >= startMs && ms <= asOfMs && w.weightKg > 20;
    })
    .sort((a, b) => a.dateIso.localeCompare(b.dateIso));

  if (recentCalories.length < 5 || sortedWeights.length < 4) {
    return {
      status: 'collecting_data',
      loggedDaysCount: recentCalories.length,
      weightSamplesCount: sortedWeights.length,
      weeklyWeightDeltaKg: null,
      avgLoggedCalories:
        recentCalories.length > 0
          ? Math.round(
              recentCalories.reduce((a, b) => a + (b.caloriesEstimated ?? 0), 0) /
                recentCalories.length,
            )
          : null,
      suggestedAdjustmentKcal: 0,
    };
  }

  const firstW = sortedWeights[0];
  const lastW = sortedWeights[sortedWeights.length - 1];
  const spanDays = Math.max(
    1,
    Math.round(
      (parseIsoDateUtc(lastW.dateIso) - parseIsoDateUtc(firstW.dateIso)) /
        (24 * 60 * 60 * 1000),
    ),
  );

  if (spanDays < 5) {
    return {
      status: 'collecting_data',
      loggedDaysCount: recentCalories.length,
      weightSamplesCount: sortedWeights.length,
      weeklyWeightDeltaKg: null,
      avgLoggedCalories: Math.round(
        recentCalories.reduce((a, b) => a + (b.caloriesEstimated ?? 0), 0) /
          recentCalories.length,
      ),
      suggestedAdjustmentKcal: 0,
    };
  }

  const avgLoggedCalories = Math.round(
    recentCalories.reduce((a, b) => a + (b.caloriesEstimated ?? 0), 0) /
      recentCalories.length,
  );
  const weeklyWeightDeltaKg =
    Math.round(((lastW.weightKg - firstW.weightKg) / spanDays) * 7 * 100) / 100;

  // 1 kg bodyweight change ≈ 7700 kcal -> daily energy balance ≈ delta/7 * 7700 = weekly * 1100
  const estimatedTdee = Math.max(
    1200,
    Math.round((avgLoggedCalories - weeklyWeightDeltaKg * 1100) / 10) * 10,
  );

  let status: MetabolicCalibration['status'] = 'on_track';
  let suggestedAdjustmentKcal = 0;

  if (params.goal === 'recomp') {
    if (weeklyWeightDeltaKg > 0.25) {
      status = 'reduce_slightly';
      suggestedAdjustmentKcal = -180;
    } else if (weeklyWeightDeltaKg < -0.4) {
      status = 'increase_slightly';
      suggestedAdjustmentKcal = 180;
    }
  } else if (params.goal === 'lean_cut') {
    if (weeklyWeightDeltaKg > -0.15) {
      status = 'reduce_slightly';
      suggestedAdjustmentKcal = -200;
    } else if (weeklyWeightDeltaKg < -0.8) {
      status = 'increase_slightly';
      suggestedAdjustmentKcal = 180;
    }
  } else {
    // lean_bulk
    if (weeklyWeightDeltaKg < 0.05) {
      status = 'increase_slightly';
      suggestedAdjustmentKcal = 200;
    } else if (weeklyWeightDeltaKg > 0.5) {
      status = 'reduce_slightly';
      suggestedAdjustmentKcal = -180;
    }
  }

  return {
    status,
    loggedDaysCount: recentCalories.length,
    weightSamplesCount: sortedWeights.length,
    weeklyWeightDeltaKg,
    avgLoggedCalories,
    estimatedTdee,
    suggestedAdjustmentKcal,
  };
}

export interface GapCloserSuggestion {
  id: string;
  label: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export function suggestGapCloserMeals(
  remainingCalories: number,
  remainingProteinG: number,
  lang: Language,
): GapCloserSuggestion[] {
  const pool: GapCloserSuggestion[] = [
    {
      id: 'gap_tuna_salad',
      label:
        lang === 'ar'
          ? 'علبة تونة متصفية + طبق سلطة خضراء'
          : 'Drained tuna can + green salad',
      calories: 210,
      proteinG: 31.5,
      carbsG: 8,
      fatG: 4.5,
    },
    {
      id: 'gap_cottage_eggs',
      label:
        lang === 'ar'
          ? 'جبنة قريش (كف إيد) + 2 بيضة مسلوقة'
          : 'Cottage cheese palm portion + 2 boiled eggs',
      calories: 295,
      proteinG: 32,
      carbsG: 5,
      fatG: 15,
    },
    {
      id: 'gap_greek_milk',
      label:
        lang === 'ar'
          ? 'علبة زبادي يوناني + كوباية لبن'
          : 'Greek yogurt cup + glass of milk',
      calories: 260,
      proteinG: 22,
      carbsG: 18,
      fatG: 11,
    },
    {
      id: 'gap_chicken_salad',
      label:
        lang === 'ar'
          ? 'ربع فرخة صدر مشوية + سلطة خضراء'
          : 'Grilled chicken breast quarter + salad',
      calories: 305,
      proteinG: 43.5,
      carbsG: 8,
      fatG: 9.5,
    },
    {
      id: 'gap_cottage_half_bread',
      label:
        lang === 'ar'
          ? 'جبنة قريش + نص رغيف بلدي'
          : 'Cottage cheese + half baladi loaf',
      calories: 250,
      proteinG: 22.5,
      carbsG: 25,
      fatG: 5.5,
    },
  ];

  // Rank by best protein-per-calorie fit against remaining budget
  const scored = pool.map((item) => {
    const calDiff = Math.max(0, item.calories - Math.max(220, remainingCalories));
    const proteinMatch =
      remainingProteinG > 0
        ? Math.abs(item.proteinG - Math.min(45, remainingProteinG))
        : item.calories;
    return { item, score: calDiff * 2 + proteinMatch * 4 };
  });

  scored.sort((a, b) => a.score - b.score);
  return scored.slice(0, 3).map((s) => s.item);
}
