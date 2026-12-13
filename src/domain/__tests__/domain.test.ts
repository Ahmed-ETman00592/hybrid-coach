import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../../data/exercises';
import {
  DAY_CARDIO_FINISHER,
  DAY_RAMP_WARMUP,
  DAY_STRETCHES,
  DESK_POSTURE_RESET,
} from '../../data/mobility';
import {
  DEFAULT_GYM_PROFILE,
  DEFAULT_LADDERS,
  PROGRAM_SLOTS,
} from '../../data/program';
import {
  analyzeBreakStatus,
  applyReadinessAdjustment,
  applySetUpdateWithCascade,
  computeExerciseProgress,
  computeMuscleRecoveryAndBalance,
  computeRampUpSets,
  computeSessionVolumeKg,
  evaluateDoubleProgression,
  findNextUnfinishedIndex,
  generateWorkoutPlan,
  getNextDayType,
  getSwapAlternatives,
  normalizeDayType,
  postponeSlotToEnd,
  rehydrateExercise,
  selectExerciseForSlot,
} from '../coach';
import {
  estimateVisualMeal,
  parseEgyptianMealText,
} from '../mealParser';
import {
  calculateBmr,
  calculateEstimated1RM,
  calculateNutritionTargets,
  calculateSevenDayAverage,
  calculateTdee,
  computeMetabolicCalibration,
  suggestGapCloserMeals,
} from '../nutrition';
import {
  analyzeMealImageWithGemini,
  buildVisionRequestBody,
  clearVisionModelCache,
  parseVisionResponseJson,
} from '../visionMeal';
import type {
  BodyWeightLog,
  ExerciseLog,
  GymProfile,
  WorkoutSession,
} from '../types';

describe('Nutrition & Math Engine', () => {
  it('calculates Mifflin-St Jeor BMR and TDEE accurately for male profile', () => {
    const bmr = calculateBmr({
      sex: 'male',
      weightKg: 75,
      heightCm: 178,
      age: 22,
    });
    expect(bmr).toBe(1758);
    expect(calculateTdee(bmr, 'moderate')).toBe(Math.round(1758 * 1.465));
  });

  it('calculates Recomp, Lean Cut, and Lean Bulk targets consistently', () => {
    const recomp = calculateNutritionTargets({
      sex: 'male',
      weightKg: 75,
      heightCm: 178,
      age: 22,
      activityLevel: 'moderate',
      goal: 'recomp',
    });
    const cut = calculateNutritionTargets({
      sex: 'male',
      weightKg: 75,
      heightCm: 178,
      age: 22,
      activityLevel: 'moderate',
      goal: 'lean_cut',
    });
    const bulk = calculateNutritionTargets({
      sex: 'male',
      weightKg: 75,
      heightCm: 178,
      age: 22,
      activityLevel: 'moderate',
      goal: 'lean_bulk',
    });

    expect(recomp.proteinGrams).toBe(150);
    expect(recomp.fatGrams).toBe(60);
    expect(recomp.waterLiters).toBe(2.6);
    expect(cut.targetCalories).toBeLessThan(recomp.targetCalories);
    expect(recomp.targetCalories).toBeLessThan(bulk.targetCalories);
  });

  it('computes 7-day rolling weight average ignoring out-of-window entries', () => {
    const logs: BodyWeightLog[] = [
      { id: '1', dateIso: '2026-11-20', weightKg: 82.0 },
      { id: '2', dateIso: '2026-11-29', weightKg: 76.2 },
      { id: '3', dateIso: '2026-12-01', weightKg: 75.8 },
      { id: '4', dateIso: '2026-12-03', weightKg: 75.4 },
      { id: '5', dateIso: '2026-12-05', weightKg: 75.0 },
    ];

    const result = calculateSevenDayAverage(logs, '2026-12-05');
    expect(result.sampleCount).toBe(4);
    expect(result.averageKg).toBe(75.6);
  });

  it('computes Epley 1RM accurately including 1-rep edge case', () => {
    expect(calculateEstimated1RM(80, 1)).toBe(80);
    expect(calculateEstimated1RM(60, 10)).toBe(80);
    expect(calculateEstimated1RM(0, 10)).toBe(0);
  });
});

describe('4-Day Upper/Lower Cycle, Equipment Filtering & RAMP Helpers', () => {
  it('rotates Upper A -> Lower A -> Upper B -> Lower B -> Upper A and normalizes legacy PPL', () => {
    expect(getNextDayType('upper_a')).toBe('lower_a');
    expect(getNextDayType('lower_a')).toBe('upper_b');
    expect(getNextDayType('upper_b')).toBe('lower_b');
    expect(getNextDayType('lower_b')).toBe('upper_a');

    expect(normalizeDayType('push')).toBe('upper_a');
    expect(normalizeDayType('legs')).toBe('lower_a');
    expect(normalizeDayType('pull')).toBe('upper_b');
    expect(normalizeDayType(undefined)).toBe('upper_a');
  });

  it('computes RAMP potentiation sets cleanly for Lift #1', () => {
    expect(computeRampUpSets(40, 5)).toEqual([
      { pct: 50, weightKg: 20, reps: 8 },
      { pct: 75, weightKg: 30, reps: 4 },
    ]);
    expect(computeRampUpSets(0, 2.5)).toEqual([]);
  });

  it('generates science-based weekly volume across 4 Upper/Lower days on Ahmed gym machines', () => {
    const ua = generateWorkoutPlan({
      dayType: 'upper_a',
      slots: PROGRAM_SLOTS,
      gym: DEFAULT_GYM_PROFILE,
      ladders: DEFAULT_LADDERS,
      exercises: EXERCISES,
      sessions: [],
    });
    const la = generateWorkoutPlan({
      dayType: 'lower_a',
      slots: PROGRAM_SLOTS,
      gym: DEFAULT_GYM_PROFILE,
      ladders: DEFAULT_LADDERS,
      exercises: EXERCISES,
      sessions: [],
    });
    const ub = generateWorkoutPlan({
      dayType: 'upper_b',
      slots: PROGRAM_SLOTS,
      gym: DEFAULT_GYM_PROFILE,
      ladders: DEFAULT_LADDERS,
      exercises: EXERCISES,
      sessions: [],
    });
    const lb = generateWorkoutPlan({
      dayType: 'lower_b',
      slots: PROGRAM_SLOTS,
      gym: DEFAULT_GYM_PROFILE,
      ladders: DEFAULT_LADDERS,
      exercises: EXERCISES,
      sessions: [],
    });

    expect(ua.length).toBe(9);
    expect(la.length).toBe(7);
    expect(ub.length).toBe(9);
    expect(lb.length).toBe(7);

    const sumSets = (plan: typeof ua) =>
      plan.reduce((acc, item) => acc + item.targetSets, 0);
    expect(sumSets(ua)).toBe(25);
    expect(sumSets(la)).toBe(22);
    expect(sumSets(ub)).toBe(24);
    expect(sumSets(lb)).toBe(22);

    expect(ua[0].exercise.id).toBe('chest_press_machine');
    expect(ua.some((item) => item.exercise.id === 'face_pull')).toBe(true);
    expect(ua.some((item) => item.exercise.id === 'dead_bug')).toBe(true);
    expect(la[0].exercise.id).toBe('leg_press');
    expect(ub[0].exercise.id).toBe('hammer_incline_press');
    expect(ub.some((item) => item.exercise.id === 'straight_arm_pulldown')).toBe(true);
    expect(lb[0].exercise.id).toBe('dumbbell_rdl');
    expect(lb.some((item) => item.exercise.id === 'dumbbell_split_squat')).toBe(true);
    expect(lb.some((item) => item.exercise.id === 'lying_leg_curl')).toBe(true);

    // Foundation phase trims junk volume and defers isolated forearm work
    const fUa = generateWorkoutPlan({
      dayType: 'upper_a',
      slots: PROGRAM_SLOTS,
      gym: DEFAULT_GYM_PROFILE,
      ladders: DEFAULT_LADDERS,
      exercises: EXERCISES,
      sessions: [],
      phase: 'foundation',
    });
    const fLa = generateWorkoutPlan({
      dayType: 'lower_a',
      slots: PROGRAM_SLOTS,
      gym: DEFAULT_GYM_PROFILE,
      ladders: DEFAULT_LADDERS,
      exercises: EXERCISES,
      sessions: [],
      phase: 'foundation',
    });
    const fUb = generateWorkoutPlan({
      dayType: 'upper_b',
      slots: PROGRAM_SLOTS,
      gym: DEFAULT_GYM_PROFILE,
      ladders: DEFAULT_LADDERS,
      exercises: EXERCISES,
      sessions: [],
      phase: 'foundation',
    });
    const fLb = generateWorkoutPlan({
      dayType: 'lower_b',
      slots: PROGRAM_SLOTS,
      gym: DEFAULT_GYM_PROFILE,
      ladders: DEFAULT_LADDERS,
      exercises: EXERCISES,
      sessions: [],
      phase: 'foundation',
    });
    expect(sumSets(fUa)).toBe(20);
    expect(sumSets(fLa)).toBe(16);
    expect(sumSets(fUb)).toBe(19);
    expect(sumSets(fLb)).toBe(16);
    expect(fUa.some((i) => i.exercise.id === 'pec_deck_fly')).toBe(true);
    expect(fLa.some((i) => i.slot.id === 'la_forearm')).toBe(false);
    expect(fLb.some((i) => i.slot.id === 'lb_forearm')).toBe(false);

    // Every single slot across all 4 days must offer >= 2 FITGYM alternatives
    for (const dayPlan of [ua, la, ub, lb]) {
      for (const item of dayPlan) {
        const alts = getSwapAlternatives(
          item.exercise,
          DEFAULT_GYM_PROFILE,
          EXERCISES,
          item.slot.candidateIds,
        );
        expect(
          alts.length,
          `Slot ${item.slot.id} (${item.exercise.id}) needs >= 2 alternatives`,
        ).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('returns available same-pattern alternatives for Machine Busy swap and bodyweight fallback', () => {
    const hammerIncline = EXERCISES.find((e) => e.id === 'hammer_incline_press')!;
    const alts = getSwapAlternatives(
      hammerIncline,
      DEFAULT_GYM_PROFILE,
      EXERCISES,
    );
    expect(alts.some((a) => a.id === 'chest_press_machine')).toBe(true);
    expect(alts.some((a) => a.id === 'barbell_bench_press')).toBe(true);
    expect(alts.some((a) => a.id === 'hammer_incline_press')).toBe(false);

    const bwOnly: GymProfile = {
      ...DEFAULT_GYM_PROFILE,
      equipment: ['bodyweight'],
    };
    const lowerCore = PROGRAM_SLOTS.find((s) => s.id === 'la_core')!;
    const selected = selectExerciseForSlot(
      lowerCore,
      bwOnly,
      DEFAULT_LADDERS,
      EXERCISES,
    );
    expect(selected.equipment).toEqual(['bodyweight']);
  });

  it('respects preferredSlotExercises permanent swaps and falls back safely if equipment is unavailable', () => {
    const chestSlot = PROGRAM_SLOTS.find((s) => s.id === 'ua_chest_1')!;
    const gymWithPref: GymProfile = {
      ...DEFAULT_GYM_PROFILE,
      preferredSlotExercises: {
        ua_chest_1: 'barbell_bench_press',
      },
    };
    const picked = selectExerciseForSlot(
      chestSlot,
      gymWithPref,
      DEFAULT_LADDERS,
      EXERCISES,
    );
    expect(picked.id).toBe('barbell_bench_press');

    const planWithPref = generateWorkoutPlan({
      dayType: 'upper_a',
      slots: PROGRAM_SLOTS,
      gym: gymWithPref,
      ladders: DEFAULT_LADDERS,
      exercises: EXERCISES,
      sessions: [],
    });
    expect(planWithPref[0].exercise.id).toBe('barbell_bench_press');

    const machinesOnlyPref: GymProfile = {
      ...gymWithPref,
      equipment: ['machines'],
    };
    const fallback = selectExerciseForSlot(
      chestSlot,
      machinesOnlyPref,
      DEFAULT_LADDERS,
      EXERCISES,
    );
    expect(fallback.id).toBe('chest_press_machine');
  });

  it('postpones busy slot to end and finds next unfinished index cyclically', () => {
    const plan = generateWorkoutPlan({
      dayType: 'upper_a',
      slots: PROGRAM_SLOTS,
      gym: DEFAULT_GYM_PROFILE,
      ladders: DEFAULT_LADDERS,
      exercises: EXERCISES,
      sessions: [],
    });

    const firstId = plan[0].slot.id;
    const secondId = plan[1].slot.id;
    const postponed = postponeSlotToEnd(plan, firstId);

    expect(postponed[0].slot.id).toBe(secondId);
    expect(postponed[postponed.length - 1].slot.id).toBe(firstId);

    const withDone = plan.map((item, idx) =>
      idx < 2
        ? {
            ...item,
            prefillSets: item.prefillSets.map((s) => ({
              ...s,
              completed: true,
            })),
          }
        : item,
    );
    expect(findNextUnfinishedIndex(withDone, 0)).toBe(2);

    const allDone = plan.map((item) => ({
      ...item,
      prefillSets: item.prefillSets.map((s) => ({ ...s, completed: true })),
    }));
    expect(findNextUnfinishedIndex(allDone, 0)).toBe(-1);
  });
});

describe('Pure Weight + Reps Double Progression Engine', () => {
  const latPulldown = EXERCISES.find((e) => e.id === 'lat_pulldown')!;

  it('increases weight when all completed sets hit top rep regardless of RPE', () => {
    const log: ExerciseLog = {
      slotId: 'ua_back_1',
      exerciseId: 'lat_pulldown',
      trackingType: 'weight_reps',
      sets: [
        { setNumber: 1, weightKg: 40, reps: 10, rpe: 9, completed: true },
        { setNumber: 2, weightKg: 40, reps: 10, rpe: 9, completed: true },
        { setNumber: 3, weightKg: 40, reps: 10, rpe: 10, completed: true },
      ],
    };

    const rec = evaluateDoubleProgression(
      latPulldown,
      [log],
      DEFAULT_GYM_PROFILE,
      [6, 10],
    );
    expect(rec.action).toBe('increase_weight');
    expect(rec.deltaKg).toBe(2.5);
    expect(rec.suggestedWeightKg).toBe(42.5);
  });

  it('holds weight and targets more reps when below top rep', () => {
    const log: ExerciseLog = {
      slotId: 'ua_back_1',
      exerciseId: 'lat_pulldown',
      trackingType: 'weight_reps',
      sets: [
        { setNumber: 1, weightKg: 40, reps: 10, rpe: 8, completed: true },
        { setNumber: 2, weightKg: 40, reps: 8, rpe: 8, completed: true },
        { setNumber: 3, weightKg: 40, reps: 7, rpe: 8, completed: true },
      ],
    };

    const rec = evaluateDoubleProgression(
      latPulldown,
      [log],
      DEFAULT_GYM_PROFILE,
      [6, 10],
    );
    expect(rec.action).toBe('hold_and_add_rep');
    expect(rec.suggestedWeightKg).toBe(40);
  });

  it('triggers deload after 2 consecutive sessions missing minimum reps', () => {
    const failedSession: ExerciseLog = {
      slotId: 'ua_back_1',
      exerciseId: 'lat_pulldown',
      trackingType: 'weight_reps',
      sets: [
        { setNumber: 1, weightKg: 50, reps: 4, rpe: 9, completed: true },
        { setNumber: 2, weightKg: 50, reps: 4, rpe: 9, completed: true },
        { setNumber: 3, weightKg: 50, reps: 4, rpe: 10, completed: true },
      ],
    };

    const rec = evaluateDoubleProgression(
      latPulldown,
      [failedSession, failedSession],
      DEFAULT_GYM_PROFILE,
      [6, 10],
    );
    expect(rec.action).toBe('deload_weight');
    expect(rec.suggestedWeightKg).toBe(45);
  });

  it('generates Upper B workout with machine progression and computes volume & exercise progress', () => {
    const prevOlder: WorkoutSession = {
      id: 's0',
      dateIso: '2026-12-01',
      startedAt: '2026-12-01T18:00:00Z',
      completedAt: '2026-12-01T19:00:00Z',
      dayType: 'upper_b',
      totalVolumeKg: 1280,
      exercises: [
        {
          slotId: 'ub_chest_1',
          exerciseId: 'hammer_incline_press',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 40, reps: 8, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 40, reps: 8, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 40, reps: 8, rpe: 8, completed: true },
            { setNumber: 4, weightKg: 40, reps: 8, rpe: 8, completed: true },
          ],
        },
      ],
    };

    const prevLatest: WorkoutSession = {
      id: 's1',
      dateIso: '2026-12-03',
      startedAt: '2026-12-03T18:00:00Z',
      completedAt: '2026-12-03T19:00:00Z',
      dayType: 'upper_b',
      totalVolumeKg: 1800,
      exercises: [
        {
          slotId: 'ub_chest_1',
          exerciseId: 'hammer_incline_press',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 45, reps: 10, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 45, reps: 10, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 45, reps: 10, rpe: 8, completed: true },
            { setNumber: 4, weightKg: 45, reps: 10, rpe: 8, completed: true },
          ],
        },
      ],
    };

    const plan = generateWorkoutPlan({
      dayType: 'upper_b',
      slots: PROGRAM_SLOTS,
      gym: DEFAULT_GYM_PROFILE,
      ladders: DEFAULT_LADDERS,
      exercises: EXERCISES,
      sessions: [prevLatest, prevOlder],
    });

    expect(plan.length).toBe(9);
    expect(plan[0].recommendation.action).toBe('increase_weight');
    expect(plan[0].prefillSets[0].weightKg).toBe(50);

    const vol = computeSessionVolumeKg(prevLatest.exercises, 75);
    expect(vol).toBe(1800);

    const progress = computeExerciseProgress([prevLatest, prevOlder], EXERCISES);
    expect(progress.length).toBe(1);
    expect(progress[0].latestWeightKg).toBe(45);
    expect(progress[0].deltaKg).toBe(5);
    expect(progress[0].points.length).toBe(2);
  });

  it('rehydrates stale exercise objects cleanly from new catalog', () => {
    const stale = {
      id: 'leg_press',
      name: { ar: 'old', en: 'old' },
    } as unknown as (typeof EXERCISES)[number];
    const hydrated = rehydrateExercise(stale, EXERCISES);
    expect(hydrated.gif).toBe('./exercises/leg_press/demo.gif');
    expect(hydrated.thumb).toBe('./exercises/leg_press/thumb.webp');
    expect(hydrated.muscleRegions.length).toBeGreaterThan(0);
  });

  it('applies breakAnalysis loadFactor and setReduction cleanly', () => {
    const prevSession: WorkoutSession = {
      id: 's_prev',
      dateIso: '2026-11-25',
      startedAt: '2026-11-25T18:00:00Z',
      completedAt: '2026-11-25T19:00:00Z',
      dayType: 'upper_a',
      totalVolumeKg: 1200,
      exercises: [
        {
          slotId: 'ua_chest_1',
          exerciseId: 'chest_press_machine',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 40, reps: 8, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 40, reps: 8, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 40, reps: 8, rpe: 8, completed: true },
            { setNumber: 4, weightKg: 40, reps: 8, rpe: 8, completed: true },
          ],
        },
      ],
    };

    const brk = analyzeBreakStatus([prevSession], '2026-12-05', 4);
    const plan = generateWorkoutPlan({
      dayType: 'upper_a',
      slots: PROGRAM_SLOTS,
      gym: DEFAULT_GYM_PROFILE,
      ladders: DEFAULT_LADDERS,
      exercises: EXERCISES,
      sessions: [prevSession],
      breakAnalysis: brk,
    });

    expect(plan[0].targetSets).toBe(3); // 4 base sets - 1 setReduction
    expect(plan[0].prefillSets[0].weightKg).toBe(35); // 40 * 0.9 = 36 -> nearest 5kg step = 35
    expect(applyReadinessAdjustment(3, 2).targetSets).toBe(2);
  });
});

describe('Exercise, RAMP Warm-Up, Cardio & Mobility Catalog Integrity', () => {
  it('ensures every exercise, RAMP warmup, cardio finisher, and stretch is complete', () => {
    expect(EXERCISES.length).toBe(65);

    for (const ex of EXERCISES) {
      expect(ex.gif).toMatch(/\.gif$/);
      expect(ex.thumb).toMatch(/\.webp$/);
      expect(ex.cues.ar.length).toBe(3);
      expect(ex.cues.en.length).toBe(3);
      expect(ex.muscleRegions.length).toBeGreaterThanOrEqual(1);
    }

    for (const day of ['upper_a', 'lower_a', 'upper_b', 'lower_b'] as const) {
      const warmup = DAY_RAMP_WARMUP[day];
      const cardio = DAY_CARDIO_FINISHER[day];
      expect(warmup.raiseGif).toMatch(/\.gif$/);
      expect(warmup.raiseThumb).toMatch(/\.webp$/);
      expect(warmup.drills.length).toBe(4);
      for (const drill of warmup.drills) {
        expect(drill.gif).toMatch(/\.gif$/);
        expect(drill.thumb).toMatch(/\.webp$/);
        expect(drill.prescription.ar.length).toBeGreaterThan(0);
        expect(drill.prescription.en.length).toBeGreaterThan(0);
        expect(drill.cue.ar.length).toBeGreaterThan(0);
        expect(drill.cue.en.length).toBeGreaterThan(0);
      }
      expect(cardio.gif).toMatch(/\.gif$/);
      expect(cardio.thumb).toMatch(/\.webp$/);
      expect(cardio.durationMin).toBeGreaterThanOrEqual(5);
      expect(DAY_STRETCHES[day].length).toBe(4);
    }

    expect(DESK_POSTURE_RESET.length).toBe(4);
  });
});

describe('Smart Egyptian Nutrition NLP, Calibration & 72h Muscle Recovery', () => {
  it('parses natural Egyptian sentences without breaking words starting with و', () => {
    const res1 = parseEgyptianMealText(
      'طبق كشري وسط وبيضتين مسلوقين وشاي بمعلقتين سكر',
      'ar',
    );
    expect(res1.items.length).toBe(3);
    expect(res1.items.some((i) => i.foodId === 'koshary_box' && i.quantity === 1)).toBe(true);
    expect(res1.items.some((i) => i.foodId === 'boiled_egg' && i.quantity === 2)).toBe(true);
    expect(res1.items.some((i) => i.foodId === 'sugar_spoon' && i.quantity === 2)).toBe(true);

    const res2 = parseEgyptianMealText(
      '6 معالق رز وربع فرخة مشوية و10 صوابع محشي ورق عنب',
      'ar',
    );
    expect(res2.items.some((i) => i.foodId === 'rice_spoon' && i.quantity === 6)).toBe(true);
    expect(
      res2.items.some((i) => i.foodId === 'grilled_chicken_quarter' && i.quantity === 1),
    ).toBe(true);
    expect(res2.items.some((i) => i.foodId === 'mahshi_grape' && i.quantity === 10)).toBe(true);
    expect(res2.totalCalories).toBe(192 + 260 + 420);
    expect(res2.totalProteinG).toBeGreaterThan(50);

    const vis = estimateVisualMeal({
      proteinLevel: 2,
      carbLevel: 2,
      fatStyle: 'home',
      lang: 'ar',
    });
    expect(vis.proteinG).toBe(30);
    expect(vis.calories).toBeGreaterThan(400);
  });

  it('suggests gap-closer Egyptian dinners and calibrates TDEE from trend', () => {
    const suggestions = suggestGapCloserMeals(450, 35, 'ar');
    expect(suggestions.length).toBe(3);
    expect(suggestions[0].proteinG).toBeGreaterThan(20);

    const logs = [
      { id: '1', dateIso: '2026-12-01', proteinGrams: 130, caloriesOnTrack: true, caloriesEstimated: 2200 },
      { id: '2', dateIso: '2026-12-03', proteinGrams: 135, caloriesOnTrack: true, caloriesEstimated: 2200 },
      { id: '3', dateIso: '2026-12-05', proteinGrams: 140, caloriesOnTrack: true, caloriesEstimated: 2200 },
      { id: '4', dateIso: '2026-12-07', proteinGrams: 125, caloriesOnTrack: true, caloriesEstimated: 2200 },
      { id: '5', dateIso: '2026-12-09', proteinGrams: 130, caloriesOnTrack: true, caloriesEstimated: 2200 },
    ];
    const weights = [
      { id: '1', dateIso: '2026-12-01', weightKg: 74.2 },
      { id: '2', dateIso: '2026-12-04', weightKg: 74.1 },
      { id: '3', dateIso: '2026-12-07', weightKg: 74.0 },
      { id: '4', dateIso: '2026-12-10', weightKg: 74.0 },
    ];
    const cal = computeMetabolicCalibration({
      proteinLogs: logs,
      bodyWeights: weights,
      targetCalories: 2200,
      goal: 'recomp',
      asOfDateIso: '2026-12-10',
    });
    expect(cal.status).toBe('on_track');
    expect(cal.estimatedTdee).toBeGreaterThan(2000);
  });

  it('computes 72h muscle recovery heatmap & 2-on/1-off rest recommendation', () => {
    const s1: WorkoutSession = {
      id: 's1',
      dateIso: '2026-12-08',
      startedAt: '2026-12-08T18:00:00Z',
      completedAt: '2026-12-08T19:00:00Z',
      dayType: 'upper_a',
      totalVolumeKg: 1000,
      exercises: [
        {
          slotId: 'ua_back_1',
          exerciseId: 'lat_pulldown',
          trackingType: 'weight_reps',
          sets: [{ setNumber: 1, weightKg: 45, reps: 10, rpe: 8, completed: true }],
        },
        {
          slotId: 'ua_core',
          exerciseId: 'dead_bug',
          trackingType: 'bodyweight_reps',
          sets: [{ setNumber: 1, reps: 12, rpe: 7, completed: true }],
        },
      ],
    };
    const s2: WorkoutSession = {
      ...s1,
      id: 's2',
      dateIso: '2026-12-09',
      completedAt: '2026-12-09T19:00:00Z',
      dayType: 'lower_a',
    };

    const brk = analyzeBreakStatus([s2, s1], '2026-12-10', 4);
    expect(brk.status).toBe('rest_recommended');

    const rec = computeMuscleRecoveryAndBalance(
      [s2, s1],
      EXERCISES,
      '2026-12-10T10:00:00Z',
    );
    expect(rec.regionStatus.lats.state).toBe('fatigued');
    expect(rec.regionStatus.quads.state).toBe('fresh');
    expect(rec.coreSets7d).toBe(2);
  });

  it('cascades weight updates from an uncompleted set to subsequent matching/zero sets only', () => {
    const initialSets = [
      { setNumber: 1, weightKg: 0, reps: 10, rpe: 8, completed: false },
      { setNumber: 2, weightKg: 0, reps: 10, rpe: 8, completed: false },
      { setNumber: 3, weightKg: 0, reps: 10, rpe: 8, completed: false },
      { setNumber: 4, weightKg: 0, reps: 10, rpe: 8, completed: false },
    ];
    const step1 = applySetUpdateWithCascade(initialSets, 0, { weightKg: 40 });
    expect(step1.map((s) => s.weightKg)).toEqual([40, 40, 40, 40]);

    const withDoneAndCustom = [
      { ...step1[0], completed: true },
      step1[1],
      step1[2],
      { ...step1[3], weightKg: 50 },
    ];
    const step2 = applySetUpdateWithCascade(withDoneAndCustom, 1, {
      weightKg: 45,
    });
    expect(step2.map((s) => s.weightKg)).toEqual([40, 45, 45, 50]);
  });
});

describe('Gemini Vision Meal Pipeline (Latency, Config & Fallbacks)', () => {
  it('builds fast non-thinking payloads for 2.5/3 flash and plain payload for 2.0/fallback', () => {
    const body25 = buildVisionRequestBody('gemini-2.5-flash', 'prompt', 'abc', true) as {
      generationConfig: Record<string, unknown>;
    };
    expect(body25.generationConfig.mediaResolution).toBe('MEDIA_RESOLUTION_MEDIUM');
    expect(body25.generationConfig.thinkingConfig).toEqual({ thinkingBudget: 0 });
    expect(body25.generationConfig.maxOutputTokens).toBe(700);

    const body3 = buildVisionRequestBody('gemini-3-flash-preview', 'prompt', 'abc', true) as {
      generationConfig: Record<string, unknown>;
    };
    expect(body3.generationConfig.thinkingConfig).toEqual({ thinkingLevel: 'minimal' });

    const body20 = buildVisionRequestBody('gemini-2.0-flash', 'prompt', 'abc', true) as {
      generationConfig: Record<string, unknown>;
    };
    expect(body20.generationConfig.thinkingConfig).toBeUndefined();

    const bodyPlain = buildVisionRequestBody('gemini-2.5-flash', 'prompt', 'abc', false) as {
      generationConfig: Record<string, unknown>;
    };
    expect(bodyPlain.generationConfig.thinkingConfig).toBeUndefined();
    expect(bodyPlain.generationConfig.mediaResolution).toBeUndefined();
  });

  it('parses fenced or surrounding-text JSON safely and rejects empty items', () => {
    const res = parseVisionResponseJson(
      'Here is JSON:\n```json\n{"mealTitle":"كشري","items":[{"name":"كشري","portion":"طبق","calories":620,"proteinG":18,"carbsG":105,"fatG":14}],"tip":"خلي بالك من الصلصة"}\n```',
      'data:image/jpeg;base64,abc',
    );
    expect(res.mealTitle).toBe('كشري');
    expect(res.totalCalories).toBe(620);
    expect(res.totalProteinG).toBe(18);
    expect(() => parseVisionResponseJson('{"items":[]}', 'data:x')).toThrow(
      'NO_FOOD_DETECTED',
    );
  });

  it('skips upfront /models roundtrip on happy path, caches model, and falls back on 400/404', async () => {
    clearVisionModelCache();
    const origFetch = globalThis.fetch;
    const calls: string[] = [];
    const sampleJson = JSON.stringify({
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  mealTitle: 'Grilled Chicken',
                  items: [
                    { name: 'Chicken', portion: '150g', calories: 250, proteinG: 42, carbsG: 0, fatG: 8 },
                  ],
                  tip: 'Great protein',
                }),
              },
            ],
          },
        },
      ],
    });

    try {
      // 1) Happy path: direct generateContent without GET /models
      globalThis.fetch = (async (url: string | URL | Request) => {
        calls.push(String(url));
        return new Response(sampleJson, { status: 200 });
      }) as typeof fetch;

      const resized = {
        base64: 'AAAA',
        dataUrl: 'data:image/jpeg;base64,AAAA',
        mimeType: 'image/jpeg',
      };
      const out1 = await analyzeMealImageWithGemini(resized, 'test-key-1', 'en');
      expect(out1.totalCalories).toBe(250);
      expect(calls.length).toBe(1);
      expect(calls[0]).toContain('gemini-2.5-flash:generateContent');

      // 2) 400 Unknown thinkingConfig retries same model cleanly without speed flags
      clearVisionModelCache();
      const calls400: string[] = [];
      let count400 = 0;
      globalThis.fetch = (async (url: string | URL | Request) => {
        calls400.push(String(url));
        count400++;
        if (count400 === 1) {
          return new Response(
            JSON.stringify({ error: { message: 'Unknown name "thinkingConfig"' } }),
            { status: 400 },
          );
        }
        return new Response(sampleJson, { status: 200 });
      }) as typeof fetch;

      const out2 = await analyzeMealImageWithGemini(resized, 'test-key-2', 'en');
      expect(out2.totalCalories).toBe(250);
      expect(calls400.length).toBe(2);

      // 3) Pre-aborted signal throws ABORTED immediately with 0 network calls
      const ac = new AbortController();
      ac.abort();
      await expect(
        analyzeMealImageWithGemini(resized, 'test-key-1', 'en', undefined, {
          signal: ac.signal,
        }),
      ).rejects.toThrow('ABORTED');
    } finally {
      globalThis.fetch = origFetch;
      clearVisionModelCache();
    }
  });
});
