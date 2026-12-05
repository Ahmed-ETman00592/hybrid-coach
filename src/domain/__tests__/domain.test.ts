import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../../data/exercises';
import {
  DEFAULT_GYM_PROFILE,
  DEFAULT_LADDERS,
  PPL_SLOTS,
} from '../../data/program';
import {
  analyzeBreakStatus,
  applyReadinessAdjustment,
  computeSessionVolumeKg,
  estimateWorkoutDuration,
  evaluateDoubleProgression,
  evaluateLadderProgression,
  generateWorkoutPlan,
  getNextDayType,
  getSwapAlternatives,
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
    // 10*75 + 6.25*178 - 5*22 + 5 = 750 + 1112.5 - 110 + 5 = 1757.5 -> 1758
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

  it('computes 7-day rolling weight average ignoring missing days and out-of-window entries', () => {
    const logs: BodyWeightLog[] = [
      { id: '1', dateIso: '2026-11-20', weightKg: 82.0 }, // outside 7d window
      { id: '2', dateIso: '2026-11-29', weightKg: 76.2 }, // included (day -6)
      { id: '3', dateIso: '2026-12-01', weightKg: 75.8 }, // included
      { id: '4', dateIso: '2026-12-03', weightKg: 75.4 }, // included
      { id: '5', dateIso: '2026-12-05', weightKg: 75.0 }, // included (asOf)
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

describe('Coach Cycle & Equipment Filtering', () => {
  it('rotates Push -> Pull -> Legs -> Push cleanly', () => {
    expect(getNextDayType('push')).toBe('pull');
    expect(getNextDayType('pull')).toBe('legs');
    expect(getNextDayType('legs')).toBe('push');
  });

  it('falls back to bodyweight alternatives when gym only has bodyweight', () => {
    const bwOnlyGym: GymProfile = {
      ...DEFAULT_GYM_PROFILE,
      equipment: ['bodyweight'],
    };
    const pushPrimary = PPL_SLOTS.find((s) => s.id === 'push_primary')!;
    const selected = selectExerciseForSlot(
      pushPrimary,
      bwOnlyGym,
      DEFAULT_LADDERS,
      EXERCISES,
    );
    expect(selected.equipment).toEqual(['bodyweight']);
  });

  it('returns only available same-pattern alternatives on 1-tap swap', () => {
    const chestMachine = EXERCISES.find((e) => e.id === 'chest_press_machine')!;
    const alts = getSwapAlternatives(chestMachine, DEFAULT_GYM_PROFILE, EXERCISES);
    expect(alts.length).toBeGreaterThan(0);
    expect(alts.every((a) => a.pattern === 'horizontal_push')).toBe(true);
    expect(alts.some((a) => a.id === 'chest_press_machine')).toBe(false);
  });
});

describe('Double Progression & Ladder Engine', () => {
  const latPulldown = EXERCISES.find((e) => e.id === 'lat_pulldown')!;

  it('recommends increasing weight when all sets hit top rep at RPE <= 8', () => {
    const log: ExerciseLog = {
      slotId: 'pull_primary',
      exerciseId: 'lat_pulldown',
      trackingType: 'weight_reps',
      sets: [
        { setNumber: 1, weightKg: 40, reps: 12, rpe: 8, completed: true },
        { setNumber: 2, weightKg: 40, reps: 12, rpe: 8, completed: true },
        { setNumber: 3, weightKg: 40, reps: 12, rpe: 8, completed: true },
      ],
    };

    const rec = evaluateDoubleProgression(latPulldown, [log], DEFAULT_GYM_PROFILE);
    expect(rec.action).toBe('increase_weight');
    expect(rec.deltaKg).toBe(2.5);
    expect(rec.suggestedWeightKg).toBe(42.5);
  });

  it('holds weight when reps hit top end but RPE > 8', () => {
    const log: ExerciseLog = {
      slotId: 'pull_primary',
      exerciseId: 'lat_pulldown',
      trackingType: 'weight_reps',
      sets: [
        { setNumber: 1, weightKg: 40, reps: 12, rpe: 9, completed: true },
        { setNumber: 2, weightKg: 40, reps: 12, rpe: 9, completed: true },
        { setNumber: 3, weightKg: 40, reps: 12, rpe: 10, completed: true },
      ],
    };

    const rec = evaluateDoubleProgression(latPulldown, [log], DEFAULT_GYM_PROFILE);
    expect(rec.action).toBe('hold_and_add_rep');
    expect(rec.suggestedWeightKg).toBe(40);
  });

  it('triggers deload after 2 consecutive sessions missing minimum reps', () => {
    const failedSession: ExerciseLog = {
      slotId: 'pull_primary',
      exerciseId: 'lat_pulldown',
      trackingType: 'weight_reps',
      sets: [
        { setNumber: 1, weightKg: 50, reps: 6, rpe: 9, completed: true },
        { setNumber: 2, weightKg: 50, reps: 5, rpe: 9, completed: true },
        { setNumber: 3, weightKg: 50, reps: 5, rpe: 10, completed: true },
      ],
    };

    const rec = evaluateDoubleProgression(
      latPulldown,
      [failedSession, failedSession],
      DEFAULT_GYM_PROFILE,
    );
    expect(rec.action).toBe('deload_weight');
    expect(rec.suggestedWeightKg).toBe(45);
  });

  it('flags pain caution immediately over progression', () => {
    const painLog: ExerciseLog = {
      slotId: 'pull_primary',
      exerciseId: 'lat_pulldown',
      trackingType: 'weight_reps',
      painJoint: 'shoulder',
      sets: [
        { setNumber: 1, weightKg: 40, reps: 12, rpe: 7, completed: true },
      ],
    };

    const rec = evaluateDoubleProgression(latPulldown, [painLog], DEFAULT_GYM_PROFILE);
    expect(rec.action).toBe('pain_caution');
  });

  it('graduates time-based and rep-based ladders properly and respects max level', () => {
    const deadHang = EXERCISES.find((e) => e.id === 'dead_hang')!;
    const hitTimeLog: ExerciseLog = {
      slotId: 'pull_skill',
      exerciseId: 'dead_hang',
      trackingType: 'time',
      sets: [
        { setNumber: 1, seconds: 30, rpe: 7, completed: true },
        { setNumber: 2, seconds: 32, rpe: 8, completed: true },
        { setNumber: 3, seconds: 30, rpe: 8, completed: true },
      ],
    };

    const levelUp = evaluateLadderProgression(deadHang, hitTimeLog, 4);
    expect(levelUp.action).toBe('level_up');
    expect(levelUp.nextLadderLevel).toBe(1);

    const fullHollow = EXERCISES.find((e) => e.id === 'full_hollow_hold')!;
    const maxLog: ExerciseLog = {
      slotId: 'push_core_1',
      exerciseId: 'full_hollow_hold',
      trackingType: 'time',
      sets: [
        { setNumber: 1, seconds: 40, rpe: 7, completed: true },
      ],
    };
    const atMax = evaluateLadderProgression(fullHollow, maxLog, 3);
    expect(atMax.action).toBe('keep_building');
  });

  it('reduces sets and caps RPE when readiness score <= 2', () => {
    expect(applyReadinessAdjustment(3, 2)).toEqual({ targetSets: 2, maxRpe: 7 });
    expect(applyReadinessAdjustment(3, 4)).toEqual({ targetSets: 3, maxRpe: 9 });
  });

  it('generates full Push workout including core track and computes volume', () => {
    const prevSession: WorkoutSession = {
      id: 's1',
      dateIso: '2026-12-03',
      startedAt: '2026-12-03T18:00:00Z',
      completedAt: '2026-12-03T19:00:00Z',
      dayType: 'push',
      totalVolumeKg: 900,
      exercises: [
        {
          slotId: 'push_primary',
          exerciseId: 'chest_press_machine',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 15, reps: 12, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 15, reps: 12, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 15, reps: 12, rpe: 8, completed: true },
          ],
        },
      ],
    };

    const plan = generateWorkoutPlan({
      dayType: 'push',
      slots: PPL_SLOTS,
      gym: DEFAULT_GYM_PROFILE,
      ladders: DEFAULT_LADDERS,
      exercises: EXERCISES,
      sessions: [prevSession],
      readinessScore: 4,
    });

    expect(plan.length).toBe(7);
    expect(plan.filter((p) => p.slot.block === 'core').length).toBe(2);
    expect(plan[0].recommendation.action).toBe('increase_weight');
    expect(plan[0].prefillSets[0].weightKg).toBe(20); // +5kg machine increment

    const vol = computeSessionVolumeKg(prevSession.exercises, 75);
    expect(vol).toBe(540);
  });

  it('rehydrates stale exercise objects missing v0.2 visual metadata', () => {
    const stale = { id: 'chest_press_machine', name: { ar: 'old', en: 'old' } } as unknown as (typeof EXERCISES)[number];
    const hydrated = rehydrateExercise(stale, EXERCISES);
    expect(hydrated.images).toEqual([
      './exercises/chest_press_machine/0.jpg',
      './exercises/chest_press_machine/1.jpg',
    ]);
    expect(hydrated.muscleRegions.length).toBeGreaterThan(0);
  });

  it('blocks weight progression when form quality is okay and deloads 10% on shaky form', () => {
    const okayLog: ExerciseLog = {
      slotId: 'pull_primary',
      exerciseId: 'lat_pulldown',
      trackingType: 'weight_reps',
      formQuality: 'okay',
      sets: [
        { setNumber: 1, weightKg: 40, reps: 12, rpe: 7, completed: true },
        { setNumber: 2, weightKg: 40, reps: 12, rpe: 7, completed: true },
        { setNumber: 3, weightKg: 40, reps: 12, rpe: 7, completed: true },
      ],
    };

    const okayRec = evaluateDoubleProgression(latPulldown, [okayLog], DEFAULT_GYM_PROFILE);
    expect(okayRec.action).toBe('hold_for_form');
    expect(okayRec.suggestedWeightKg).toBe(40);

    const shakyLog: ExerciseLog = {
      ...okayLog,
      formQuality: 'shaky',
    };
    const shakyRec = evaluateDoubleProgression(latPulldown, [shakyLog], DEFAULT_GYM_PROFILE);
    expect(shakyRec.action).toBe('deload_for_form');
    expect(shakyRec.suggestedWeightKg).toBe(35); // 40 * 0.9 = 36 -> nearest 2.5 step = 35
  });

  it('blocks ladder level-up when form quality is okay or shaky', () => {
    const deadHang = EXERCISES.find((e) => e.id === 'dead_hang')!;
    const log: ExerciseLog = {
      slotId: 'pull_skill',
      exerciseId: 'dead_hang',
      trackingType: 'time',
      formQuality: 'okay',
      sets: [
        { setNumber: 1, seconds: 35, rpe: 7, completed: true },
        { setNumber: 2, seconds: 35, rpe: 7, completed: true },
      ],
    };

    const rec = evaluateLadderProgression(deadHang, log, 4);
    expect(rec.action).toBe('hold_for_form');
    expect(rec.nextLadderLevel).toBeUndefined();
  });
});

describe('Duration Estimator & Break / Vacation Analysis', () => {
  it('estimates longer ranges as gym crowd increases and shrinks remaining time as sets complete', () => {
    const plan = generateWorkoutPlan({
      dayType: 'push',
      slots: PPL_SLOTS,
      gym: DEFAULT_GYM_PROFILE,
      ladders: DEFAULT_LADDERS,
      exercises: EXERCISES,
      sessions: [],
      readinessScore: 4,
    });

    const quiet = estimateWorkoutDuration(plan, 'quiet');
    const moderate = estimateWorkoutDuration(plan, 'moderate');
    const busy = estimateWorkoutDuration(plan, 'busy');

    expect(quiet.minMinutes).toBeGreaterThanOrEqual(30);
    expect(moderate.maxMinutes).toBeGreaterThan(quiet.maxMinutes);
    expect(busy.maxMinutes).toBeGreaterThan(moderate.maxMinutes);
    expect(busy.isBusyTip).toBe(true);

    // Mark first 3 exercises completed
    const partiallyDone = plan.map((item, idx) =>
      idx < 3
        ? {
            ...item,
            prefillSets: item.prefillSets.map((s) => ({
              ...s,
              completed: true,
            })),
          }
        : item,
    );
    const remaining = estimateWorkoutDuration(partiallyDone, 'moderate', {
      includeWarmup: false,
      onlyUncompleted: true,
    });
    expect(remaining.maxMinutes).toBeLessThan(moderate.minMinutes);
  });

  it('detects trained_today, rest_recommended, medium_ramp_in, long_reentry, and vacation cleanly', () => {
    const mkSession = (dateIso: string): WorkoutSession => ({
      id: dateIso,
      dateIso,
      startedAt: `${dateIso}T18:00:00Z`,
      completedAt: `${dateIso}T19:00:00Z`,
      dayType: 'push',
      totalVolumeKg: 1000,
      exercises: [],
    });

    expect(
      analyzeBreakStatus([mkSession('2026-12-05')], '2026-12-05', 4).status,
    ).toBe('trained_today');

    expect(
      analyzeBreakStatus(
        [
          mkSession('2026-12-04'),
          mkSession('2026-12-03'),
          mkSession('2026-12-02'),
        ],
        '2026-12-05',
        4,
      ).status,
    ).toBe('rest_recommended');

    const med = analyzeBreakStatus([mkSession('2026-11-26')], '2026-12-05', 4);
    expect(med.status).toBe('medium_ramp_in');
    expect(med.loadFactor).toBe(0.9);
    expect(med.setReduction).toBe(1);
    expect(med.maxRpeCap).toBe(7);

    const long = analyzeBreakStatus([mkSession('2026-11-15')], '2026-12-05', 4);
    expect(long.status).toBe('long_reentry');
    expect(long.loadFactor).toBe(0.85);
    expect(long.setReduction).toBe(1);

    const vac = analyzeBreakStatus([], '2026-12-05', 4, {
      active: true,
      startedAtIso: '2026-12-03',
      reason: 'exams',
    });
    expect(vac.status).toBe('on_vacation');
  });

  it('applies breakAnalysis loadFactor and setReduction in generateWorkoutPlan', () => {
    const prevSession: WorkoutSession = {
      id: 's_prev',
      dateIso: '2026-11-25',
      startedAt: '2026-11-25T18:00:00Z',
      completedAt: '2026-11-25T19:00:00Z',
      dayType: 'pull',
      totalVolumeKg: 1200,
      exercises: [
        {
          slotId: 'pull_primary',
          exerciseId: 'lat_pulldown',
          trackingType: 'weight_reps',
          formQuality: 'clean',
          sets: [
            { setNumber: 1, weightKg: 40, reps: 10, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 40, reps: 10, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 40, reps: 10, rpe: 8, completed: true },
          ],
        },
      ],
    };

    const brk = analyzeBreakStatus([prevSession], '2026-12-05', 4); // 10 days -> medium_ramp_in
    const plan = generateWorkoutPlan({
      dayType: 'pull',
      slots: PPL_SLOTS,
      gym: DEFAULT_GYM_PROFILE,
      ladders: DEFAULT_LADDERS,
      exercises: EXERCISES,
      sessions: [prevSession],
      readinessScore: 4,
      breakAnalysis: brk,
    });

    // 3 base sets - 1 setReduction = 2 sets; 40kg * 0.9 = 36 -> nearest 2.5 cable step = 35kg
    expect(plan[0].targetSets).toBe(2);
    expect(plan[0].maxRpe).toBe(7);
    expect(plan[0].prefillSets[0].weightKg).toBe(35);
  });
});

describe('Exercise Catalog Metadata Integrity', () => {
  it('ensures every exercise has complete visual, muscle, tempo, and breathing metadata', () => {
    expect(EXERCISES.length).toBeGreaterThanOrEqual(40);

    for (const ex of EXERCISES) {
      expect(ex.images.length).toBe(2);
      expect(ex.muscleRegions.length).toBeGreaterThanOrEqual(1);
      expect(ex.tempo.ar.trim().length).toBeGreaterThan(3);
      expect(ex.tempo.en.trim().length).toBeGreaterThan(3);
      expect(ex.breathing.ar.trim().length).toBeGreaterThan(3);
      expect(ex.breathing.en.trim().length).toBeGreaterThan(3);
    }
  });
});
