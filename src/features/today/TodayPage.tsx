import {
  CalendarOff,
  Check,
  ChevronRight,
  Play,
  Scale,
  ShieldCheck,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { getTodayIso, useApp } from '../../app/AppContext';
import { EXERCISES } from '../../data/exercises';
import { DAY_SEQUENCE, PPL_SLOTS } from '../../data/program';
import { generateWorkoutPlan, normalizeDayType } from '../../domain/coach';
import type {
  BreakReason,
  DayType,
  Exercise,
  Language,
} from '../../domain/types';
import {
  ExerciseTechniquePanel,
  ExerciseThumb,
} from '../../ui/ExerciseVisual';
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
    vacation,
    breakAnalysis,
    startVacation,
    endVacation,
    activeDraft,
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

  const [showBreakModal, setShowBreakModal] = useState(false);
  const [breakReason, setBreakReason] = useState<BreakReason>('exams');
  const [returnDateInput, setReturnDateInput] = useState('');

  const currentDay: DayType = normalizeDayType(
    activeDraft?.dayType ?? profile?.nextDayType,
  );

  const todayPlan = useMemo(
    () =>
      generateWorkoutPlan({
        dayType: currentDay,
        slots: PPL_SLOTS,
        gym,
        ladders,
        exercises: EXERCISES,
        sessions,
        readinessScore: 4,
        breakAnalysis,
      }),
    [currentDay, gym, ladders, sessions, breakAnalysis],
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

  const rampDropPct = Math.round((1 - breakAnalysis.loadFactor) * 100);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Compact Break / Re-entry Alert ONLY when relevant */}
      {breakAnalysis.status === 'on_vacation' && vacation && (
        <div className="rounded-[12px] bg-[var(--bg-card)] border border-[var(--accent)]/40 px-3.5 py-2.5 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-[12px] text-[var(--accent)] min-w-0">
            <CalendarOff size={16} strokeWidth={1.6} className="shrink-0" />
            <span className="truncate font-medium">
              {t('today.onVacationTitle', {
                reason: t(`breakReasons.${vacation.reason}`),
              })}{' '}
              · {t('today.vacationDays', { days: breakAnalysis.daysSinceLast ?? 0 })}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void endVacation()}
            className="h-8 px-3 rounded-[8px] bg-[var(--accent)] text-[var(--accent-ink)] text-[12px] font-semibold shrink-0"
          >
            {t('today.endBreakBtn')}
          </button>
        </div>
      )}

      {(breakAnalysis.status === 'medium_ramp_in' ||
        breakAnalysis.status === 'long_reentry') && (
        <div className="rounded-[12px] bg-[var(--accent)]/10 border border-[var(--accent)]/35 px-3.5 py-2.5 flex items-center gap-2 text-[12px] text-[var(--accent)]">
          <ShieldCheck size={16} strokeWidth={1.5} className="shrink-0" />
          <span>
            {t('today.rampInNotice', {
              days: breakAnalysis.daysSinceLast ?? 7,
              pct: rampDropPct,
            })}
          </span>
        </div>
      )}

      {/* Hero Next Workout Card FIRST */}
      <section className="surface-card rounded-[16px] p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-[12px] surface-raised flex items-center justify-center text-[var(--accent)] shrink-0">
              <PatternGlyph kind={currentDay} className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="text-[12px] text-[var(--text-muted)]">
                {t('today.nextWorkout')}
              </div>
              <h1 className="text-[20px] sm:text-[22px] font-semibold leading-snug truncate">
                {t(`days.${currentDay}`)}
              </h1>
            </div>
          </div>

          {breakAnalysis.status !== 'on_vacation' && (
            <button
              type="button"
              title={t('today.takeBreakBtn')}
              aria-label={t('today.takeBreakBtn')}
              onClick={() => setShowBreakModal(true)}
              className="h-9 w-9 rounded-[9px] surface-raised flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0"
            >
              <CalendarOff size={16} strokeWidth={1.5} />
            </button>
          )}
        </div>

        {!activeDraft && (
          <div className="grid grid-cols-4 gap-1 bg-[var(--bg-deepest)] p-1 rounded-[10px] border hairline-border">
            {DAY_SEQUENCE.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => void switchCycleDay(d)}
                className={`h-8 px-1.5 rounded-[7px] text-[12px] font-medium transition-colors duration-150 truncate ${
                  currentDay === d
                    ? 'bg-[var(--bg-raised)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                }`}
              >
                {t(`daysShort.${d}`)}
              </button>
            ))}
          </div>
        )}

        {/* BIG Start Workout CTA right near top */}
        <button
          type="button"
          onClick={handleStartOrResume}
          className="w-full h-12 rounded-[11px] bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-[15px] flex items-center justify-center gap-2 transition-opacity duration-150"
        >
          <Play size={18} strokeWidth={1.75} />
          <span>
            {activeDraft ? t('today.resumeWorkout') : t('today.startWorkout')}
          </span>
        </button>

        {/* Compact Preview of Today's 6 Exercises */}
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] mb-2">
            <span>{t('today.tapToInspect')}</span>
            <span className="font-mono-num">
              {t('today.exercisesCount', { count: todayPlan.length })}
            </span>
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
                    <span className="text-[12px] text-[var(--text-muted)] truncate block">
                      {item.exercise.machineHint?.[lang] ??
                        t(`blocks.${item.slot.block}`)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-num text-[12px] text-[var(--text-secondary)]">
                    {item.targetSets} ×{' '}
                    {item.exercise.trackingType === 'time'
                      ? `${item.slot.timeTargetSec ?? item.exercise.timeTargetSec ?? 35}s`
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

          <div className="mt-2.5 pt-2.5 border-t hairline-border flex items-center gap-1.5 text-[12px] text-[var(--positive)]">
            <Sparkles size={14} strokeWidth={1.75} />
            <span>{t('today.mobilityFooter')}</span>
          </div>
        </div>
      </section>

      {/* Lightweight Nutrition & Bodyweight Grid */}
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

      {/* Inspect Exercise Technique Modal */}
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

            <ExerciseTechniquePanel exercise={inspectExercise} />
          </div>
        </div>
      )}
    </div>
  );
}
