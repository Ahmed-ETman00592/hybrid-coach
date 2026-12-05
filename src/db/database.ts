import Dexie, { type Table } from 'dexie';
import type {
  BodyWeightLog,
  GymProfile,
  LadderState,
  ProteinLog,
  UserProfile,
  WorkoutSession,
} from '../domain/types';

export interface StoredLadderDoc {
  id: string;
  state: LadderState;
}

export class HybridCoachDB extends Dexie {
  profile!: Table<UserProfile, string>;
  gym!: Table<GymProfile, string>;
  ladders!: Table<StoredLadderDoc, string>;
  sessions!: Table<WorkoutSession, string>;
  bodyWeights!: Table<BodyWeightLog, string>;
  proteinLogs!: Table<ProteinLog, string>;

  constructor() {
    super('hybrid_coach_v1');
    this.version(1).stores({
      profile: 'id',
      gym: 'id',
      ladders: 'id',
      sessions: 'id, dateIso, completedAt, dayType',
      bodyWeights: 'id, dateIso',
      proteinLogs: 'id, dateIso',
    });
  }
}

export const db = new HybridCoachDB();
