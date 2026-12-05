import type {
  BodyWeightLog,
  GymProfile,
  LadderState,
  ProteinLog,
  UserProfile,
  WorkoutSession,
} from '../domain/types';
import { DEFAULT_GYM_PROFILE } from './program';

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
    nextDayType: 'push',
    phase: 'foundation',
    createdAt: now,
    updatedAt: now,
  };

  const gym: GymProfile = {
    ...DEFAULT_GYM_PROFILE,
    id: 'demo',
    updatedAt: now,
  };

  const ladders: LadderState = {
    pullup: 1,
    dip: 1,
    pushup: 1,
    legs: 1,
    core_stability: 1,
    core_flexion: 1,
    core_antirotation: 0,
  };

  const sessions: WorkoutSession[] = [
    {
      id: 'demo_s6',
      dateIso: daysAgoIso(2),
      startedAt: `${daysAgoIso(2)}T18:00:00Z`,
      completedAt: `${daysAgoIso(2)}T19:02:00Z`,
      dayType: 'legs',
      readinessScore: 4,
      totalVolumeKg: 2140,
      exercises: [
        {
          slotId: 'legs_primary',
          exerciseId: 'leg_press',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 60, reps: 12, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 60, reps: 12, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 60, reps: 12, rpe: 8, completed: true },
          ],
        },
        {
          slotId: 'legs_hinge',
          exerciseId: 'dumbbell_rdl',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 14, reps: 10, rpe: 7, completed: true },
            { setNumber: 2, weightKg: 14, reps: 10, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 14, reps: 10, rpe: 8, completed: true },
          ],
        },
      ],
    },
    {
      id: 'demo_s5',
      dateIso: daysAgoIso(4),
      startedAt: `${daysAgoIso(4)}T18:10:00Z`,
      completedAt: `${daysAgoIso(4)}T19:08:00Z`,
      dayType: 'pull',
      readinessScore: 4,
      totalVolumeKg: 1680,
      exercises: [
        {
          slotId: 'pull_primary',
          exerciseId: 'lat_pulldown',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 40, reps: 12, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 40, reps: 12, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 40, reps: 12, rpe: 8, completed: true },
          ],
        },
        {
          slotId: 'pull_biceps',
          exerciseId: 'biceps_curl',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 10, reps: 12, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 10, reps: 12, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 10, reps: 11, rpe: 9, completed: true },
          ],
        },
      ],
    },
    {
      id: 'demo_s4',
      dateIso: daysAgoIso(6),
      startedAt: `${daysAgoIso(6)}T17:45:00Z`,
      completedAt: `${daysAgoIso(6)}T18:45:00Z`,
      dayType: 'push',
      readinessScore: 5,
      totalVolumeKg: 1450,
      exercises: [
        {
          slotId: 'push_primary',
          exerciseId: 'chest_press_machine',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 15, reps: 12, rpe: 7, completed: true },
            { setNumber: 2, weightKg: 15, reps: 12, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 15, reps: 12, rpe: 8, completed: true },
          ],
        },
        {
          slotId: 'push_core_1',
          exerciseId: 'plank',
          trackingType: 'time',
          sets: [
            { setNumber: 1, seconds: 35, rpe: 8, completed: true },
            { setNumber: 2, seconds: 35, rpe: 8, completed: true },
            { setNumber: 3, seconds: 32, rpe: 8, completed: true },
          ],
        },
      ],
    },
    {
      id: 'demo_s3',
      dateIso: daysAgoIso(9),
      startedAt: `${daysAgoIso(9)}T18:00:00Z`,
      completedAt: `${daysAgoIso(9)}T18:55:00Z`,
      dayType: 'legs',
      readinessScore: 4,
      totalVolumeKg: 1920,
      exercises: [
        {
          slotId: 'legs_primary',
          exerciseId: 'leg_press',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 55, reps: 12, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 55, reps: 12, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 55, reps: 11, rpe: 8, completed: true },
          ],
        },
      ],
    },
    {
      id: 'demo_s2',
      dateIso: daysAgoIso(11),
      startedAt: `${daysAgoIso(11)}T18:00:00Z`,
      completedAt: `${daysAgoIso(11)}T18:58:00Z`,
      dayType: 'pull',
      readinessScore: 3,
      totalVolumeKg: 1510,
      exercises: [
        {
          slotId: 'pull_primary',
          exerciseId: 'lat_pulldown',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 40, reps: 10, rpe: 8, completed: true },
            { setNumber: 2, weightKg: 40, reps: 10, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 40, reps: 9, rpe: 8, completed: true },
          ],
        },
      ],
    },
    {
      id: 'demo_s1',
      dateIso: daysAgoIso(13),
      startedAt: `${daysAgoIso(13)}T18:00:00Z`,
      completedAt: `${daysAgoIso(13)}T18:52:00Z`,
      dayType: 'push',
      readinessScore: 4,
      totalVolumeKg: 1290,
      exercises: [
        {
          slotId: 'push_primary',
          exerciseId: 'chest_press_machine',
          trackingType: 'weight_reps',
          sets: [
            { setNumber: 1, weightKg: 15, reps: 10, rpe: 7, completed: true },
            { setNumber: 2, weightKg: 15, reps: 10, rpe: 8, completed: true },
            { setNumber: 3, weightKg: 15, reps: 9, rpe: 8, completed: true },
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
