import {
  CalendarOff,
  Check,
  ChevronRight,
  Clock,
  ExternalLink,
  Play,
  Scale,
  ShieldCheck,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { getTodayIso, useApp } from '../../app/AppContext';
import { buildExerciseVideoUrl, EXERCISES } from '../../data/exercises';
import { LADDER_META, PPL_SLOTS } from '../../data/program';
import {
  estimateWorkoutDuration,
  generateWorkoutPlan,
  getMaxLadderLevel,
} from '../../domain/coach';
import type {
  BreakReason,
  CrowdLevel,
  DayType,
  Exercise,
  LadderId,
  Language,
} from '../../domain/types';
import {
  ExerciseMovementViewer,
  ExerciseThumb,
} from '../../ui/ExerciseVisual';
import { MuscleDiagram } from '../../ui/MuscleDiagram';
import { PatternGlyph } from '../../ui/PatternGlyph';

const BREAK_REASONS: BreakReason[] = [
  'exams',
  'travel',
  'recovery',
  'minor_injury',
  'other',
];

export function TodayPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const lang = (i18n.language === 'en' ? 'en' : 'ar') as Language;

  const {
    profile,
    gym,
    ladders,
    sessions,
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
    readinessScore,
    setReadinessScore,
    setLadderLevel,
    switchCycleDay,
    logBodyWeight,
    logProteinDelta,
    toggleCaloriesOnTrack,
    startWorkout,
  } = useApp();

  const todayIso = getTodayIso();
  const [weightInput, setWeightInput] = useState<string>(
    profile ? String(profile.weightKg) : '74',
  );
  const [weightSavedFlag, setWeightSavedFlag] = useState(false);
  const [inspectExercise, setInspectExercise] = useState<Exercise | null>(null);
  const [activeLadderId, setActiveLadderId] = useState<LadderId | null>(null);

  // Break / Vacation modal state
  const [showBreakModal, setShowBreakModal] = useState(false);
  const [breakReason, setBreakReason] = useState<BreakReason>('exams');
  const [returnDateInput, setReturnDateInput] = useState('');

  const currentDay: DayType =
    activeDraft?.dayType ?? profile?.nextDayType ?? 'push';

  const todayPlan = useMemo(
    () =>
      generateWorkoutPlan({
        dayType: currentDay,
        slots: PPL_SLOTS,
        gym,
        ladders,
        exercises: EXERCISES,
        sessions,
        readinessScore,
        breakAnalysis,
      }),
    [currentDay, gym, ladders, sessions, readinessScore, breakAnalysis],
  );

  const durationEst = useMemo(
    () => estimateWorkoutDuration(todayPlan, crowdLevel),
    [todayPlan, crowdLevel],
  );

  const todayProtein = useMemo(
    () =>
      proteinLogs.find((p) => p.dateIso === todayIso) ?? {
        id: todayIso,
        dateIso: todayIso,
        proteinGrams: 0,
        caloriesOnTrack: false,
      },
    [proteinLogs, todayIso],
  );

  const proteinTarget = nutritionTargets?.proteinGrams ?? 150;
  const proteinPct = Math.min(
    100,
    Math.round((todayProtein.proteinGrams / Math.max(1, proteinTarget)) * 100),
  );

  const handleSaveWeight = async () => {
    const val = Number(weightInput);
    if (!Number.isFinite(val) || val < 30 || val > 250) return;
    await logBodyWeight(val, todayIso);
    setWeightSavedFlag(true);
    window.setTimeout(() => setWeightSavedFlag(false), 1800);
  };

  const handleStartOrResume = () => {
    if (!activeDraft) {
      startWorkout(currentDay);
    }
    navigate('/workout');
  };

  const handleConfirmBreak = async () => {
    await startVacation(breakReason, returnDateInput);
    setShowBreakModal(false);
    setReturnDateInput('');
  };

  const ladderEntries = Object.keys(LADDER_META) as LadderId[];

  const activeLadderRungs = useMemo(() => {
    if (!activeLadderId) return [];
    return EXERCISES.filter((ex) => ex.ladderId === activeLadderId).sort(
      (a, b) => (a.ladderLevel ?? 0) - (b.ladderLevel ?? 0),
    );
  }, [activeLadderId]);

  const rampDropPct = Math.round((1 - breakAnalysis.loadFactor) * 100);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Rest & Break / Vacation Manager Card */}
      <section className="surface-card rounded-[16px] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-[14px] font-medium">
            <CalendarOff
              size={18}
              strokeWidth={1.5}
              className={
                breakAnalysis.status === 'on_vacation'
                  ? 'text-[var(--accent)]'
                  : 'text-[var(--text-secondary)]'
              }
            />
            <span>{t('today.breakCardTitle')}</span>
          </div>

          {breakAnalysis.status === 'on_vacation' ? (
            <button
              type="button"
              onClick={() => void endVacation()}
              className="h-8 px-3 rounded-[8px] bg-[var(--accent)] text-[var(--accent-ink)] text-[12px] font-semibold"
            >
              {t('today.endBreakBtn')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowBreakModal(true)}
              className="h-8 px-3 rounded-[8px] surface-raised text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {t('today.takeBreakBtn')}
            </button>
          )}
        </div>

        {breakAnalysis.status === 'on_vacation' && vacation && (
          <div className="rounded-[12px] bg-[var(--bg-deepest)] border border-[var(--accent)]/40 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[13px] font-medium text-[var(--accent)]">
                {t('today.onVacationTitle', {
                  reason: t(`breakReasons.${vacation.reason}`),
                })}
              </span>
              <span className="font-mono-num text-[12px] text-[var(--text-muted)]">
                {t('today.vacationDays', {
                  days: breakAnalysis.daysSinceLast ?? 0,
                })}
              </span>
            </div>
            {vacation.returnDateIso && (
              <div className="text-[12px] text-[var(--text-secondary)]">
                {t('today.vacationReturnDate', {
                  date: vacation.returnDateIso,
                })}
              </div>
            )}
            <div className="surface-raised rounded-[10px] p-2.5 space-y-1">
              <div className="text-[12px] font-medium text-[var(--text-primary)]">
                {t('today.homeMiniTitle')}
              </div>
              <div className="text-[12px] text-[var(--text-secondary)]">
                {t('today.homeMiniItems')}
              </div>
            </div>
          </div>
        )}

        {breakAnalysis.status === 'trained_today' && (
          <p className="text-[13px] text-[var(--positive)]">
            {t('today.trainedTodayNotice')}
          </p>
        )}

        {breakAnalysis.status === 'rest_recommended' && (
          <p className="text-[13px] text-[var(--accent)]">
            {t('today.restRecommendedNotice', {
              count: breakAnalysis.consecutiveTrainingDays,
            })}
          </p>
        )}

        {(breakAnalysis.status === 'medium_ramp_in' ||
          breakAnalysis.status === 'long_reentry') && (
          <div className="rounded-[10px] bg-[var(--accent)]/10 border border-[var(--accent)]/35 p-2.5 flex items-start gap-2 text-[12px] text-[var(--accent)]">
            <ShieldCheck size={16} strokeWidth={1.5} className="shrink-0 mt-0.5" />
            <span>
              {t('today.rampInNotice', {
                days: breakAnalysis.daysSinceLast ?? 7,
                pct: rampDropPct,
              })}
            </span>
          </div>
        )}
      </section>

      {/* Hero Next Workout Card */}
      <section className="surface-card rounded-[16px] p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-[12px] surface-raised flex items-center justify-center text-[var(--accent)] shrink-0">
              <PatternGlyph kind={currentDay} className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="text-[12px] text-[var(--text-muted)]">
                {t('today.nextWorkout')}
              </div>
              <h1 className="text-[22px] font-semibold leading-snug">
                {t(`days.${currentDay}`)}
              </h1>
              <div className="text-[13px] text-[var(--text-secondary)]">
                {t('today.exercisesCount', { count: todayPlan.length })}
              </div>
            </div>
          </div>

          {!activeDraft && (
            <div className="flex gap-1 bg-[var(--bg-deepest)] p-1 rounded-[10px] border hairline-border">
              {(['push', 'pull', 'legs'] as DayType[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => void switchCycleDay(d)}
                  className={`h-8 px-2.5 rounded-[7px] text-[12px] font-medium transition-colors duration-150 ${
                    currentDay === d
                      ? 'bg-[var(--bg-raised)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                  }`}
                >
                  {d === 'push'
                    ? lang === 'ar'
                      ? 'دفع'
                      : 'Push'
                    : d === 'pull'
                      ? lang === 'ar'
                        ? 'سحب'
                        : 'Pull'
                      : lang === 'ar'
                        ? 'رجل'
                        : 'Legs'}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Estimated Duration + Gym Crowd Selector */}
        <div className="surface-raised rounded-[12px] p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Clock
                size={16}
                strokeWidth={1.5}
                className="text-[var(--accent)] shrink-0"
              />
              <span className="text-[13px] text-[var(--text-secondary)]">
                {t('today.estDurationLabel')}
              </span>
            </div>
            <span className="font-mono-num text-[16px] font-semibold text-[var(--accent)]">
              {t('today.durationRange', {
                min: durationEst.minMinutes,
                max: durationEst.maxMinutes,
              })}
            </span>
          </div>

          <div className="text-[11px] text-[var(--text-muted)]">
            {t('today.durationBreakdown', {
              warmup: durationEst.warmupMinutes,
              work: durationEst.workRestMinutes,
              cmin: durationEst.crowdBufferMin,
              cmax: durationEst.crowdBufferMax,
            })}
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t hairline-border">
            <span className="text-[12px] text-[var(--text-secondary)] inline-flex items-center gap-1.5">
              <Users size={14} strokeWidth={1.5} />
              <span>{t('today.crowdLabel')}</span>
            </span>
            <div className="grid grid-cols-3 gap-1.5 w-full sm:w-auto">
              {(
                [
                  { id: 'quiet', label: t('today.crowdQuiet') },
                  { id: 'moderate', label: t('today.crowdModerate') },
                  { id: 'busy', label: t('today.crowdBusy') },
                ] as { id: CrowdLevel; label: string }[]
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => void setCrowdLevel(c.id)}
                  className={`h-8 px-3 rounded-[7px] text-[12px] font-medium border transition-colors duration-150 ${
                    crowdLevel === c.id
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-ink)]'
                      : 'bg-[var(--bg-card)] border-[var(--border-hairline)] text-[var(--text-secondary)]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {durationEst.isBusyTip && (
            <p className="text-[12px] text-[var(--text-secondary)] pt-1">
              {t('today.busyTip')}
            </p>
          )}
        </div>

        {/* Readiness Selector */}
        <div className="surface-raised rounded-[12px] p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] text-[var(--text-secondary)]">
              {t('today.readinessLabel')}
            </span>
            <span className="font-mono-num text-[13px] font-medium text-[var(--accent)]">
              {readinessScore} / 5
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((score) => (
              <button
                key={score}
                type="button"
                disabled={Boolean(activeDraft)}
                onClick={() => setReadinessScore(score)}
                className={`h-9 rounded-[8px] font-mono-num text-[14px] font-medium border transition-colors duration-150 disabled:opacity-60 ${
                  readinessScore === score
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-ink)]'
                    : 'bg-[var(--bg-card)] border-[var(--border-hairline)] text-[var(--text-secondary)]'
                }`}
              >
                {score}
              </button>
            ))}
          </div>
          {readinessScore <= 2 && (
            <p className="text-[12px] text-[var(--accent)]">
              {t('today.readinessLowNote')}
            </p>
          )}
        </div>

        {/* Preview list of planned exercises with thumbnails */}
        <div>
          <div className="text-[11px] text-[var(--text-muted)] mb-2">
            {t('today.tapToInspect')}
          </div>
          <div className="divide-y divide-[var(--border-hairline)]">
            {todayPlan.map((item) => (
              <button
                key={item.slot.id}
                type="button"
                onClick={() => setInspectExercise(item.exercise)}
                className="w-full py-2.5 flex items-center justify-between gap-3 text-start hover:bg-[var(--bg-raised)]/40 rounded-[8px] px-1 transition-colors duration-150"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ExerciseThumb exercise={item.exercise} size="sm" />
                  <div className="min-w-0">
                    <span className="text-[14px] text-[var(--text-primary)] font-medium truncate block">
                      {item.exercise.name[lang]}
                    </span>
                    <span className="text-[12px] text-[var(--text-muted)]">
                      {t(`blocks.${item.slot.block}`)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-num text-[12px] text-[var(--text-secondary)]">
                    {item.targetSets} ×{' '}
                    {item.exercise.trackingType === 'time'
                      ? `${item.slot.timeTargetSec ?? item.exercise.timeTargetSec ?? 30}s`
                      : `${item.slot.repRange?.[0] ?? item.exercise.repRange?.[0] ?? 8}–${
                          item.slot.repRange?.[1] ??
                          item.exercise.repRange?.[1] ??
                          12
                        }`}
                  </span>
                  <ChevronRight
                    size={16}
                    strokeWidth={1.5}
                    className="text-[var(--text-muted)] icon-directional"
                  />
                </div>
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleStartOrResume}
          className="w-full h-12 rounded-[10px] bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-[15px] flex items-center justify-center gap-2 transition-opacity duration-150"
        >
          <Play size={18} strokeWidth={1.75} />
          <span>
            {activeDraft ? t('today.resumeWorkout') : t('today.startWorkout')}
          </span>
        </button>
      </section>

      {/* Nutrition & Bodyweight Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Protein & Calories Card */}
        <section className="surface-card rounded-[16px] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[14px] font-medium">
              <Utensils
                size={18}
                strokeWidth={1.5}
                className="text-[var(--text-secondary)]"
              />
              <span>{t('today.nutritionCard')}</span>
            </div>
            <span className="text-[12px] text-[var(--text-muted)] font-mono-num">
              {t('today.caloriesTarget', {
                kcal: nutritionTargets?.targetCalories ?? 2200,
              })}
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-[28px] font-medium leading-none">
              {todayProtein.proteinGrams}g
            </span>
            <span className="text-[13px] text-[var(--text-secondary)]">
              {t('today.proteinProgress', { target: proteinTarget })}
            </span>
          </div>

          <div className="h-2 rounded-full bg-[var(--bg-raised)] overflow-hidden">
            <div
              className="h-full bg-[var(--positive)] transition-[width] duration-200"
              style={{ width: `${proteinPct}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => void logProteinDelta(25, todayIso)}
              className="h-9 rounded-[8px] surface-raised font-mono-num text-[13px] font-medium text-[var(--text-primary)]"
            >
              <bdi dir="ltr">+25g</bdi>
            </button>
            <button
              type="button"
              onClick={() => void logProteinDelta(35, todayIso)}
              className="h-9 rounded-[8px] surface-raised font-mono-num text-[13px] font-medium text-[var(--text-primary)]"
            >
              <bdi dir="ltr">+35g</bdi>
            </button>
            <button
              type="button"
              onClick={() => void logProteinDelta(-15, todayIso)}
              className="h-9 rounded-[8px] surface-raised font-mono-num text-[13px] font-medium text-[var(--text-muted)]"
            >
              <bdi dir="ltr">-15g</bdi>
            </button>
          </div>

          <button
            type="button"
            onClick={() => void toggleCaloriesOnTrack(todayIso)}
            className={`w-full h-9 px-3 rounded-[8px] border text-[13px] font-medium flex items-center justify-between transition-colors duration-150 ${
              todayProtein.caloriesOnTrack
                ? 'bg-[var(--bg-raised)] border-[var(--positive)] text-[var(--positive)]'
                : 'surface-raised text-[var(--text-secondary)]'
            }`}
          >
            <span>{t('today.caloriesOnTrack')}</span>
            <Check size={16} strokeWidth={1.75} />
          </button>
        </section>

        {/* Bodyweight Card */}
        <section className="surface-card rounded-[16px] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[14px] font-medium">
              <Scale
                size={18}
                strokeWidth={1.5}
                className="text-[var(--text-secondary)]"
              />
              <span>{t('today.weightCard')}</span>
            </div>
            <span className="text-[12px] text-[var(--text-muted)] font-mono-num">
              {sevenDayAvg.sampleCount > 0
                ? t('today.samplesCount', { count: sevenDayAvg.sampleCount })
                : ''}
            </span>
          </div>

          <div>
            <div className="text-[12px] text-[var(--text-muted)]">
              {t('today.avg7Days')}
            </div>
            {sevenDayAvg.averageKg !== null ? (
              <div className="font-mono-num text-[28px] font-medium leading-tight">
                {sevenDayAvg.averageKg}{' '}
                <span className="text-[14px] text-[var(--text-secondary)]">
                  kg
                </span>
              </div>
            ) : (
              <div className="text-[14px] text-[var(--text-secondary)] pt-1">
                {t('today.noAvgYet')}
              </div>
            )}
          </div>

          <div className="flex gap-2 items-end pt-1">
            <label className="flex-1 space-y-1">
              <span className="text-[12px] text-[var(--text-muted)] block">
                {t('today.todayWeight')}
              </span>
              <input
                type="number"
                step="0.1"
                inputMode="decimal"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="w-full h-10 px-3 rounded-[8px] surface-raised font-mono-num text-[16px] sm:text-[15px] outline-none focus:border-[var(--accent)]"
              />
            </label>
            <button
              type="button"
              onClick={() => void handleSaveWeight()}
              className="h-10 px-4 rounded-[8px] bg-[var(--bg-raised)] border border-[var(--border-strong)] text-[13px] font-medium text-[var(--text-primary)]"
            >
              {weightSavedFlag ? (
                <Check
                  size={16}
                  strokeWidth={1.75}
                  className="text-[var(--positive)]"
                />
              ) : (
                t('today.saveWeight')
              )}
            </button>
          </div>
        </section>
      </div>

      {/* Calisthenics & Core Ladders Strip */}
      <section className="surface-card rounded-[16px] p-4 space-y-3">
        <div>
          <h2 className="text-[15px] font-medium">{t('today.laddersTitle')}</h2>
          <p className="text-[12px] text-[var(--text-muted)]">
            {t('today.laddersHint')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {ladderEntries.map((id) => {
            const current = ladders[id] ?? 0;
            const max = getMaxLadderLevel(id, EXERCISES);
            const activeEx = EXERCISES.find(
              (ex) => ex.ladderId === id && (ex.ladderLevel ?? 0) === current,
            );
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveLadderId(id)}
                className="surface-raised rounded-[12px] p-3 space-y-2 text-start hover:border-[var(--border-strong)] transition-colors duration-150"
              >
                <div className="flex items-center gap-2.5">
                  {activeEx && <ExerciseThumb exercise={activeEx} size="sm" />}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-medium truncate">
                        {LADDER_META[id].name[lang]}
                      </span>
                      <span className="font-mono-num text-[12px] text-[var(--accent)] shrink-0">
                        {t('today.levelLabel', { level: current })}
                      </span>
                    </div>
                    <div className="text-[12px] text-[var(--text-secondary)] truncate mt-0.5">
                      {activeEx?.name[lang] ?? ''}
                    </div>
                  </div>
                </div>
                <div className="flex gap-1">
                  {Array.from({ length: max + 1 }, (_, lvl) => (
                    <div
                      key={lvl}
                      className={`h-1.5 flex-1 rounded-full ${
                        lvl <= current
                          ? 'bg-[var(--accent)]'
                          : 'bg-[var(--bg-card)]'
                      }`}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Sessions */}
      <section className="surface-card rounded-[16px] p-4 space-y-3">
        <h2 className="text-[15px] font-medium">{t('today.recentSessions')}</h2>
        {sessions.length === 0 ? (
          <p className="text-[13px] text-[var(--text-secondary)]">
            {t('today.noSessions')}
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]">
            {sessions.slice(0, 5).map((s) => {
              const setsCount = s.exercises.reduce(
                (acc, ex) => acc + ex.sets.length,
                0,
              );
              return (
                <div
                  key={s.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-[13px]"
                >
                  <div>
                    <div className="font-medium text-[var(--text-primary)]">
                      {t(`days.${s.dayType}`)}
                    </div>
                    <div className="font-mono-num text-[12px] text-[var(--text-muted)]">
                      {s.dateIso} ·{' '}
                      {t('today.setsCompleted', { count: setsCount })}
                    </div>
                  </div>
                  <div className="font-mono-num text-[13px] text-[var(--text-secondary)]">
                    {s.totalVolumeKg} {t('today.volumeUnit')}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Start Vacation / Break Modal */}
      {showBreakModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md surface-card rounded-t-[20px] sm:rounded-[16px] p-5 space-y-4 pb-safe">
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-semibold">
                {t('today.breakModalTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setShowBreakModal(false)}
                className="h-9 w-9 rounded-[8px] surface-raised flex items-center justify-center"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            <div className="space-y-2">
              <span className="text-[13px] text-[var(--text-secondary)] block">
                {t('today.breakReasonLabel')}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {BREAK_REASONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setBreakReason(r)}
                    className={`h-10 px-3 rounded-[9px] border text-[13px] font-medium text-start transition-colors duration-150 ${
                      breakReason === r
                        ? 'bg-[var(--bg-raised)] border-[var(--accent)] text-[var(--text-primary)]'
                        : 'surface-raised text-[var(--text-secondary)]'
                    }`}
                  >
                    {t(`breakReasons.${r}`)}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1.5">
              <span className="text-[13px] text-[var(--text-secondary)]">
                {t('today.breakReturnLabel')}
              </span>
              <input
                type="date"
                value={returnDateInput}
                onChange={(e) => setReturnDateInput(e.target.value)}
                className="w-full h-11 px-3 rounded-[10px] surface-raised text-[16px] sm:text-[14px] outline-none"
              />
            </label>

            <button
              type="button"
              onClick={() => void handleConfirmBreak()}
              className="w-full h-12 rounded-[10px] bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-[15px]"
            >
              {t('today.confirmBreakBtn')}
            </button>
          </div>
        </div>
      )}

      {/* Inspect Exercise Modal */}
      {inspectExercise && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-lg surface-card rounded-t-[20px] sm:rounded-[16px] p-5 space-y-4 max-h-[90vh] overflow-y-auto pb-safe">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[18px] font-semibold">
                  {inspectExercise.name[lang]}
                </h3>
                <div className="text-[13px] text-[var(--text-secondary)]">
                  {inspectExercise.primaryMuscles[lang]}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectExercise(null)}
                className="h-9 w-9 rounded-[8px] surface-raised flex items-center justify-center shrink-0"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            <ExerciseMovementViewer exercise={inspectExercise} />
            <MuscleDiagram regions={inspectExercise.muscleRegions} />

            <div className="space-y-2">
              <h4 className="text-[13px] font-medium text-[var(--positive)]">
                {t('workout.infoCues')}
              </h4>
              <ul className="space-y-1.5 text-[14px] text-[var(--text-primary)] list-disc ps-5">
                {inspectExercise.cues[lang].map((cue) => (
                  <li key={cue}>{cue}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="text-[13px] font-medium text-[var(--negative)]">
                {t('workout.infoMistakes')}
              </h4>
              <ul className="space-y-1.5 text-[14px] text-[var(--text-secondary)] list-disc ps-5">
                {inspectExercise.mistakes[lang].map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>

            <a
              href={buildExerciseVideoUrl(inspectExercise)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-10 rounded-[10px] surface-raised text-[var(--text-secondary)] font-medium text-[13px] flex items-center justify-center gap-2"
            >
              <span>{t('workout.watchVideo')}</span>
              <ExternalLink size={15} strokeWidth={1.5} />
            </a>
          </div>
        </div>
      )}

      {/* Ladder Roadmap Modal */}
      {activeLadderId && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-lg surface-card rounded-t-[20px] sm:rounded-[16px] p-5 space-y-4 max-h-[88vh] overflow-y-auto pb-safe">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[18px] font-semibold">
                  {LADDER_META[activeLadderId].name[lang]}
                </h3>
                <p className="text-[12px] text-[var(--text-muted)]">
                  {t('today.laddersHint')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveLadderId(null)}
                className="h-9 w-9 rounded-[8px] surface-raised flex items-center justify-center shrink-0"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            <div className="space-y-2.5">
              {activeLadderRungs.map((ex) => {
                const lvl = ex.ladderLevel ?? 0;
                const currentLvl = ladders[activeLadderId] ?? 0;
                const isCurrent = lvl === currentLvl;
                const isPassed = lvl < currentLvl;

                return (
                  <div
                    key={ex.id}
                    className={`rounded-[12px] p-3 border space-y-2 ${
                      isCurrent
                        ? 'bg-[var(--bg-raised)] border-[var(--accent)]'
                        : 'bg-[var(--bg-deepest)] border-[var(--border-hairline)]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <ExerciseThumb exercise={ex} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono-num text-[11px] px-2 py-0.5 rounded-[6px] surface-card text-[var(--accent)]">
                            {t('today.levelLabel', { level: lvl })}
                          </span>
                          {isCurrent && (
                            <span className="text-[11px] px-2 py-0.5 rounded-[6px] bg-[var(--accent)]/15 text-[var(--accent)] font-medium">
                              {t('today.currentLevelTag')}
                            </span>
                          )}
                          {isPassed && (
                            <Check
                              size={14}
                              strokeWidth={2}
                              className="text-[var(--positive)]"
                            />
                          )}
                        </div>
                        <div className="text-[14px] font-medium mt-1">
                          {ex.name[lang]}
                        </div>
                        <div className="text-[12px] text-[var(--text-secondary)]">
                          {ex.trackingType === 'time'
                            ? t('today.targetCriteriaTime', {
                                sets: ex.defaultSets,
                                sec: ex.timeTargetSec ?? 30,
                              })
                            : t('today.targetCriteriaReps', {
                                sets: ex.defaultSets,
                                maxRep: ex.repRange?.[1] ?? 10,
                              })}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setInspectExercise(ex)}
                        className="h-8 px-2.5 rounded-[7px] surface-card text-[12px] text-[var(--text-secondary)]"
                      >
                        {t('workout.showForm')}
                      </button>
                      {!isCurrent && (
                        <button
                          type="button"
                          onClick={() => void setLadderLevel(activeLadderId, lvl)}
                          className="h-8 px-3 rounded-[7px] surface-card border border-[var(--border-strong)] text-[12px] font-medium text-[var(--text-primary)]"
                        >
                          {t('today.setLevelBtn')}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
