import { DEFAULT_GYM_PROFILE, DEFAULT_LADDERS } from '../data/program';
import type {
  BackupPayload,
  BodyWeightLog,
  GymProfile,
  LadderState,
  ProteinLog,
  UserProfile,
  WorkoutSession,
} from '../domain/types';
import { db } from './database';

export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) {
    return false;
  }
  try {
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function loadAppState(): Promise<{
  profile: UserProfile | null;
  gym: GymProfile;
  ladders: LadderState;
  sessions: WorkoutSession[];
  bodyWeights: BodyWeightLog[];
  proteinLogs: ProteinLog[];
}> {
  const [profile, gym, ladderDoc, sessions, bodyWeights, proteinLogs] =
    await Promise.all([
      db.profile.get('primary'),
      db.gym.get('default'),
      db.ladders.get('primary'),
      db.sessions.orderBy('completedAt').reverse().toArray(),
      db.bodyWeights.orderBy('dateIso').toArray(),
      db.proteinLogs.orderBy('dateIso').toArray(),
    ]);

  let resolvedGym: GymProfile =
    gym ?? { ...DEFAULT_GYM_PROFILE, updatedAt: new Date().toISOString() };

  // Upgrade legacy v0.3/v1.0 gym profiles so FITGYM machines & alternatives are available
  if (gym && (gym.gymProfileVersion ?? 0) < (DEFAULT_GYM_PROFILE.gymProfileVersion ?? 2)) {
    const mergedEquipment = Array.from(
      new Set([...DEFAULT_GYM_PROFILE.equipment, ...gym.equipment]),
    );
    resolvedGym = {
      ...gym,
      equipment: mergedEquipment,
      gymProfileVersion: DEFAULT_GYM_PROFILE.gymProfileVersion ?? 2,
      updatedAt: new Date().toISOString(),
    };
    await saveGymRecord(resolvedGym);
  }

  return {
    profile: profile ?? null,
    gym: resolvedGym,
    ladders: ladderDoc?.state ?? { ...DEFAULT_LADDERS },
    sessions,
    bodyWeights,
    proteinLogs,
  };
}

export async function saveProfileRecord(profile: UserProfile): Promise<void> {
  await db.profile.put({ ...profile, id: 'primary' });
}

export async function saveGymRecord(gym: GymProfile): Promise<void> {
  await db.gym.put({ ...gym, id: 'default' });
}

export async function saveLaddersRecord(ladders: LadderState): Promise<void> {
  await db.ladders.put({ id: 'primary', state: ladders });
}

export async function saveSessionRecord(session: WorkoutSession): Promise<void> {
  await db.sessions.put(session);
}

export async function upsertBodyWeightRecord(
  log: BodyWeightLog,
): Promise<void> {
  await db.bodyWeights.put(log);
}

export async function upsertProteinRecord(log: ProteinLog): Promise<void> {
  await db.proteinLogs.put(log);
}

export async function exportBackupJson(): Promise<string> {
  const state = await loadAppState();
  const payload: BackupPayload = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    profile: state.profile,
    gym: state.gym,
    ladders: state.ladders,
    sessions: state.sessions,
    bodyWeights: state.bodyWeights,
    proteinLogs: state.proteinLogs,
  };
  return JSON.stringify(payload, null, 2);
}

function isValidBackupPayload(data: unknown): data is BackupPayload {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Record<string, unknown>;
  if (candidate.schemaVersion !== 1) return false;
  if (!Array.isArray(candidate.sessions)) return false;
  if (!Array.isArray(candidate.bodyWeights)) return false;
  if (!Array.isArray(candidate.proteinLogs)) return false;
  if (!candidate.ladders || typeof candidate.ladders !== 'object') return false;
  return true;
}

export async function importBackupJson(jsonText: string): Promise<void> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('INVALID_JSON');
  }

  if (!isValidBackupPayload(parsed)) {
    throw new Error('INVALID_SCHEMA');
  }

  await db.transaction(
    'rw',
    [db.profile, db.gym, db.ladders, db.sessions, db.bodyWeights, db.proteinLogs],
    async () => {
      await Promise.all([
        db.profile.clear(),
        db.gym.clear(),
        db.ladders.clear(),
        db.sessions.clear(),
        db.bodyWeights.clear(),
        db.proteinLogs.clear(),
      ]);

      if (parsed.profile) {
        await db.profile.put({ ...parsed.profile, id: 'primary' });
      }
      if (parsed.gym) {
        await db.gym.put({ ...parsed.gym, id: 'default' });
      }
      await db.ladders.put({ id: 'primary', state: parsed.ladders });
      if (parsed.sessions.length > 0) {
        await db.sessions.bulkPut(parsed.sessions);
      }
      if (parsed.bodyWeights.length > 0) {
        await db.bodyWeights.bulkPut(parsed.bodyWeights);
      }
      if (parsed.proteinLogs.length > 0) {
        await db.proteinLogs.bulkPut(parsed.proteinLogs);
      }
    },
  );
}

export async function clearAllAppData(): Promise<void> {
  await db.transaction(
    'rw',
    [db.profile, db.gym, db.ladders, db.sessions, db.bodyWeights, db.proteinLogs],
    async () => {
      await Promise.all([
        db.profile.clear(),
        db.gym.clear(),
        db.ladders.clear(),
        db.sessions.clear(),
        db.bodyWeights.clear(),
        db.proteinLogs.clear(),
      ]);
    },
  );
}
