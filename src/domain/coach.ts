import { calculateEstimated1RM } from './nutrition';
import type {
  BreakAnalysis,
  CoachRecommendation,
  CrowdLevel,
  DayType,
  DurationEstimate,
  EquipmentId,
  Exercise,
  ExerciseLog,
  ExerciseProgressPoint,
  ExerciseProgressSeries,
  GymProfile,
  LadderId,
  LadderState,
  MuscleRecoveryState,
  MuscleRecoverySummary,
  MuscleRegion,
  MuscleRegionStatus,
  PlannedSlotExercise,
  ProgramSlot,
  SetLog,
  UserProfile,
  VacationState,
  WorkoutSession,
} from './types';

export function normalizeDayType(raw?: string): DayType {
  if (
    raw === 'upper_a' ||
    raw === 'lower_a' ||
    raw === 'upper_b' ||
    raw === 'lower_b'
  ) {
    return raw;
  }
  if (raw === 'legs') return 'lower_a';
  if (raw === 'pull') return 'upper_b';
  return 'upper_a';
}

export function getNextDayType(current: DayType | string): DayType {
  const norm = normalizeDayType(current);
  if (norm === 'upper_a') return 'lower_a';
  if (norm === 'lower_a') return 'upper_b';
  if (norm === 'upper_b') return 'lower_b';
  return 'upper_a';
}

export function computeRampUpSets(
  workingWeightKg: number,
  incrementKg: number,
): { pct: number; weightKg: number; reps: number }[] {
  if (!Number.isFinite(workingWeightKg) || workingWeightKg <= 0) return [];
  return [
    {
      pct: 50,
      weightKg: roundToStep(workingWeightKg * 0.5, incrementKg),
      reps: 8,
    },
    {
      pct: 75,
      weightKg: roundToStep(workingWeightKg * 0.75, incrementKg),
      reps: 4,
    },
  ];
}

export function isExerciseAvailable(
  exercise: Exercise,
  availableEquipment: EquipmentId[],
): boolean {
  const owned = new Set<EquipmentId>(['bodyweight', ...availableEquipment]);
  return exercise.equipment.every((req) => owned.has(req));
}

export function getEquipmentIncrement(
  exercise: Exercise,
  gym: GymProfile,
): number {
  if (exercise.equipment.includes('barbell')) return gym.increments.barbell;
  if (exercise.equipment.includes('dumbbells')) return gym.increments.dumbbell;
  if (exercise.equipment.includes('cable')) return gym.increments.cable;
  if (exercise.equipment.includes('machines')) return gym.increments.machine;
  return 2.5;
}

function roundToStep(value: number, step: number): number {
  if (step <= 0) return Math.round(value * 10) / 10;
  return Math.max(0, Math.round(value / step) * step);
}

export function selectExerciseForSlot(
  slot: ProgramSlot,
  gym: GymProfile,
  ladders: LadderState,
  exercises: Exercise[],
): Exercise {
  const byId = new Map(exercises.map((ex) => [ex.id, ex]));

  const preferredId = gym.preferredSlotExercises?.[slot.id];
  if (preferredId) {
    const preferred = byId.get(preferredId);
    if (preferred && isExerciseAvailable(preferred, gym.equipment)) {
      return preferred;
    }
  }

  if (slot.ladderId) {
    const targetLevel = ladders[slot.ladderId] ?? 0;
    const ladderExercises = exercises
      .filter((ex) => ex.ladderId === slot.ladderId)
      .sort((a, b) => (a.ladderLevel ?? 0) - (b.ladderLevel ?? 0));

    // Try exact level if available with current equipment
    const exact = ladderExercises.find(
      (ex) =>
        (ex.ladderLevel ?? 0) === targetLevel &&
        isExerciseAvailable(ex, gym.equipment),
    );
    if (exact) return exact;

    // Otherwise nearest available rung <= targetLevel, or lowest available rung
    const lowerOrEqual = [...ladderExercises]
      .reverse()
      .find(
        (ex) =>
          (ex.ladderLevel ?? 0) <= targetLevel &&
          isExerciseAvailable(ex, gym.equipment),
      );
    if (lowerOrEqual) return lowerOrEqual;

    const anyAvailableInLadder = ladderExercises.find((ex) =>
      isExerciseAvailable(ex, gym.equipment),
    );
    if (anyAvailableInLadder) return anyAvailableInLadder;
  }

  for (const id of slot.candidateIds) {
    const candidate = byId.get(id);
    if (candidate && isExerciseAvailable(candidate, gym.equipment)) {
      return candidate;
    }
  }

  // Fallback to same pattern bodyweight or any available same pattern
  const patternFallback = exercises.find(
    (ex) =>
      ex.pattern === slot.pattern && isExerciseAvailable(ex, gym.equipment),
  );
  if (patternFallback) return patternFallback;

  // Guaranteed fallback from candidateIds
  const first = byId.get(slot.candidateIds[0]);
  if (first) return first;
  return exercises[0];
}

export function getSwapAlternatives(
  currentExercise: Exercise,
  gym: GymProfile,
  exercises: Exercise[],
  slotCandidateIds?: string[],
): Exercise[] {
  const candidateSet = new Set(slotCandidateIds ?? []);
  return exercises.filter(
    (ex) =>
      ex.id !== currentExercise.id &&
      (ex.pattern === currentExercise.pattern || candidateSet.has(ex.id)) &&
      isExerciseAvailable(ex, gym.equipment),
  );
}

export function postponeSlotToEnd(
  items: PlannedSlotExercise[],
  slotId: string,
): PlannedSlotExercise[] {
  const idx = items.findIndex((item) => item.slot.id === slotId);
  if (idx === -1 || idx === items.length - 1) return items;
  return [...items.slice(0, idx), ...items.slice(idx + 1), items[idx]];
}

export function findNextUnfinishedIndex(
  items: PlannedSlotExercise[],
  fromIndex = 0,
): number {
  if (items.length === 0) return -1;
  const start = ((fromIndex % items.length) + items.length) % items.length;
  for (let offset = 0; offset < items.length; offset++) {
    const idx = (start + offset) % items.length;
    const hasPending = items[idx].prefillSets.some((s) => !s.completed);
    if (hasPending) return idx;
  }
  return -1;
}

export function rehydrateExercise(
  staleOrPartial: Exercise,
  catalog: Exercise[],
): Exercise {
  return catalog.find((e) => e.id === staleOrPartial.id) ?? staleOrPartial;
}

export function getMaxLadderLevel(
  ladderId: LadderId,
  exercises: Exercise[],
): number {
  const levels = exercises
    .filter((ex) => ex.ladderId === ladderId)
    .map((ex) => ex.ladderLevel ?? 0);
  return levels.length > 0 ? Math.max(...levels) : 0;
}

export function evaluateDoubleProgression(
  exercise: Exercise,
  recentLogs: ExerciseLog[],
  gym: GymProfile,
  slotRepRange?: [number, number],
): CoachRecommendation {
  if (recentLogs.length === 0) {
    return {
      action: 'baseline',
      reasonKey: 'coach.reason.baseline',
    };
  }

  const latest = recentLogs[0];
  if (latest.painJoint) {
    return {
      action: 'pain_caution',
      reasonKey: 'coach.reason.pain',
      reasonParams: { joint: latest.painJoint },
    };
  }

  const completedSets = latest.sets.filter((s) => s.completed);
  if (completedSets.length === 0) {
    return {
      action: 'baseline',
      reasonKey: 'coach.reason.baseline',
    };
  }

  const latestWeights = completedSets
    .map((s) => s.weightKg ?? 0)
    .filter((w) => w > 0);
  const workingWeight =
    latestWeights.length > 0 ? Math.max(...latestWeights) : 0;
  const inc = getEquipmentIncrement(exercise, gym);

  const [minRep, maxRep] = slotRepRange ?? exercise.repRange ?? [8, 12];

  const allHitTopReps = completedSets.every((s) => (s.reps ?? 0) >= maxRep);

  if (allHitTopReps && workingWeight > 0) {
    return {
      action: 'increase_weight',
      suggestedWeightKg: roundToStep(workingWeight + inc, inc),
      deltaKg: inc,
      reasonKey: 'coach.reason.increaseWeight',
      reasonParams: { reps: maxRep, delta: inc },
    };
  }

  // Check 2 consecutive failed sessions (< minRep on at least half of completed sets)
  if (recentLogs.length >= 2) {
    const failedLatest =
      completedSets.filter((s) => (s.reps ?? 0) < minRep).length >=
      Math.ceil(completedSets.length / 2);

    const prevSets = recentLogs[1].sets.filter((s) => s.completed);
    const failedPrev =
      prevSets.length > 0 &&
      prevSets.filter((s) => (s.reps ?? 0) < minRep).length >=
        Math.ceil(prevSets.length / 2);

    if (failedLatest && failedPrev && workingWeight > 0) {
      const reduced = roundToStep(workingWeight * 0.9, inc);
      return {
        action: 'deload_weight',
        suggestedWeightKg: reduced,
        deltaKg: Math.round((reduced - workingWeight) * 10) / 10,
        reasonKey: 'coach.reason.deloadWeight',
        reasonParams: { minRep },
      };
    }
  }

  return {
    action: 'hold_and_add_rep',
    suggestedWeightKg: workingWeight > 0 ? workingWeight : undefined,
    reasonKey: 'coach.reason.holdAddRep',
    reasonParams: { minRep, maxRep },
  };
}

export function evaluateLadderProgression(
  exercise: Exercise,
  latestLog: ExerciseLog | undefined,
  maxLevelInLadder: number,
  slotRepRange?: [number, number],
  slotTimeTargetSec?: number,
): CoachRecommendation {
  if (!latestLog) {
    return {
      action: 'baseline',
      reasonKey: 'coach.reason.baseline',
    };
  }

  if (latestLog.painJoint) {
    return {
      action: 'pain_caution',
      reasonKey: 'coach.reason.pain',
      reasonParams: { joint: latestLog.painJoint },
    };
  }

  const completedSets = latestLog.sets.filter((s) => s.completed);
  if (completedSets.length === 0) {
    return {
      action: 'baseline',
      reasonKey: 'coach.reason.baseline',
    };
  }

  if (latestLog.formQuality === 'shaky' || latestLog.formQuality === 'okay') {
    return {
      action: 'hold_for_form',
      reasonKey: 'coach.reason.ladderFormHold',
    };
  }

  const currentLevel = exercise.ladderLevel ?? 0;
  const canAdvance = currentLevel < maxLevelInLadder;

  if (exercise.trackingType === 'time') {
    const targetSec = slotTimeTargetSec ?? exercise.timeTargetSec ?? 30;
    const hitAll = completedSets.every(
      (s) => (s.seconds ?? 0) >= targetSec && s.rpe <= 8,
    );
    if (hitAll && canAdvance) {
      return {
        action: 'level_up',
        nextLadderLevel: currentLevel + 1,
        reasonKey: 'coach.reason.ladderTimeUp',
        reasonParams: { seconds: targetSec },
      };
    }
    return {
      action: 'keep_building',
      reasonKey: 'coach.reason.ladderKeepTime',
      reasonParams: { seconds: targetSec },
    };
  }

  const [, maxRep] = slotRepRange ?? exercise.repRange ?? [8, 12];
  const hitAll = completedSets.every(
    (s) => (s.reps ?? 0) >= maxRep && s.rpe <= 8,
  );
  if (hitAll && canAdvance) {
    return {
      action: 'level_up',
      nextLadderLevel: currentLevel + 1,
      reasonKey: 'coach.reason.ladderRepsUp',
      reasonParams: { reps: maxRep },
    };
  }

  return {
    action: 'keep_building',
    reasonKey: 'coach.reason.ladderKeepReps',
    reasonParams: { reps: maxRep },
  };
}

export function applyReadinessAdjustment(
  baseSets: number,
  readinessScore?: number,
): { targetSets: number; maxRpe: number } {
  if (readinessScore !== undefined && readinessScore <= 2) {
    return {
      targetSets: Math.max(2, baseSets - 1),
      maxRpe: 7,
    };
  }
  return {
    targetSets: baseSets,
    maxRpe: 9,
  };
}

export function getRecentExerciseLogs(
  exerciseId: string,
  sessions: WorkoutSession[],
): ExerciseLog[] {
  const sorted = [...sessions].sort((a, b) =>
    b.completedAt.localeCompare(a.completedAt),
  );
  const logs: ExerciseLog[] = [];
  for (const session of sorted) {
    const found = session.exercises.find((e) => e.exerciseId === exerciseId);
    if (found) logs.push(found);
  }
  return logs;
}

export function buildPrefillSets(
  exercise: Exercise,
  targetSets: number,
  latestLog: ExerciseLog | undefined,
  recommendation: CoachRecommendation,
  slotRepRange?: [number, number],
  slotTimeTargetSec?: number,
): SetLog[] {
  const defaultReps = slotRepRange?.[0] ?? exercise.repRange?.[0] ?? 8;
  const defaultSec = slotTimeTargetSec ?? exercise.timeTargetSec ?? 25;
  const prevSets = latestLog?.sets ?? [];

  return Array.from({ length: targetSets }, (_, index) => {
    const prev = prevSets[index] ?? prevSets[prevSets.length - 1];
    const base: SetLog = {
      setNumber: index + 1,
      rpe: 7,
      completed: false,
    };

    if (exercise.trackingType === 'weight_reps') {
      base.weightKg =
        recommendation.suggestedWeightKg ?? prev?.weightKg ?? 10;
      base.reps = prev?.reps ?? defaultReps;
    } else if (exercise.trackingType === 'bodyweight_reps') {
      base.reps = prev?.reps ?? defaultReps;
    } else if (exercise.trackingType === 'assisted_or_weighted') {
      base.addedOrAssistedKg = prev?.addedOrAssistedKg ?? 0;
      base.reps = prev?.reps ?? defaultReps;
    } else if (exercise.trackingType === 'time') {
      base.seconds = prev?.seconds ?? defaultSec;
    }

    return base;
  });
}

export function generateWorkoutPlan(params: {
  dayType: DayType | string;
  slots: ProgramSlot[];
  gym: GymProfile;
  ladders: LadderState;
  exercises: Exercise[];
  sessions: WorkoutSession[];
  readinessScore?: number;
  breakAnalysis?: BreakAnalysis;
  phase?: UserProfile['phase'];
}): PlannedSlotExercise[] {
  const normalizedDay = normalizeDayType(params.dayType);
  const activePhase = params.phase ?? 'build';
  const daySlots = params.slots.filter(
    (s) =>
      s.dayType === normalizedDay &&
      !(activePhase === 'foundation' && s.minPhase === 'build'),
  );

  return daySlots.map((slot) => {
    const exercise = selectExerciseForSlot(
      slot,
      params.gym,
      params.ladders,
      params.exercises,
    );
    const recentLogs = getRecentExerciseLogs(exercise.id, params.sessions);
    const latestLog = recentLogs[0];

    let recommendation: CoachRecommendation;
    if (exercise.ladderId) {
      const maxLevel = getMaxLadderLevel(exercise.ladderId, params.exercises);
      recommendation = evaluateLadderProgression(
        exercise,
        latestLog,
        maxLevel,
        slot.repRange,
        slot.timeTargetSec,
      );
    } else {
      recommendation = evaluateDoubleProgression(
        exercise,
        recentLogs,
        params.gym,
        slot.repRange,
      );
    }

    const baseSets =
      activePhase === 'foundation'
        ? (slot.foundationSets ?? slot.sets)
        : slot.sets;
    const readinessAdj = applyReadinessAdjustment(
      baseSets,
      params.readinessScore,
    );
    const readinessDrop = baseSets - readinessAdj.targetSets;
    const breakDrop = params.breakAnalysis?.setReduction ?? 0;
    const targetSets = Math.max(
      2,
      baseSets - Math.max(readinessDrop, breakDrop),
    );
    const maxRpe = Math.min(
      readinessAdj.maxRpe,
      params.breakAnalysis?.maxRpeCap ?? 9,
    );

    let prefillSets = buildPrefillSets(
      exercise,
      targetSets,
      latestLog,
      recommendation,
      slot.repRange,
      slot.timeTargetSec,
    );

    const loadFactor = params.breakAnalysis?.loadFactor ?? 1;
    if (loadFactor < 1 && exercise.trackingType === 'weight_reps') {
      const inc = getEquipmentIncrement(exercise, params.gym);
      prefillSets = prefillSets.map((s) => ({
        ...s,
        weightKg:
          s.weightKg && s.weightKg > 0
            ? roundToStep(s.weightKg * loadFactor, inc)
            : s.weightKg,
      }));
    }

    return {
      slot,
      exercise,
      targetSets,
      maxRpe,
      prefillSets,
      recommendation,
    };
  });
}

const SHARED_EQUIPMENT: EquipmentId[] = [
  'machines',
  'cable',
  'bench',
  'barbell',
];

export function estimateWorkoutDuration(
  items: PlannedSlotExercise[],
  crowdLevel: CrowdLevel,
  options?: { includeWarmup?: boolean; onlyUncompleted?: boolean },
): DurationEstimate {
  const includeWarmup = options?.includeWarmup ?? true;
  const onlyUncompleted = options?.onlyUncompleted ?? false;

  let activeExercisesCount = 0;
  let equipmentWaitCount = 0;
  let totalWorkMin = 0;
  let totalRestMin = 0;

  for (const item of items) {
    const setsCount = onlyUncompleted
      ? item.prefillSets.filter((s) => !s.completed).length
      : item.targetSets;
    if (setsCount <= 0) continue;

    activeExercisesCount++;
    if (item.exercise.equipment.some((eq) => SHARED_EQUIPMENT.includes(eq))) {
      equipmentWaitCount++;
    }

    const perSetMin =
      item.exercise.trackingType === 'time'
        ? ((item.slot.timeTargetSec ?? item.exercise.timeTargetSec ?? 30) +
            15) /
          60
        : 0.75;

    totalWorkMin += setsCount * perSetMin;
    totalRestMin += Math.max(0, setsCount - 1) * (item.slot.restSeconds / 60);
  }

  const warmupMinutes = includeWarmup && activeExercisesCount > 0 ? 6 : 0;
  const transitionsMin = Math.max(0, activeExercisesCount - 1) * 1.5;
  const workRestMinutes = Math.round(totalWorkMin + totalRestMin + transitionsMin);

  let crowdBufferMin = 0;
  let crowdBufferMax = 0;
  if (activeExercisesCount > 0) {
    if (crowdLevel === 'quiet') {
      crowdBufferMin = 0;
      crowdBufferMax = Math.round(activeExercisesCount * 0.6);
    } else if (crowdLevel === 'moderate') {
      crowdBufferMin = Math.round(equipmentWaitCount * 1.5);
      crowdBufferMax = Math.round(equipmentWaitCount * 3);
    } else {
      crowdBufferMin = Math.round(equipmentWaitCount * 3.5);
      crowdBufferMax = Math.round(equipmentWaitCount * 6);
    }
  }

  if (onlyUncompleted && activeExercisesCount === 0) {
    return {
      minMinutes: 0,
      maxMinutes: 0,
      warmupMinutes: 0,
      workRestMinutes: 0,
      crowdBufferMin: 0,
      crowdBufferMax: 0,
      isBusyTip: false,
    };
  }

  const minMinutes = Math.max(
    onlyUncompleted ? 2 : 5,
    Math.round(warmupMinutes + workRestMinutes + crowdBufferMin),
  );
  const maxMinutes = Math.max(
    minMinutes + 4,
    Math.round(warmupMinutes + workRestMinutes + crowdBufferMax + 4),
  );

  return {
    minMinutes,
    maxMinutes,
    warmupMinutes,
    workRestMinutes,
    crowdBufferMin,
    crowdBufferMax,
    isBusyTip: crowdLevel === 'busy' && equipmentWaitCount >= 2,
  };
}

function parseIsoUtcMs(dateIso: string): number {
  const [y, m, d] = dateIso.split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

function diffDaysIso(olderIso: string, newerIso: string): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round(
    (parseIsoUtcMs(newerIso) - parseIsoUtcMs(olderIso)) / msPerDay,
  );
}

export function analyzeBreakStatus(
  sessions: WorkoutSession[],
  todayIso: string,
  daysPerWeek: number,
  vacation?: VacationState | null,
): BreakAnalysis {
  if (vacation?.active) {
    const daysSinceStart = Math.max(
      0,
      diffDaysIso(vacation.startedAtIso, todayIso),
    );
    return {
      status: 'on_vacation',
      daysSinceLast: daysSinceStart,
      consecutiveTrainingDays: 0,
      setReduction: daysSinceStart >= 7 ? 1 : 0,
      loadFactor: daysSinceStart >= 14 ? 0.85 : daysSinceStart >= 7 ? 0.9 : 1,
      maxRpeCap: daysSinceStart >= 7 ? 7 : 9,
    };
  }

  if (sessions.length === 0) {
    return {
      status: 'normal',
      daysSinceLast: null,
      consecutiveTrainingDays: 0,
      setReduction: 0,
      loadFactor: 1,
      maxRpeCap: 9,
    };
  }

  const uniqueDates = Array.from(
    new Set(sessions.map((s) => s.dateIso)),
  ).sort((a, b) => b.localeCompare(a));

  const latestDateIso = uniqueDates[0];
  const daysSinceLast = Math.max(0, diffDaysIso(latestDateIso, todayIso));

  // Count consecutive days ending at latestDateIso
  let consecutiveTrainingDays = 1;
  for (let i = 1; i < uniqueDates.length; i++) {
    const gap = diffDaysIso(uniqueDates[i], uniqueDates[i - 1]);
    if (gap === 1) {
      consecutiveTrainingDays++;
    } else {
      break;
    }
  }

  if (daysSinceLast === 0) {
    return {
      status: 'trained_today',
      daysSinceLast: 0,
      consecutiveTrainingDays,
      setReduction: 0,
      loadFactor: 1,
      maxRpeCap: 9,
    };
  }

  if (daysSinceLast >= 14) {
    return {
      status: 'long_reentry',
      daysSinceLast,
      consecutiveTrainingDays: 0,
      setReduction: 1,
      loadFactor: 0.85,
      maxRpeCap: 7,
    };
  }

  if (daysSinceLast >= 7) {
    return {
      status: 'medium_ramp_in',
      daysSinceLast,
      consecutiveTrainingDays: 0,
      setReduction: 1,
      loadFactor: 0.9,
      maxRpeCap: 7,
    };
  }

  if (daysSinceLast >= 4) {
    return {
      status: 'short_break',
      daysSinceLast,
      consecutiveTrainingDays: 0,
      setReduction: 0,
      loadFactor: 1,
      maxRpeCap: 8,
    };
  }

  const streakThreshold = daysPerWeek <= 4 ? 2 : 3;
  if (daysSinceLast === 1 && consecutiveTrainingDays >= streakThreshold) {
    return {
      status: 'rest_recommended',
      daysSinceLast,
      consecutiveTrainingDays,
      setReduction: 0,
      loadFactor: 1,
      maxRpeCap: 9,
    };
  }

  return {
    status: 'normal',
    daysSinceLast,
    consecutiveTrainingDays,
    setReduction: 0,
    loadFactor: 1,
    maxRpeCap: 9,
  };
}

export function computeSessionVolumeKg(
  logs: ExerciseLog[],
  bodyWeightKg: number,
): number {
  let total = 0;
  for (const exLog of logs) {
    for (const s of exLog.sets) {
      if (!s.completed) continue;
      if (exLog.trackingType === 'weight_reps') {
        total += (s.weightKg ?? 0) * (s.reps ?? 0);
      } else if (exLog.trackingType === 'assisted_or_weighted') {
        const effectiveLoad = Math.max(
          0,
          bodyWeightKg + (s.addedOrAssistedKg ?? 0),
        );
        total += effectiveLoad * (s.reps ?? 0);
      } else if (exLog.trackingType === 'bodyweight_reps') {
        total += bodyWeightKg * 0.5 * (s.reps ?? 0);
      }
    }
  }
  return Math.round(total);
}

export function computeExerciseProgress(
  sessions: WorkoutSession[],
  exercises: Exercise[],
): ExerciseProgressSeries[] {
  const catalogById = new Map(exercises.map((ex) => [ex.id, ex]));
  const chronological = [...sessions].sort((a, b) =>
    a.completedAt.localeCompare(b.completedAt),
  );
  const pointsByExercise = new Map<string, ExerciseProgressPoint[]>();

  for (const session of chronological) {
    for (const exLog of session.exercises) {
      const doneSets = exLog.sets.filter((s) => s.completed);
      if (doneSets.length === 0) continue;

      let topWeightKg = 0;
      let bestReps = 0;
      let best1RM = 0;

      for (const s of doneSets) {
        const w =
          exLog.trackingType === 'weight_reps'
            ? (s.weightKg ?? 0)
            : exLog.trackingType === 'assisted_or_weighted'
              ? (s.addedOrAssistedKg ?? 0)
              : 0;
        const reps = s.reps ?? s.seconds ?? 0;
        if (w > topWeightKg || (w === topWeightKg && reps > bestReps)) {
          topWeightKg = w;
          bestReps = reps;
        }
        if (exLog.trackingType === 'weight_reps' && w > 0 && (s.reps ?? 0) > 0) {
          const est = calculateEstimated1RM(w, s.reps ?? 0);
          if (est > best1RM) best1RM = est;
        }
      }

      const list = pointsByExercise.get(exLog.exerciseId) ?? [];
      list.push({
        dateIso: session.dateIso,
        topWeightKg,
        bestReps,
        est1RM: best1RM,
      });
      pointsByExercise.set(exLog.exerciseId, list);
    }
  }

  const series: ExerciseProgressSeries[] = [];
  for (const [exerciseId, points] of pointsByExercise.entries()) {
    const exercise = catalogById.get(exerciseId);
    if (!exercise || points.length === 0) continue;
    const latest = points[points.length - 1];
    const prev = points.length >= 2 ? points[points.length - 2] : undefined;
    const deltaKg = prev
      ? Math.round((latest.topWeightKg - prev.topWeightKg) * 10) / 10
      : 0;
    series.push({
      exercise,
      latestWeightKg: latest.topWeightKg,
      latestReps: latest.bestReps,
      deltaKg,
      est1RM: latest.est1RM,
      points,
    });
  }

  return series.sort((a, b) => b.points.length - a.points.length);
}

const ALL_MUSCLE_REGIONS: MuscleRegion[] = [
  'chest',
  'shoulders',
  'triceps',
  'lats',
  'upper_back',
  'biceps',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'abs',
  'obliques',
  'lower_back',
  'forearms',
];

export function computeMuscleRecoveryAndBalance(
  sessions: WorkoutSession[],
  exercises: Exercise[],
  nowIso = new Date().toISOString(),
): MuscleRecoverySummary {
  const byId = new Map(exercises.map((ex) => [ex.id, ex]));
  const parsedNow = Date.parse(nowIso);
  const nowMs = Number.isFinite(parsedNow) ? parsedNow : Date.now();
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

  const regionStatus = {} as Record<MuscleRegion, MuscleRegionStatus>;
  for (const region of ALL_MUSCLE_REGIONS) {
    regionStatus[region] = { state: 'fresh', hoursSince: null, weeklySets: 0 };
  }

  let pullSets7d = 0;
  let pushSets7d = 0;
  let postureSets7d = 0;
  let coreSets7d = 0;

  for (const session of sessions) {
    const completedMs = Date.parse(session.completedAt);
    const hoursSince = Number.isFinite(completedMs)
      ? Math.max(0, Math.round((nowMs - completedMs) / (1000 * 60 * 60)))
      : null;
    const inLast7d =
      Number.isFinite(completedMs) && nowMs - completedMs <= sevenDaysMs;

    for (const exLog of session.exercises) {
      const doneSetsCount = exLog.sets.filter((s) => s.completed).length;
      if (doneSetsCount === 0) continue;
      const ex = byId.get(exLog.exerciseId);
      if (!ex) continue;

      for (const region of ex.muscleRegions) {
        const entry = regionStatus[region];
        if (hoursSince !== null) {
          if (entry.hoursSince === null || hoursSince < entry.hoursSince) {
            entry.hoursSince = hoursSince;
          }
        }
        if (inLast7d) {
          entry.weeklySets += doneSetsCount;
        }
      }

      if (inLast7d) {
        if (ex.dayGroup === 'pull') {
          pullSets7d += doneSetsCount;
        } else if (ex.dayGroup === 'push') {
          pushSets7d += doneSetsCount;
        } else if (ex.dayGroup === 'core') {
          coreSets7d += doneSetsCount;
        }
        if (
          ex.pattern === 'rear_delt' ||
          ex.pattern === 'horizontal_pull' ||
          ex.pattern === 'vertical_pull'
        ) {
          postureSets7d += doneSetsCount;
        }
      }
    }
  }

  for (const region of ALL_MUSCLE_REGIONS) {
    const h = regionStatus[region].hoursSince;
    let state: MuscleRecoveryState = 'fresh';
    if (h !== null) {
      if (h < 28) state = 'fatigued';
      else if (h <= 56) state = 'recovering';
    }
    regionStatus[region].state = state;
  }

  const total7d = pullSets7d + pushSets7d + coreSets7d;
  const pullToPushRatio =
    pushSets7d > 0
      ? Math.round((pullSets7d / pushSets7d) * 100) / 100
      : pullSets7d > 0
        ? 1.5
        : 0;

  let balanceStatus: MuscleRecoverySummary['balanceStatus'] = 'optimal';
  if (total7d === 0) {
    balanceStatus = 'no_data';
  } else if (pushSets7d > 0 && pullToPushRatio < 0.9) {
    balanceStatus = 'push_heavy';
  } else if (coreSets7d < 3 && pushSets7d + pullSets7d >= 6) {
    balanceStatus = 'needs_core';
  }

  return {
    regionStatus,
    pullSets7d,
    pushSets7d,
    postureSets7d,
    coreSets7d,
    pullToPushRatio,
    balanceStatus,
  };
}

export function applySetUpdateWithCascade(
  sets: SetLog[],
  setIndex: number,
  patch: Partial<SetLog>,
): SetLog[] {
  const target = sets[setIndex];
  if (!target) return sets;

  const canCascade = !target.completed;
  const cascadeWeight =
    canCascade &&
    patch.weightKg !== undefined &&
    patch.weightKg !== target.weightKg;
  const cascadeAssist =
    canCascade &&
    patch.addedOrAssistedKg !== undefined &&
    patch.addedOrAssistedKg !== target.addedOrAssistedKg;

  return sets.map((s, idx) => {
    if (idx === setIndex) {
      return { ...s, ...patch };
    }
    if (idx > setIndex && !s.completed) {
      let next = s;
      if (
        cascadeWeight &&
        (s.weightKg === target.weightKg ||
          s.weightKg === 0 ||
          s.weightKg === undefined)
      ) {
        next = { ...next, weightKg: patch.weightKg };
      }
      if (
        cascadeAssist &&
        (s.addedOrAssistedKg === target.addedOrAssistedKg ||
          s.addedOrAssistedKg === 0 ||
          s.addedOrAssistedKg === undefined)
      ) {
        next = { ...next, addedOrAssistedKg: patch.addedOrAssistedKg };
      }
      return next;
    }
    return s;
  });
}
