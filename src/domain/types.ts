export type Language = 'ar' | 'en';

export type Sex = 'male' | 'female';

export type Goal = 'recomp' | 'lean_cut' | 'lean_bulk';

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active';

export type ExerciseGroup = 'push' | 'pull' | 'legs' | 'core';

export type DayType = 'upper_a' | 'lower_a' | 'upper_b' | 'lower_b';

export type ExerciseBlock = 'primary' | 'skill' | 'accessory' | 'core';

export type MovementPattern =
  | 'horizontal_push'
  | 'vertical_push'
  | 'chest_fly'
  | 'dip_pattern'
  | 'lateral_shoulder'
  | 'triceps_iso'
  | 'vertical_pull'
  | 'horizontal_pull'
  | 'rear_delt'
  | 'biceps_iso'
  | 'forearm_iso'
  | 'traps_iso'
  | 'posterior_chain'
  | 'squat_pattern'
  | 'hinge_pattern'
  | 'quad_iso'
  | 'single_leg'
  | 'hamstring_iso'
  | 'hip_iso'
  | 'calf_iso'
  | 'core_general'
  | 'core_stability'
  | 'core_flexion'
  | 'core_antirotation';

export type EquipmentId =
  | 'bodyweight'
  | 'pullup_bar'
  | 'dip_station'
  | 'dumbbells'
  | 'barbell'
  | 'cable'
  | 'machines'
  | 'bench'
  | 'bands';

export type TrackingType =
  | 'weight_reps'
  | 'bodyweight_reps'
  | 'assisted_or_weighted'
  | 'time';

export type LadderId =
  | 'pullup'
  | 'dip'
  | 'pushup'
  | 'legs'
  | 'core_stability'
  | 'core_flexion'
  | 'core_antirotation';

export type JointName = 'shoulder' | 'elbow' | 'wrist' | 'lower_back' | 'knee';

export type MuscleRegion =
  | 'chest'
  | 'shoulders'
  | 'triceps'
  | 'lats'
  | 'upper_back'
  | 'biceps'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'abs'
  | 'obliques'
  | 'lower_back'
  | 'forearms';

export interface LocalizedText {
  ar: string;
  en: string;
}

export interface LocalizedList {
  ar: string[];
  en: string[];
}

export interface Exercise {
  id: string;
  name: LocalizedText;
  machineHint?: LocalizedText;
  dayGroup: ExerciseGroup;
  pattern: MovementPattern;
  equipment: EquipmentId[];
  trackingType: TrackingType;
  ladderId?: LadderId;
  ladderLevel?: number;
  defaultSets: number;
  repRange?: [number, number];
  timeTargetSec?: number;
  restSeconds: number;
  primaryMuscles: LocalizedText;
  muscleRegions: MuscleRegion[];
  gif: string;
  thumb: string;
  tempo: LocalizedText;
  breathing: LocalizedText;
  cues: LocalizedList;
  mistakes: LocalizedList;
  jointStress: JointName[];
  videoSearchQuery: string;
}

export interface MobilityStretch {
  id: string;
  name: LocalizedText;
  durationSec: number;
  gif: string;
  thumb: string;
  cue: LocalizedText;
}

export interface WarmupDrill {
  id: string;
  name: LocalizedText;
  prescription: LocalizedText;
  durationSec: number;
  gif: string;
  thumb: string;
  cue: LocalizedText;
}

export interface WarmupPlan {
  raise: LocalizedText;
  raiseDurationSec: number;
  raiseGif: string;
  raiseThumb: string;
  drills: WarmupDrill[];
  potentiateNote: LocalizedText;
}

export interface CardioFinisher {
  title: LocalizedText;
  durationMin: number;
  cue: LocalizedText;
  intensityTag: LocalizedText;
  gif: string;
  thumb: string;
}

export interface ExerciseProgressPoint {
  dateIso: string;
  topWeightKg: number;
  bestReps: number;
  est1RM: number;
}

export interface ExerciseProgressSeries {
  exercise: Exercise;
  latestWeightKg: number;
  latestReps: number;
  deltaKg: number;
  est1RM: number;
  points: ExerciseProgressPoint[];
}

export interface ProgramSlot {
  id: string;
  dayType: DayType;
  block: ExerciseBlock;
  pattern: MovementPattern;
  ladderId?: LadderId;
  candidateIds: string[];
  sets: number;
  foundationSets?: number;
  minPhase?: 'build';
  repRange?: [number, number];
  timeTargetSec?: number;
  restSeconds: number;
}

export interface EquipmentIncrements {
  machine: number;
  cable: number;
  dumbbell: number;
  barbell: number;
}

export interface GymProfile {
  id: string;
  equipment: EquipmentId[];
  increments: EquipmentIncrements;
  preferredSlotExercises?: Record<string, string>;
  gymProfileVersion?: number;
  updatedAt: string;
}

export type CrowdLevel = 'quiet' | 'moderate' | 'busy';

export type BreakReason =
  | 'exams'
  | 'travel'
  | 'recovery'
  | 'minor_injury'
  | 'other';

export interface VacationState {
  active: boolean;
  startedAtIso: string;
  returnDateIso?: string;
  reason: BreakReason;
}

export interface UserProfile {
  id: string;
  name: string;
  language: Language;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  goal: Goal;
  activityLevel: ActivityLevel;
  daysPerWeek: 3 | 4 | 5;
  nextDayType: DayType;
  phase: 'foundation' | 'build' | 'skills';
  crowdLevel?: CrowdLevel;
  vacation?: VacationState | null;
  createdAt: string;
  updatedAt: string;
}

export type LadderState = Record<LadderId, number>;

export interface SetLog {
  setNumber: number;
  weightKg?: number;
  addedOrAssistedKg?: number;
  reps?: number;
  seconds?: number;
  rpe: number;
  completed: boolean;
}

export type FormQuality = 'clean' | 'okay' | 'shaky';

export interface ExerciseLog {
  slotId: string;
  exerciseId: string;
  trackingType: TrackingType;
  sets: SetLog[];
  formQuality?: FormQuality;
  painJoint?: JointName;
  swappedFromId?: string;
  notes?: string;
}

export interface WorkoutSession {
  id: string;
  dateIso: string;
  startedAt: string;
  completedAt: string;
  dayType: DayType;
  readinessScore?: number;
  exercises: ExerciseLog[];
  totalVolumeKg: number;
}

export interface BodyWeightLog {
  id: string;
  dateIso: string;
  weightKg: number;
}

export interface LoggedMealEntry {
  id: string;
  label: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  createdAt: string;
  source: 'nlp' | 'visual' | 'vision' | 'quick';
}

export interface ProteinLog {
  id: string;
  dateIso: string;
  proteinGrams: number;
  caloriesOnTrack: boolean;
  caloriesEstimated?: number;
  carbsGrams?: number;
  fatGrams?: number;
  waterLiters?: number;
  meals?: LoggedMealEntry[];
}

export type MuscleRecoveryState = 'fresh' | 'recovering' | 'fatigued';

export interface MuscleRegionStatus {
  state: MuscleRecoveryState;
  hoursSince: number | null;
  weeklySets: number;
}

export interface MuscleRecoverySummary {
  regionStatus: Record<MuscleRegion, MuscleRegionStatus>;
  pullSets7d: number;
  pushSets7d: number;
  postureSets7d: number;
  coreSets7d: number;
  pullToPushRatio: number;
  balanceStatus: 'optimal' | 'push_heavy' | 'needs_core' | 'no_data';
}

export interface NutritionTargets {
  bmr: number;
  tdee: number;
  targetCalories: number;
  proteinGrams: number;
  fatGrams: number;
  carbsGrams: number;
  waterLiters: number;
}

export type RecommendationAction =
  | 'increase_weight'
  | 'hold_and_add_rep'
  | 'hold_for_form'
  | 'deload_for_form'
  | 'deload_weight'
  | 'level_up'
  | 'keep_building'
  | 'pain_caution'
  | 'baseline';

export interface CoachRecommendation {
  action: RecommendationAction;
  suggestedWeightKg?: number;
  deltaKg?: number;
  nextLadderLevel?: number;
  reasonKey: string;
  reasonParams?: Record<string, string | number>;
}

export interface PlannedSlotExercise {
  slot: ProgramSlot;
  exercise: Exercise;
  targetSets: number;
  maxRpe: number;
  prefillSets: SetLog[];
  recommendation: CoachRecommendation;
}

export interface BackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  profile: UserProfile | null;
  gym: GymProfile | null;
  ladders: LadderState;
  sessions: WorkoutSession[];
  bodyWeights: BodyWeightLog[];
  proteinLogs: ProteinLog[];
}

export interface DurationEstimate {
  minMinutes: number;
  maxMinutes: number;
  warmupMinutes: number;
  workRestMinutes: number;
  crowdBufferMin: number;
  crowdBufferMax: number;
  isBusyTip: boolean;
}

export type BreakStatusKind =
  | 'on_vacation'
  | 'trained_today'
  | 'rest_recommended'
  | 'normal'
  | 'short_break'
  | 'medium_ramp_in'
  | 'long_reentry';

export interface BreakAnalysis {
  status: BreakStatusKind;
  daysSinceLast: number | null;
  consecutiveTrainingDays: number;
  setReduction: number;
  loadFactor: number;
  maxRpeCap: number;
}
