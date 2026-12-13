import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createDemoState } from '../data/demoData';
import { EXERCISES } from '../data/exercises';
import {
  DEFAULT_GYM_PROFILE,
  DEFAULT_LADDERS,
  PPL_SLOTS,
} from '../data/program';
import {
  clearAllAppData,
  exportBackupJson,
  importBackupJson,
  loadAppState,
  requestPersistentStorage,
  saveGymRecord,
  saveLaddersRecord,
  saveProfileRecord,
  saveSessionRecord,
  upsertBodyWeightRecord,
  upsertProteinRecord,
} from '../db/repository';
import { unlockAudioAlert } from '../domain/audioAlert';
import { clearVisionModelCache } from '../domain/visionMeal';
import {
  analyzeBreakStatus,
  applySetUpdateWithCascade,
  buildPrefillSets,
  computeSessionVolumeKg,
  evaluateDoubleProgression,
  evaluateLadderProgression,
  generateWorkoutPlan,
  getMaxLadderLevel,
  getNextDayType,
  getRecentExerciseLogs,
  normalizeDayType,
  postponeSlotToEnd,
  rehydrateExercise,
  selectExerciseForSlot,
} from '../domain/coach';
import {
  calculateNutritionTargets,
  calculateSevenDayAverage,
} from '../domain/nutrition';
import type {
  BodyWeightLog,
  BreakAnalysis,
  BreakReason,
  CrowdLevel,
  DayType,
  ExerciseLog,
  FormQuality,
  GymProfile,
  JointName,
  LadderId,
  LadderState,
  Language,
  LoggedMealEntry,
  NutritionTargets,
  PlannedSlotExercise,
  ProteinLog,
  SetLog,
  UserProfile,
  VacationState,
  WorkoutSession,
} from '../domain/types';
import { changeAppLanguage } from '../i18n';

export interface ActiveWorkoutDraft {
  id: string;
  dayType: DayType;
  startedAt: string;
  readinessScore: number;
  items: PlannedSlotExercise[];
  swappedFromMap: Record<string, string>;
  painMap: Record<string, JointName | undefined>;
  formMap: Record<string, FormQuality>;
}

const DRAFT_STORAGE_KEY = 'hc_active_workout_draft_v5';
const LEGACY_DRAFT_STORAGE_KEYS = [
  'hc_active_workout_draft_v1',
  'hc_active_workout_draft_v2',
  'hc_active_workout_draft_v3',
  'hc_active_workout_draft_v4',
];
const REST_TIMER_STORAGE_KEY = 'hc_rest_timer_v1';

interface PersistedRestTimer {
  endsAtMs: number | null;
  totalSec: number;
}

function loadPersistedRestTimer(): PersistedRestTimer {
  try {
    const raw = window.localStorage.getItem(REST_TIMER_STORAGE_KEY);
    if (!raw) return { endsAtMs: null, totalSec: 90 };
    const parsed = JSON.parse(raw) as Partial<PersistedRestTimer>;
    if (
      typeof parsed.endsAtMs === 'number' &&
      Number.isFinite(parsed.endsAtMs) &&
      parsed.endsAtMs > Date.now() - 5 * 60 * 1000
    ) {
      return {
        endsAtMs: parsed.endsAtMs,
        totalSec:
          typeof parsed.totalSec === 'number' && parsed.totalSec > 0
            ? parsed.totalSec
            : 90,
      };
    }
    return { endsAtMs: null, totalSec: 90 };
  } catch {
    return { endsAtMs: null, totalSec: 90 };
  }
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface AppContextValue {
  ready: boolean;
  isDemoMode: boolean;
  profile: UserProfile | null;
  gym: GymProfile;
  ladders: LadderState;
  sessions: WorkoutSession[];
  bodyWeights: BodyWeightLog[];
  proteinLogs: ProteinLog[];
  nutritionTargets: NutritionTargets | null;
  sevenDayAvg: { averageKg: number | null; sampleCount: number };
  crowdLevel: CrowdLevel;
  setCrowdLevel: (level: CrowdLevel) => Promise<void>;
  vacation: VacationState | null;
  breakAnalysis: BreakAnalysis;
  startVacation: (reason: BreakReason, returnDateIso?: string) => Promise<void>;
  endVacation: () => Promise<void>;
  activeDraft: ActiveWorkoutDraft | null;
  restEndsAtMs: number | null;
  restTotalSec: number;
  restDockVisible: boolean;
  startRestTimer: (seconds: number) => void;
  adjustRestTimer: (deltaSeconds: number) => void;
  stopRestTimer: () => void;
  openRestDock: () => void;
  closeRestDock: () => void;
  readinessScore: number;
  setReadinessScore: (score: number) => void;
  setLanguage: (lang: Language) => Promise<void>;
  saveProfile: (next: UserProfile) => Promise<void>;
  saveGym: (next: GymProfile) => Promise<void>;
  setLadderLevel: (ladderId: LadderId, level: number) => Promise<void>;
  switchCycleDay: (day: DayType) => Promise<void>;
  switchActiveWorkoutDay: (day: DayType) => Promise<void>;
  setTrainingPhase: (phase: 'foundation' | 'build') => Promise<void>;
  logBodyWeight: (weightKg: number, dateIso?: string) => Promise<void>;
  logProteinDelta: (deltaGrams: number, dateIso?: string) => Promise<void>;
  addMealEntry: (
    entry: Omit<LoggedMealEntry, 'id' | 'createdAt'>,
    dateIso?: string,
  ) => Promise<void>;
  removeMealEntry: (mealId: string, dateIso?: string) => Promise<void>;
  toggleCaloriesOnTrack: (dateIso?: string) => Promise<void>;
  getLastSessionSummaryForExercise: (exerciseId: string) => string | null;
  startWorkout: (dayType: DayType) => void;
  updateDraftSet: (
    slotId: string,
    setIndex: number,
    patch: Partial<SetLog>,
  ) => void;
  addDraftSet: (slotId: string) => void;
  removeDraftSet: (slotId: string, setIndex: number) => void;
  swapDraftExercise: (
    slotId: string,
    newExerciseId: string,
    makeDefault?: boolean,
  ) => void;
  setPreferredSlotExercise: (
    slotId: string,
    exerciseId: string | null,
  ) => void;
  resetSlotPreference: (slotId: string) => void;
  postponeDraftExercise: (slotId: string) => void;
  setDraftPain: (slotId: string, joint: JointName | undefined) => void;
  setDraftFormQuality: (slotId: string, quality: FormQuality) => void;
  discardWorkout: () => void;
  completeActiveWorkout: () => Promise<{
    session: WorkoutSession;
    levelUps: { ladderId: LadderId; newLevel: number }[];
  } | null>;
  previewLevelUps: () => { ladderId: LadderId; newLevel: number }[];
  enterDemoMode: () => void;
  exitDemoMode: () => Promise<void>;
  exportBackup: () => Promise<string>;
  importBackup: (jsonText: string) => Promise<void>;
  resetAllData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadPersistedDraft(): ActiveWorkoutDraft | null {
  try {
    for (const k of LEGACY_DRAFT_STORAGE_KEYS) {
      window.localStorage.removeItem(k);
    }
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveWorkoutDraft;
    if (!parsed || !Array.isArray(parsed.items)) return null;
    return {
      ...parsed,
      formMap: parsed.formMap ?? {},
      items: parsed.items.map((item) => ({
        ...item,
        exercise: rehydrateExercise(item.exercise, EXERCISES),
      })),
    };
  } catch {
    return null;
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [gym, setGym] = useState<GymProfile>(DEFAULT_GYM_PROFILE);
  const [ladders, setLadders] = useState<LadderState>(DEFAULT_LADDERS);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [bodyWeights, setBodyWeights] = useState<BodyWeightLog[]>([]);
  const [proteinLogs, setProteinLogs] = useState<ProteinLog[]>([]);
  const proteinLogsRef = useRef<ProteinLog[]>(proteinLogs);
  proteinLogsRef.current = proteinLogs;
  const proteinQueueRef = useRef<Promise<void>>(Promise.resolve());
  const [readinessScore, setReadinessScore] = useState<number>(4);
  const [activeDraft, setActiveDraft] = useState<ActiveWorkoutDraft | null>(
    () => (typeof window !== 'undefined' ? loadPersistedDraft() : null),
  );
  const [restTimer, setRestTimer] = useState<PersistedRestTimer>(() =>
    typeof window !== 'undefined'
      ? loadPersistedRestTimer()
      : { endsAtMs: null, totalSec: 90 },
  );
  const [restDockOpen, setRestDockOpen] = useState(false);

  const restDockVisible = Boolean(
    activeDraft || restTimer.endsAtMs !== null || restDockOpen,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (restTimer.endsAtMs !== null) {
      window.localStorage.setItem(
        REST_TIMER_STORAGE_KEY,
        JSON.stringify(restTimer),
      );
    } else {
      window.localStorage.removeItem(REST_TIMER_STORAGE_KEY);
    }
  }, [restTimer]);

  const startRestTimer = useCallback((seconds: number) => {
    unlockAudioAlert();
    const clamped = Math.max(5, Math.round(seconds));
    setRestTimer({
      endsAtMs: Date.now() + clamped * 1000,
      totalSec: clamped,
    });
  }, []);

  const adjustRestTimer = useCallback((deltaSeconds: number) => {
    unlockAudioAlert();
    setRestTimer((prev) => {
      const now = Date.now();
      const currentRem = prev.endsAtMs
        ? Math.max(0, Math.ceil((prev.endsAtMs - now) / 1000))
        : 0;
      const nextRem = Math.max(5, currentRem + deltaSeconds);
      return {
        endsAtMs: now + nextRem * 1000,
        totalSec: Math.max(prev.totalSec, nextRem),
      };
    });
  }, []);

  const stopRestTimer = useCallback(() => {
    setRestTimer((prev) => ({ ...prev, endsAtMs: null }));
  }, []);

  const openRestDock = useCallback(() => {
    setRestDockOpen(true);
  }, []);

  const closeRestDock = useCallback(() => {
    setRestDockOpen(false);
    setRestTimer((prev) => ({ ...prev, endsAtMs: null }));
  }, []);

  const hydrateFromDb = useCallback(async () => {
    const state = await loadAppState();
    const normalizedProfile = state.profile
      ? {
          ...state.profile,
          nextDayType: normalizeDayType(state.profile.nextDayType),
        }
      : null;
    setProfile(normalizedProfile);
    setGym(state.gym);
    setLadders(state.ladders);
    setSessions(state.sessions);
    setBodyWeights(state.bodyWeights);
    setProteinLogs(state.proteinLogs);
    if (normalizedProfile) {
      changeAppLanguage(normalizedProfile.language);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    void hydrateFromDb();
  }, [hydrateFromDb]);

  useEffect(() => {
    if (typeof window === 'undefined' || isDemoMode) return;
    if (activeDraft) {
      window.localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify(activeDraft),
      );
    } else {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    }
  }, [activeDraft, isDemoMode]);

  const enterDemoMode = useCallback(() => {
    const demo = createDemoState();
    const currentLang =
      typeof window !== 'undefined' &&
      window.localStorage.getItem('hc_lang') === 'en'
        ? 'en'
        : 'ar';
    setIsDemoMode(true);
    setProfile({ ...demo.profile, language: currentLang });
    setGym(demo.gym);
    setLadders(demo.ladders);
    setSessions(demo.sessions);
    setBodyWeights(demo.bodyWeights);
    setProteinLogs(demo.proteinLogs);
    setActiveDraft(null);
  }, []);

  const exitDemoMode = useCallback(async () => {
    setIsDemoMode(false);
    setActiveDraft(null);
    await hydrateFromDb();
  }, [hydrateFromDb]);

  const nutritionTargets = useMemo(() => {
    if (!profile) return null;
    return calculateNutritionTargets({
      sex: profile.sex,
      weightKg: profile.weightKg,
      heightCm: profile.heightCm,
      age: profile.age,
      activityLevel: profile.activityLevel,
      goal: profile.goal,
    });
  }, [profile]);

  const sevenDayAvg = useMemo(
    () => calculateSevenDayAverage(bodyWeights, getTodayIso()),
    [bodyWeights],
  );

  const saveProfile = useCallback(
    async (next: UserProfile) => {
      const normalized: UserProfile = {
        ...next,
        id: isDemoMode ? 'demo' : 'primary',
        updatedAt: new Date().toISOString(),
      };
      if (!isDemoMode) {
        await saveProfileRecord(normalized);
        await requestPersistentStorage();
      }
      changeAppLanguage(normalized.language);
      setProfile(normalized);
    },
    [isDemoMode],
  );

  const setLanguage = useCallback(
    async (lang: Language) => {
      changeAppLanguage(lang);
      if (profile) {
        await saveProfile({ ...profile, language: lang });
      }
    },
    [profile, saveProfile],
  );

  const saveGym = useCallback(
    async (next: GymProfile) => {
      const normalized: GymProfile = {
        ...next,
        id: isDemoMode ? 'demo' : 'default',
        updatedAt: new Date().toISOString(),
      };
      if (!isDemoMode) {
        await saveGymRecord(normalized);
      }
      setGym(normalized);
    },
    [isDemoMode],
  );

  const setLadderLevel = useCallback(
    async (ladderId: LadderId, level: number) => {
      const max = getMaxLadderLevel(ladderId, EXERCISES);
      const clamped = Math.max(0, Math.min(max, level));
      const next: LadderState = { ...ladders, [ladderId]: clamped };
      if (!isDemoMode) {
        await saveLaddersRecord(next);
      }
      setLadders(next);
    },
    [isDemoMode, ladders],
  );

  const crowdLevel: CrowdLevel = profile?.crowdLevel ?? 'moderate';
  const vacation: VacationState | null = profile?.vacation ?? null;

  const breakAnalysis = useMemo(
    () =>
      analyzeBreakStatus(
        sessions,
        getTodayIso(),
        profile?.daysPerWeek ?? 4,
        vacation,
      ),
    [sessions, profile?.daysPerWeek, vacation],
  );

  const setCrowdLevel = useCallback(
    async (level: CrowdLevel) => {
      if (!profile) return;
      await saveProfile({ ...profile, crowdLevel: level });
    },
    [profile, saveProfile],
  );

  const startVacation = useCallback(
    async (reason: BreakReason, returnDateIso?: string) => {
      if (!profile) return;
      await saveProfile({
        ...profile,
        vacation: {
          active: true,
          startedAtIso: getTodayIso(),
          returnDateIso: returnDateIso || undefined,
          reason,
        },
      });
    },
    [profile, saveProfile],
  );

  const endVacation = useCallback(async () => {
    if (!profile) return;
    await saveProfile({
      ...profile,
      vacation: null,
    });
  }, [profile, saveProfile]);

  const switchCycleDay = useCallback(
    async (day: DayType) => {
      if (!profile) return;
      await saveProfile({ ...profile, nextDayType: day });
    },
    [profile, saveProfile],
  );

  const switchActiveWorkoutDay = useCallback(
    async (day: DayType) => {
      if (profile) {
        await saveProfile({ ...profile, nextDayType: day });
      }
      const items = generateWorkoutPlan({
        dayType: day,
        slots: PPL_SLOTS,
        gym,
        ladders,
        exercises: EXERCISES,
        sessions,
        readinessScore,
        breakAnalysis,
        phase: profile?.phase ?? 'foundation',
      });
      stopRestTimer();
      setActiveDraft({
        id: `session_${Date.now()}`,
        dayType: day,
        startedAt: new Date().toISOString(),
        readinessScore,
        items,
        swappedFromMap: {},
        painMap: {},
        formMap: {},
      });
    },
    [
      breakAnalysis,
      gym,
      ladders,
      profile,
      readinessScore,
      saveProfile,
      sessions,
      stopRestTimer,
    ],
  );

  const setTrainingPhase = useCallback(
    async (phase: 'foundation' | 'build') => {
      if (profile) {
        await saveProfile({ ...profile, phase });
      }
      setActiveDraft((prev) => {
        if (!prev) return null;
        const hasAnyCompleted = prev.items.some((it) =>
          it.prefillSets.some((s) => s.completed),
        );
        if (hasAnyCompleted) return prev;
        const regenerated = generateWorkoutPlan({
          dayType: prev.dayType,
          slots: PPL_SLOTS,
          gym,
          ladders,
          exercises: EXERCISES,
          sessions,
          readinessScore: prev.readinessScore,
          breakAnalysis,
          phase,
        });
        return {
          ...prev,
          items: regenerated,
        };
      });
    },
    [breakAnalysis, gym, ladders, profile, saveProfile, sessions],
  );

  const logBodyWeight = useCallback(
    async (weightKg: number, dateIso = getTodayIso()) => {
      if (weightKg <= 20 || weightKg > 300) return;
      const entry: BodyWeightLog = {
        id: dateIso,
        dateIso,
        weightKg: Math.round(weightKg * 10) / 10,
      };
      if (!isDemoMode) {
        await upsertBodyWeightRecord(entry);
      }
      setBodyWeights((prev) => {
        const filtered = prev.filter((item) => item.dateIso !== dateIso);
        return [...filtered, entry].sort((a, b) =>
          a.dateIso.localeCompare(b.dateIso),
        );
      });
      if (profile) {
        await saveProfile({ ...profile, weightKg: entry.weightKg });
      }
    },
    [isDemoMode, profile, saveProfile],
  );

  const enqueueProteinMutation = useCallback(
    (mutator: (current: ProteinLog[]) => { nextLogs: ProteinLog[]; updated: ProteinLog }) => {
      const run = proteinQueueRef.current.then(async () => {
        const { nextLogs, updated } = mutator(proteinLogsRef.current);
        proteinLogsRef.current = nextLogs;
        setProteinLogs(nextLogs);
        if (!isDemoMode) {
          await upsertProteinRecord(updated);
        }
      });
      proteinQueueRef.current = run.catch(() => {});
      return run;
    },
    [isDemoMode],
  );

  const logProteinDelta = useCallback(
    (deltaGrams: number, dateIso = getTodayIso()) =>
      enqueueProteinMutation((logs) => {
        const existing = logs.find((p) => p.dateIso === dateIso);
        const nextGrams = Math.max(0, (existing?.proteinGrams ?? 0) + deltaGrams);
        const updated: ProteinLog = {
          ...existing,
          id: dateIso,
          dateIso,
          proteinGrams: nextGrams,
          caloriesOnTrack: existing?.caloriesOnTrack ?? false,
        };
        return {
          updated,
          nextLogs: [...logs.filter((p) => p.dateIso !== dateIso), updated],
        };
      }),
    [enqueueProteinMutation],
  );

  const addMealEntry = useCallback(
    (entry: Omit<LoggedMealEntry, 'id' | 'createdAt'>, dateIso = getTodayIso()) =>
      enqueueProteinMutation((logs) => {
        const existing = logs.find((p) => p.dateIso === dateIso);
        const created: LoggedMealEntry = {
          ...entry,
          id: `meal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          createdAt: new Date().toISOString(),
        };
        const prevMeals = existing?.meals ?? [];
        const nextMeals = [...prevMeals, created];

        const totalMealProtein = nextMeals.reduce((a, b) => a + b.proteinG, 0);
        const manualOffsetProtein = Math.max(
          0,
          (existing?.proteinGrams ?? 0) -
            prevMeals.reduce((a, b) => a + b.proteinG, 0),
        );
        const proteinGrams = Math.round(totalMealProtein + manualOffsetProtein);
        const caloriesEstimated = Math.round(
          nextMeals.reduce((a, b) => a + b.calories, 0),
        );
        const carbsGrams = Math.round(
          nextMeals.reduce((a, b) => a + b.carbsG, 0),
        );
        const fatGrams = Math.round(nextMeals.reduce((a, b) => a + b.fatG, 0));

        const targetCal = nutritionTargets?.targetCalories ?? 2200;
        const targetProt = nutritionTargets?.proteinGrams ?? 140;
        const autoOnTrack =
          caloriesEstimated >= targetCal * 0.75 &&
          caloriesEstimated <= targetCal * 1.15 &&
          proteinGrams >= targetProt * 0.75;

        const updated: ProteinLog = {
          ...existing,
          id: dateIso,
          dateIso,
          proteinGrams,
          caloriesEstimated,
          carbsGrams,
          fatGrams,
          meals: nextMeals,
          caloriesOnTrack: autoOnTrack || (existing?.caloriesOnTrack ?? false),
        };
        return {
          updated,
          nextLogs: [...logs.filter((p) => p.dateIso !== dateIso), updated],
        };
      }),
    [enqueueProteinMutation, nutritionTargets],
  );

  const removeMealEntry = useCallback(
    (mealId: string, dateIso = getTodayIso()) =>
      enqueueProteinMutation((logs) => {
        const existing = logs.find((p) => p.dateIso === dateIso);
        if (!existing?.meals) {
          const fallback: ProteinLog = existing ?? {
            id: dateIso,
            dateIso,
            proteinGrams: 0,
            caloriesOnTrack: false,
          };
          return { updated: fallback, nextLogs: logs };
        }
        const prevMeals = existing.meals;
        const nextMeals = prevMeals.filter((m) => m.id !== mealId);
        const totalMealProtein = nextMeals.reduce((a, b) => a + b.proteinG, 0);
        const manualOffsetProtein = Math.max(
          0,
          existing.proteinGrams - prevMeals.reduce((a, b) => a + b.proteinG, 0),
        );
        const proteinGrams = Math.max(
          0,
          Math.round(totalMealProtein + manualOffsetProtein),
        );
        const caloriesEstimated = Math.round(
          nextMeals.reduce((a, b) => a + b.calories, 0),
        );
        const targetCal = nutritionTargets?.targetCalories ?? 2200;
        const targetProt = nutritionTargets?.proteinGrams ?? 140;
        const autoOnTrack =
          nextMeals.length > 0 &&
          caloriesEstimated >= targetCal * 0.75 &&
          caloriesEstimated <= targetCal * 1.15 &&
          proteinGrams >= targetProt * 0.75;

        const updated: ProteinLog = {
          ...existing,
          proteinGrams,
          caloriesEstimated,
          carbsGrams: Math.round(nextMeals.reduce((a, b) => a + b.carbsG, 0)),
          fatGrams: Math.round(nextMeals.reduce((a, b) => a + b.fatG, 0)),
          meals: nextMeals,
          caloriesOnTrack: autoOnTrack,
        };
        return {
          updated,
          nextLogs: [...logs.filter((p) => p.dateIso !== dateIso), updated],
        };
      }),
    [enqueueProteinMutation, nutritionTargets],
  );

  const toggleCaloriesOnTrack = useCallback(
    (dateIso = getTodayIso()) =>
      enqueueProteinMutation((logs) => {
        const existing = logs.find((p) => p.dateIso === dateIso);
        const updated: ProteinLog = {
          ...existing,
          id: dateIso,
          dateIso,
          proteinGrams: existing?.proteinGrams ?? 0,
          caloriesOnTrack: !(existing?.caloriesOnTrack ?? false),
        };
        return {
          updated,
          nextLogs: [...logs.filter((p) => p.dateIso !== dateIso), updated],
        };
      }),
    [enqueueProteinMutation],
  );

  const getLastSessionSummaryForExercise = useCallback(
    (exerciseId: string): string | null => {
      const sorted = [...sessions].sort((a, b) =>
        b.completedAt.localeCompare(a.completedAt),
      );
      for (const s of sorted) {
        const found = s.exercises.find((e) => e.exerciseId === exerciseId);
        if (!found) continue;
        const done = found.sets.filter((set) => set.completed);
        if (done.length === 0) continue;

        if (found.trackingType === 'time') {
          return done.map((set) => `${set.seconds ?? 0}s`).join(' · ');
        }
        if (found.trackingType === 'bodyweight_reps') {
          return `BW × ${done.map((set) => set.reps ?? 0).join(', ')}`;
        }
        if (found.trackingType === 'assisted_or_weighted') {
          return done
            .map((set) => {
              const mod = set.addedOrAssistedKg ?? 0;
              const prefix = mod > 0 ? `+${mod}` : mod < 0 ? `${mod}` : 'BW';
              return `${prefix}×${set.reps ?? 0}`;
            })
            .join(', ');
        }
        const topWeight = Math.max(...done.map((set) => set.weightKg ?? 0));
        return `${topWeight}kg × ${done.map((set) => set.reps ?? 0).join(', ')}`;
      }
      return null;
    },
    [sessions],
  );

  const startWorkout = useCallback(
    (dayType: DayType) => {
      const items = generateWorkoutPlan({
        dayType,
        slots: PPL_SLOTS,
        gym,
        ladders,
        exercises: EXERCISES,
        sessions,
        readinessScore,
        breakAnalysis,
        phase: profile?.phase ?? 'foundation',
      });

      setActiveDraft({
        id: `session_${Date.now()}`,
        dayType,
        startedAt: new Date().toISOString(),
        readinessScore,
        items,
        swappedFromMap: {},
        painMap: {},
        formMap: {},
      });
    },
    [breakAnalysis, gym, ladders, profile?.phase, readinessScore, sessions],
  );

  const updateDraftSet = useCallback(
    (slotId: string, setIndex: number, patch: Partial<SetLog>) => {
      setActiveDraft((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          items: prev.items.map((item) => {
            if (item.slot.id !== slotId) return item;
            const nextSets = applySetUpdateWithCascade(
              item.prefillSets,
              setIndex,
              patch,
            );
            return { ...item, prefillSets: nextSets };
          }),
        };
      });
    },
    [],
  );

  const addDraftSet = useCallback((slotId: string) => {
    setActiveDraft((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        items: prev.items.map((item) => {
          if (item.slot.id !== slotId) return item;
          const last = item.prefillSets[item.prefillSets.length - 1];
          const newSet: SetLog = {
            ...last,
            setNumber: item.prefillSets.length + 1,
            completed: false,
          };
          return { ...item, prefillSets: [...item.prefillSets, newSet] };
        }),
      };
    });
  }, []);

  const removeDraftSet = useCallback((slotId: string, setIndex: number) => {
    setActiveDraft((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        items: prev.items.map((item) => {
          if (item.slot.id !== slotId || item.prefillSets.length <= 1) {
            return item;
          }
          const filtered = item.prefillSets
            .filter((_, idx) => idx !== setIndex)
            .map((s, idx) => ({ ...s, setNumber: idx + 1 }));
          return { ...item, prefillSets: filtered };
        }),
      };
    });
  }, []);

  const swapDraftExercise = useCallback(
    (slotId: string, newExerciseId: string, makeDefault?: boolean) => {
      const targetEx = EXERCISES.find((e) => e.id === newExerciseId);
      if (!targetEx) return;
      if (makeDefault) {
        void saveGym({
          ...gym,
          preferredSlotExercises: {
            ...(gym.preferredSlotExercises ?? {}),
            [slotId]: newExerciseId,
          },
        });
      }
      const slot = PPL_SLOTS.find((s) => s.id === slotId);
      const recentLogs = getRecentExerciseLogs(targetEx.id, sessions);
      const latestLog = recentLogs[0];
      const rec = evaluateDoubleProgression(
        targetEx,
        recentLogs,
        gym,
        slot?.repRange,
      );

      setActiveDraft((prev) => {
        if (!prev) return null;
        const nextSwapped = { ...prev.swappedFromMap };
        const items = prev.items.map((item) => {
          if (item.slot.id !== slotId) return item;
          if (!nextSwapped[slotId]) {
            nextSwapped[slotId] = item.exercise.id;
          }
          const newSets = buildPrefillSets(
            targetEx,
            item.targetSets,
            latestLog,
            rec,
            item.slot.repRange,
            item.slot.timeTargetSec,
          );
          return {
            ...item,
            exercise: targetEx,
            prefillSets: newSets,
            recommendation: rec,
          };
        });
        return {
          ...prev,
          items,
          swappedFromMap: nextSwapped,
        };
      });
    },
    [gym, saveGym, sessions],
  );

  const resetSlotPreference = useCallback(
    (slotId: string) => {
      if (!gym.preferredSlotExercises?.[slotId]) return;
      const nextPrefs = { ...gym.preferredSlotExercises };
      delete nextPrefs[slotId];
      const nextGym: GymProfile = {
        ...gym,
        preferredSlotExercises:
          Object.keys(nextPrefs).length > 0 ? nextPrefs : undefined,
      };
      void saveGym(nextGym);

      const slot = PPL_SLOTS.find((s) => s.id === slotId);
      if (!slot) return;
      const defaultEx = selectExerciseForSlot(slot, nextGym, ladders, EXERCISES);
      const recentLogs = getRecentExerciseLogs(defaultEx.id, sessions);
      const latestLog = recentLogs[0];
      const rec = evaluateDoubleProgression(
        defaultEx,
        recentLogs,
        nextGym,
        slot.repRange,
      );

      setActiveDraft((prev) => {
        if (!prev) return null;
        const nextSwapped = { ...prev.swappedFromMap };
        delete nextSwapped[slotId];
        const items = prev.items.map((item) => {
          if (item.slot.id !== slotId) return item;
          const newSets = buildPrefillSets(
            defaultEx,
            item.targetSets,
            latestLog,
            rec,
            item.slot.repRange,
            item.slot.timeTargetSec,
          );
          return {
            ...item,
            exercise: defaultEx,
            prefillSets: newSets,
            recommendation: rec,
          };
        });
        return {
          ...prev,
          items,
          swappedFromMap: nextSwapped,
        };
      });
    },
    [gym, ladders, saveGym, sessions],
  );

  const setPreferredSlotExercise = useCallback(
    (slotId: string, exerciseId: string | null) => {
      if (exerciseId === null) {
        resetSlotPreference(slotId);
        return;
      }
      const targetEx = EXERCISES.find((e) => e.id === exerciseId);
      if (!targetEx) return;
      const nextPrefs = {
        ...(gym.preferredSlotExercises ?? {}),
        [slotId]: exerciseId,
      };
      void saveGym({
        ...gym,
        preferredSlotExercises: nextPrefs,
      });

      const slot = PPL_SLOTS.find((s) => s.id === slotId);
      const recentLogs = getRecentExerciseLogs(targetEx.id, sessions);
      const latestLog = recentLogs[0];
      const rec = evaluateDoubleProgression(
        targetEx,
        recentLogs,
        gym,
        slot?.repRange,
      );

      setActiveDraft((prev) => {
        if (!prev) return null;
        const nextSwapped = { ...prev.swappedFromMap };
        const items = prev.items.map((item) => {
          if (item.slot.id !== slotId) return item;
          if (!nextSwapped[slotId]) {
            nextSwapped[slotId] = item.exercise.id;
          }
          const newSets = buildPrefillSets(
            targetEx,
            item.targetSets,
            latestLog,
            rec,
            item.slot.repRange,
            item.slot.timeTargetSec,
          );
          return {
            ...item,
            exercise: targetEx,
            prefillSets: newSets,
            recommendation: rec,
          };
        });
        return {
          ...prev,
          items,
          swappedFromMap: nextSwapped,
        };
      });
    },
    [gym, resetSlotPreference, saveGym, sessions],
  );

  const postponeDraftExercise = useCallback((slotId: string) => {
    setActiveDraft((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        items: postponeSlotToEnd(prev.items, slotId),
      };
    });
  }, []);

  const setDraftPain = useCallback(
    (slotId: string, joint: JointName | undefined) => {
      setActiveDraft((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          painMap: {
            ...prev.painMap,
            [slotId]: joint,
          },
        };
      });
    },
    [],
  );

  const setDraftFormQuality = useCallback(
    (slotId: string, quality: FormQuality) => {
      setActiveDraft((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          formMap: {
            ...prev.formMap,
            [slotId]: quality,
          },
        };
      });
    },
    [],
  );

  const discardWorkout = useCallback(() => {
    setActiveDraft(null);
    stopRestTimer();
    setRestDockOpen(false);
  }, [stopRestTimer]);

  const computeDraftLevelUps = useCallback(
    (draft: ActiveWorkoutDraft): { ladderId: LadderId; newLevel: number }[] => {
      const ups: { ladderId: LadderId; newLevel: number }[] = [];
      const seen = new Set<LadderId>();

      for (const item of draft.items) {
        const ladderId = item.exercise.ladderId;
        if (!ladderId || seen.has(ladderId)) continue;
        const completedSets = item.prefillSets.filter((s) => s.completed);
        if (completedSets.length === 0) continue;

        const maxLevel = getMaxLadderLevel(ladderId, EXERCISES);
        const log: ExerciseLog = {
          slotId: item.slot.id,
          exerciseId: item.exercise.id,
          trackingType: item.exercise.trackingType,
          sets: item.prefillSets,
          formQuality: draft.formMap?.[item.slot.id] ?? 'clean',
          painJoint: draft.painMap[item.slot.id],
        };
        const evalRec = evaluateLadderProgression(
          item.exercise,
          log,
          maxLevel,
          item.slot.repRange,
          item.slot.timeTargetSec,
        );
        if (
          evalRec.action === 'level_up' &&
          evalRec.nextLadderLevel !== undefined &&
          evalRec.nextLadderLevel > (ladders[ladderId] ?? 0)
        ) {
          seen.add(ladderId);
          ups.push({ ladderId, newLevel: evalRec.nextLadderLevel });
        }
      }
      return ups;
    },
    [ladders],
  );

  const previewLevelUps = useCallback(() => {
    if (!activeDraft) return [];
    return computeDraftLevelUps(activeDraft);
  }, [activeDraft, computeDraftLevelUps]);

  const completeActiveWorkout = useCallback(async () => {
    if (!activeDraft) return null;

    const exerciseLogs: ExerciseLog[] = activeDraft.items
      .map((item) => ({
        slotId: item.slot.id,
        exerciseId: item.exercise.id,
        trackingType: item.exercise.trackingType,
        sets: item.prefillSets.filter((s) => s.completed),
        formQuality: activeDraft.formMap?.[item.slot.id] ?? 'clean',
        painJoint: activeDraft.painMap[item.slot.id],
        swappedFromId: activeDraft.swappedFromMap[item.slot.id],
      }))
      .filter((log) => log.sets.length > 0 || Boolean(log.painJoint));

    const hasCompletedSet = exerciseLogs.some((l) => l.sets.length > 0);
    if (!hasCompletedSet) return null;

    const totalVolumeKg = computeSessionVolumeKg(
      exerciseLogs,
      profile?.weightKg ?? 75,
    );

    const session: WorkoutSession = {
      id: activeDraft.id,
      dateIso: getTodayIso(),
      startedAt: activeDraft.startedAt,
      completedAt: new Date().toISOString(),
      dayType: activeDraft.dayType,
      readinessScore: activeDraft.readinessScore,
      exercises: exerciseLogs,
      totalVolumeKg,
    };

    const levelUps = computeDraftLevelUps(activeDraft);
    const nextLadders: LadderState = { ...ladders };
    for (const up of levelUps) {
      nextLadders[up.ladderId] = up.newLevel;
    }

    if (!isDemoMode) {
      await saveSessionRecord(session);
      if (levelUps.length > 0) {
        await saveLaddersRecord(nextLadders);
      }
    }
    if (levelUps.length > 0) {
      setLadders(nextLadders);
    }

    setSessions((prev) => [session, ...prev]);

    if (profile) {
      const nextDay = getNextDayType(activeDraft.dayType);
      await saveProfile({ ...profile, nextDayType: nextDay, vacation: null });
    }

    setActiveDraft(null);
    stopRestTimer();
    setRestDockOpen(false);
    return { session, levelUps };
  }, [
    activeDraft,
    computeDraftLevelUps,
    isDemoMode,
    ladders,
    profile,
    saveProfile,
    stopRestTimer,
  ]);

  const exportBackup = useCallback(() => exportBackupJson(), []);

  const importBackup = useCallback(
    async (jsonText: string) => {
      setIsDemoMode(false);
      await importBackupJson(jsonText);
      setActiveDraft(null);
      await hydrateFromDb();
    },
    [hydrateFromDb],
  );

  const resetAllData = useCallback(async () => {
    setIsDemoMode(false);
    await clearAllAppData();
    clearVisionModelCache();
    if (typeof window !== 'undefined') {
      try {
        const staticKeys = [
          DRAFT_STORAGE_KEY,
          ...LEGACY_DRAFT_STORAGE_KEYS,
          REST_TIMER_STORAGE_KEY,
          'hc_posture_logs_v1',
          'hc_gemini_api_key_v1',
        ];
        for (const k of staticKeys) {
          window.localStorage.removeItem(k);
        }
        for (let i = window.localStorage.length - 1; i >= 0; i--) {
          const key = window.localStorage.key(i);
          if (key?.startsWith('hc_workout_checklist_v1_')) {
            window.localStorage.removeItem(key);
          }
        }
      } catch {
        // Ignore storage errors
      }
    }
    setActiveDraft(null);
    setRestTimer({ endsAtMs: null, totalSec: 90 });
    setRestDockOpen(false);
    await hydrateFromDb();
  }, [hydrateFromDb]);

  const value: AppContextValue = {
    ready,
    isDemoMode,
    profile,
    gym,
    ladders,
    sessions,
    bodyWeights,
    proteinLogs,
    nutritionTargets,
    sevenDayAvg,
    crowdLevel,
    setCrowdLevel,
    vacation,
    breakAnalysis,
    startVacation,
    endVacation,
    activeDraft,
    restEndsAtMs: restTimer.endsAtMs,
    restTotalSec: restTimer.totalSec,
    restDockVisible,
    startRestTimer,
    adjustRestTimer,
    stopRestTimer,
    openRestDock,
    closeRestDock,
    readinessScore,
    setReadinessScore,
    setLanguage,
    saveProfile,
    saveGym,
    setLadderLevel,
    switchCycleDay,
    switchActiveWorkoutDay,
    setTrainingPhase,
    logBodyWeight,
    logProteinDelta,
    addMealEntry,
    removeMealEntry,
    toggleCaloriesOnTrack,
    getLastSessionSummaryForExercise,
    startWorkout,
    updateDraftSet,
    addDraftSet,
    removeDraftSet,
    swapDraftExercise,
    setPreferredSlotExercise,
    resetSlotPreference,
    postponeDraftExercise,
    setDraftPain,
    setDraftFormQuality,
    discardWorkout,
    completeActiveWorkout,
    previewLevelUps,
    enterDemoMode,
    exitDemoMode,
    exportBackup,
    importBackup,
    resetAllData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
