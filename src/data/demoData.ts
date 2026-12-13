import type {
  BodyWeightLog,
  GymProfile,
  LadderState,
  ProteinLog,
  UserProfile,
  WorkoutSession,
} from '../domain/types';
import { DEFAULT_GYM_PROFILE, DEFAULT_LADDERS } from './program';

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDemoState(): {
  profile: UserProfile;
  gym: GymProfile;
  ladders: LadderState;
  sessions: WorkoutSession[];
  bodyWeights: BodyWeightLog[];
  proteinLogs: ProteinLog[];
} {
  const now = new Date().toISOString();
  const profile: UserProfile = {
    id: 'demo',
    name: 'Ahmed (Demo)',
    language: 'ar',
    sex: 'male',
    age: 22,
    heightCm: 176,
    weightKg: 73.6,
    goal: 'recomp',
    activityLevel: 'moderate',
    daysPerWeek: 4,
    nextDayType: 'upper_a',
    phase: 'build',
    createdAt: now,
    updatedAt: now,
  };

  const gym: GymProfile = {
    ...DEFAULT_GYM_PROFILE,
    id: 'demo',
    updatedAt: now,
  };

  const ladders: LadderState = { ...DEFAULT_LADDERS };

  const sessions: WorkoutSession[] = [
    {
      id: 'demo_s6',
      dateIso: daysAgoIso(2),
      startedAt: `${daysAgoIso(2)}T18:00:00Z`,
      completedAt: `${daysAgoIso(2)}T18:54:00Z`,
      dayType: 'lower_b',
      totalVolumeKg: 4280,
      exercises: [
        {
          slotId: 'lb_hinge_1',
          exerciseId: 'dumbbell_rdl',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 18, reps: 10, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 18, reps: 10, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 18, reps: 10, rpe: 8, completed: true },
            { setNumber: 4, weightKg: 18, reps: 10, rpe: 8, completed: true },
          ],
        },
        {
          slotId: 'lb_quad_1',
          exerciseId: 'v_squat',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 70, reps: 10, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 70, reps: 10, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 70, reps: 9, rpe: 8, completed: true },
            { setNumber: 4, weightKg: 70, reps: 9, rpe: 8, completed: true },
          ],
        },
      ],
    },
    {
      id: 'demo_s5',
      dateIso: daysAgoIso(4),
      startedAt: `${daysAgoIso(4)}T18:10:00Z`,
      completedAt: `${daysAgoIso(4)}T19:05:00Z`,
      dayType: 'upper_b',
      totalVolumeKg: 3420,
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
        {
          slotId: 'ub_back_1',
          exerciseId: 't_bar_row',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 35, reps: 10, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 35, reps: 10, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 35, reps: 10, rpe: 8, completed: true },
            { setNumber: 4, weightKg: 35, reps: 9, rpe: 8, completed: true },
          ],
        },
        {
          slotId: 'ub_biceps',
          exerciseId: 'preacher_curl_machine',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 25, reps: 12, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 25, reps: 11, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 25, reps: 10, rpe: 8, completed: true },
          ],
        },
      ],
    },
    {
      id: 'demo_s4',
      dateIso: daysAgoIso(6),
      startedAt: `${daysAgoIso(6)}T17:45:00Z`,
      completedAt: `${daysAgoIso(6)}T18:38:00Z`,
      dayType: 'lower_a',
      totalVolumeKg: 5120,
      exercises: [
        {
          slotId: 'la_quad_1',
          exerciseId: 'leg_press',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 110, reps: 10, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 110, reps: 10, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 110, reps: 10, rpe: 8, completed: true },
            { setNumber: 4, weightKg: 110, reps: 10, rpe: 8, completed: true },
          ],
        },
        {
          slotId: 'la_ham_1',
          exerciseId: 'lying_leg_curl',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 35, reps: 12, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 35, reps: 11, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 35, reps: 11, rpe: 8, completed: true },
          ],
        },
        {
          slotId: 'la_quad_2',
          exerciseId: 'leg_extension',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 40, reps: 12, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 40, reps: 12, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 40, reps: 12, rpe: 8, completed: true },
          ],
        },
      ],
    },
    {
      id: 'demo_s3',
      dateIso: daysAgoIso(8),
      startedAt: `${daysAgoIso(8)}T18:00:00Z`,
      completedAt: `${daysAgoIso(8)}T18:55:00Z`,
      dayType: 'upper_a',
      totalVolumeKg: 3350,
      exercises: [
        {
          slotId: 'ua_chest_1',
          exerciseId: 'chest_press_machine',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 45, reps: 10, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 45, reps: 10, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 45, reps: 10, rpe: 8, completed: true },
            { setNumber: 4, weightKg: 45, reps: 9, rpe: 8, completed: true },
          ],
        },
        {
          slotId: 'ua_back_1',
          exerciseId: 'lat_pulldown',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 45, reps: 10, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 45, reps: 10, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 45, reps: 10, rpe: 8, completed: true },
            { setNumber: 4, weightKg: 45, reps: 10, rpe: 8, completed: true },
          ],
        },
      ],
    },
    {
      id: 'demo_s2',
      dateIso: daysAgoIso(11),
      startedAt: `${daysAgoIso(11)}T18:00:00Z`,
      completedAt: `${daysAgoIso(11)}T18:55:00Z`,
      dayType: 'upper_b',
      totalVolumeKg: 2950,
      exercises: [
        {
          slotId: 'ub_chest_1',
          exerciseId: 'hammer_incline_press',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 40, reps: 10, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 40, reps: 10, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 40, reps: 9, rpe: 8, completed: true },
            { setNumber: 4, weightKg: 40, reps: 9, rpe: 8, completed: true },
          ],
        },
        {
          slotId: 'ub_back_1',
          exerciseId: 't_bar_row',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 30, reps: 10, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 30, reps: 10, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 30, reps: 10, rpe: 8, completed: true },
            { setNumber: 4, weightKg: 30, reps: 10, rpe: 8, completed: true },
          ],
        },
      ],
    },
    {
      id: 'demo_s1',
      dateIso: daysAgoIso(13),
      startedAt: `${daysAgoIso(13)}T18:00:00Z`,
      completedAt: `${daysAgoIso(13)}T18:50:00Z`,
      dayType: 'lower_a',
      totalVolumeKg: 4320,
      exercises: [
        {
          slotId: 'la_quad_1',
          exerciseId: 'leg_press',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 100, reps: 10, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 100, reps: 10, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 100, reps: 9, rpe: 8, completed: true },
            { setNumber: 4, weightKg: 100, reps: 9, rpe: 8, completed: true },
          ],
        },
        {
          slotId: 'la_ham_1',
          exerciseId: 'lying_leg_curl',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 30, reps: 12, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 30, reps: 12, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 30, reps: 12, rpe: 8, completed: true },
          ],
        },
      ],
    },
  ];

  const bodyWeights: BodyWeightLog[] = [
    { id: daysAgoIso(6), dateIso: daysAgoIso(6), weightKg: 74.4 },
    { id: daysAgoIso(5), dateIso: daysAgoIso(5), weightKg: 74.1 },
    { id: daysAgoIso(4), dateIso: daysAgoIso(4), weightKg: 74.2 },
    { id: daysAgoIso(3), dateIso: daysAgoIso(3), weightKg: 73.9 },
    { id: daysAgoIso(2), dateIso: daysAgoIso(2), weightKg: 73.8 },
    { id: daysAgoIso(1), dateIso: daysAgoIso(1), weightKg: 73.7 },
    { id: daysAgoIso(0), dateIso: daysAgoIso(0), weightKg: 73.6 },
  ];

  const proteinLogs: ProteinLog[] = [
    {
      id: daysAgoIso(0),
      dateIso: daysAgoIso(0),
      proteinGrams: 95,
      caloriesOnTrack: true,
    },
  ];

  return { profile, gym, ladders, sessions, bodyWeights, proteinLogs };
}
