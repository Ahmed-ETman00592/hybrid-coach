import type {
  ActivityLevel,
  BodyWeightLog,
  Goal,
  NutritionTargets,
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
