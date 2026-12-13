import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../../data/exercises';
import {
  DAY_CARDIO_FINISHER,
  DAY_RAMP_WARMUP,
  DAY_STRETCHES,
} from '../../data/mobility';
import {
  DEFAULT_GYM_PROFILE,
  DEFAULT_LADDERS,
  PROGRAM_SLOTS,
} from '../../data/program';
import {
  analyzeBreakStatus,
  applyReadinessAdjustment,
  computeExerciseProgress,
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
  calculateBmr,
  calculateEstimated1RM,
  calculateNutritionTargets,
  calculateSevenDayAverage,
  calculateTdee,
} from '../nutrition';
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

    expect(ua.length).toBe(8);
    expect(la.length).toBe(7);
    expect(ub.length).toBe(8);
    expect(lb.length).toBe(7);

    const sumSets = (plan: typeof ua) =>
      plan.reduce((acc, item) => acc + item.targetSets, 0);
    expect(sumSets(ua)).toBe(25);
    expect(sumSets(la)).toBe(22);
    expect(sumSets(ub)).toBe(24);
    expect(sumSets(lb)).toBe(23);

    expect(ua[0].exercise.id).toBe('chest_press_machine');
    expect(la[0].exercise.id).toBe('leg_press');
    expect(ub[0].exercise.id).toBe('hammer_incline_press');
    expect(lb[0].exercise.id).toBe('dumbbell_rdl');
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

    expect(plan.length).toBe(8);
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
    expect(EXERCISES.length).toBe(56);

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
  });
});
