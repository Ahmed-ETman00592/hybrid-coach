import { Check, Play, Scale, Utensils } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { getTodayIso, useApp } from '../../app/AppContext';
import { EXERCISES } from '../../data/exercises';
import { LADDER_META, PPL_SLOTS } from '../../data/program';
import { getMaxLadderLevel, generateWorkoutPlan } from '../../domain/coach';
import type { DayType, LadderId, Language } from '../../domain/types';
import { PatternGlyph } from '../../ui/PatternGlyph';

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
    activeDraft,
    readinessScore,
    setReadinessScore,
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
      }),
    [currentDay, gym, ladders, sessions, readinessScore],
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

  const ladderEntries = Object.keys(LADDER_META) as LadderId[];

  return (
    <div className="space-y-5">
      {/* Hero Next Workout Card */}
      <section className="surface-card rounded-[16px] p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-[12px] surface-raised flex items-center justify-center text-[var(--accent)] shrink-0">
              <PatternGlyph kind={currentDay} className="w-6 h-6" />
            </div>
            <div>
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

        {/* Preview list of planned exercises */}
        <div className="divide-y divide-[var(--border-hairline)]">
          {todayPlan.map((item) => (
            <div
              key={item.slot.id}
              className="py-2 flex items-center justify-between gap-3 text-[13px]"
            >
              <div className="min-w-0">
                <span className="text-[var(--text-primary)] font-medium truncate block">
                  {item.exercise.name[lang]}
                </span>
                <span className="text-[12px] text-[var(--text-muted)]">
                  {t(`blocks.${item.slot.block}`)}
                </span>
              </div>
              <span className="font-mono-num text-[12px] text-[var(--text-secondary)] shrink-0">
                {item.targetSets} ×{' '}
                {item.exercise.trackingType === 'time'
                  ? `${item.slot.timeTargetSec ?? item.exercise.timeTargetSec ?? 30}s`
                  : `${item.slot.repRange?.[0] ?? item.exercise.repRange?.[0] ?? 8}–${
                      item.slot.repRange?.[1] ??
                      item.exercise.repRange?.[1] ??
                      12
                    }`}
              </span>
            </div>
          ))}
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
          <div className="flex items-center justify-between">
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
          <div className="flex items-center justify-between">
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
                className="w-full h-10 px-3 rounded-[8px] surface-raised font-mono-num text-[15px] outline-none focus:border-[var(--accent)]"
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
        <h2 className="text-[15px] font-medium">{t('today.laddersTitle')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {ladderEntries.map((id) => {
            const current = ladders[id] ?? 0;
            const max = getMaxLadderLevel(id, EXERCISES);
            const activeEx = EXERCISES.find(
              (ex) => ex.ladderId === id && (ex.ladderLevel ?? 0) === current,
            );
            return (
              <div
                key={id}
                className="surface-raised rounded-[12px] p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium">
                    {LADDER_META[id].name[lang]}
                  </span>
                  <span className="font-mono-num text-[12px] text-[var(--accent)]">
                    {t('today.levelLabel', { level: current })}
                  </span>
                </div>
                <div className="text-[12px] text-[var(--text-secondary)] truncate">
                  {activeEx?.name[lang] ?? ''}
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
              </div>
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
                      {s.dateIso} · {t('today.setsCompleted', { count: setsCount })}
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
    </div>
  );
}
