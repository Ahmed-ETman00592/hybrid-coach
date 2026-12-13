import {
  Activity,
  ArrowLeftRight,
  ArrowUpRight,
  CalendarOff,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Dumbbell,
  Flame,
  History,
  Play,
  Scale,
  ShieldCheck,
  TrendingUp,
  Wind,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { getTodayIso, useApp } from '../../app/AppContext';
import { EXERCISES } from '../../data/exercises';
import { DAY_SEQUENCE, PPL_SLOTS } from '../../data/program';
import {
  computeExerciseProgress,
  computeMuscleRecoveryAndBalance,
  generateWorkoutPlan,
  getSwapAlternatives,
  normalizeDayType,
} from '../../domain/coach';
import type {
  BreakReason,
  DayType,
  ExerciseGroup,
  ExerciseProgressPoint,
  Language,
} from '../../domain/types';
import {
  ExerciseTechniquePanel,
  ExerciseThumb,
} from '../../ui/ExerciseVisual';
import { MuscleDiagram } from '../../ui/MuscleDiagram';
import { PatternGlyph } from '../../ui/PatternGlyph';
import {
  getPostureStreakCount,
  isPostureDoneToday,
  PostureResetModal,
} from './PostureResetModal';

const BREAK_REASONS: BreakReason[] = [
  'exams',
  'travel',
  'recovery',
  'minor_injury',
  'other',
];

function MiniSparkline({ points }: { points: ExerciseProgressPoint[] }) {
  if (points.length < 2) return null;
  const values = points.map((p) => p.topWeightKg);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);

  const w = 104;
  const h = 32;
  const pad = 4;

  const coords = values.map((v, i) => {
    const x = pad + (i / Math.max(1, values.length - 1)) * (w - pad * 2);
    const y = h - pad - ((v - min) / span) * (h - pad * 2);
    return { x, y };
  });

  const pathD = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className="shrink-0"
      aria-hidden="true"
    >
      <path
        d={pathD}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {coords.map((c, idx) => (
        <circle
          key={idx}
          cx={c.x}
          cy={c.y}
          r={idx === coords.length - 1 ? 3 : 2}
          fill={idx === coords.length - 1 ? 'var(--positive)' : 'var(--accent)'}
        />
      ))}
    </svg>
  );
}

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
    sevenDayAvg,
    nutritionTargets,
    vacation,
    breakAnalysis,
    startVacation,
    endVacation,
    activeDraft,
    switchCycleDay,
    switchActiveWorkoutDay,
    setPreferredSlotExercise,
    setTrainingPhase,
    startWorkout,
  } = useApp();

  const todayIso = getTodayIso();
  const telemetryRef = useRef<HTMLElement | null>(null);

  const [inspectSlotId, setInspectSlotId] = useState<string | null>(null);
  const [showPostureModal, setShowPostureModal] = useState(false);
  const [postureDoneToday, setPostureDoneToday] = useState(() =>
    typeof window !== 'undefined' ? isPostureDoneToday(getTodayIso()) : false,
  );
  const [postureStreak, setPostureStreak] = useState(() =>
    typeof window !== 'undefined' ? getPostureStreakCount() : 0,
  );

  const [showBreakModal, setShowBreakModal] = useState(false);
  const [breakReason, setBreakReason] = useState<BreakReason>('exams');
  const [returnDateInput, setReturnDateInput] = useState('');

  // Integrated Telemetry Logs state
  const [telemetryTab, setTelemetryTab] = useState<'trends' | 'sessions'>(
    'trends',
  );
  const [dayFilter, setDayFilter] = useState<'all' | ExerciseGroup>('all');
  const [showAllTrends, setShowAllTrends] = useState(false);
  const [showAllSessions, setShowAllSessions] = useState(false);
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(
    null,
  );

  const currentDay: DayType = normalizeDayType(
    activeDraft?.dayType ?? profile?.nextDayType,
  );
  const activePhase = profile?.phase ?? 'foundation';

  const exerciseById = useMemo(
    () => new Map(EXERCISES.map((ex) => [ex.id, ex])),
    [],
  );

  const todayPlan = useMemo(() => {
    if (activeDraft && activeDraft.dayType === currentDay) {
      return activeDraft.items;
    }
    return generateWorkoutPlan({
      dayType: currentDay,
      slots: PPL_SLOTS,
      gym,
      ladders,
      exercises: EXERCISES,
      sessions,
      readinessScore: 4,
      breakAnalysis,
      phase: activePhase,
    });
  }, [activeDraft, currentDay, gym, ladders, sessions, breakAnalysis, activePhase]);

  const recoverySummary = useMemo(
    () => computeMuscleRecoveryAndBalance(sessions, EXERCISES),
    [sessions],
  );

  const progressSeries = useMemo(
    () => computeExerciseProgress(sessions, EXERCISES),
    [sessions],
  );

  const filteredSeries = useMemo(() => {
    if (dayFilter === 'all') return progressSeries;
    return progressSeries.filter((s) => s.exercise.dayGroup === dayFilter);
  }, [progressSeries, dayFilter]);

  const visibleSeries = showAllTrends
    ? filteredSeries
    : filteredSeries.slice(0, 4);

  const sortedSessions = useMemo(
    () =>
      [...sessions].sort((a, b) => b.completedAt.localeCompare(a.completedAt)),
    [sessions],
  );

  const visibleSessions = showAllSessions
    ? sortedSessions
    : sortedSessions.slice(0, 4);

  const thisWeekCount = useMemo(() => {
    const todayMs = Date.parse(todayIso);
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    return sessions.filter((s) => {
      const ms = Date.parse(s.dateIso);
      return Number.isFinite(ms) && todayMs - ms <= sevenDaysMs;
    }).length;
  }, [sessions, todayIso]);

  const inspectItem = useMemo(
    () => todayPlan.find((it) => it.slot.id === inspectSlotId) ?? null,
    [todayPlan, inspectSlotId],
  );

  const inspectAlts = useMemo(
    () =>
      inspectItem
        ? getSwapAlternatives(
            inspectItem.exercise,
            gym,
            EXERCISES,
            inspectItem.slot.candidateIds,
          )
        : [],
    [inspectItem, gym],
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

  const calTarget = nutritionTargets?.targetCalories ?? 2200;
  const proteinTarget = nutritionTargets?.proteinGrams ?? 140;
  const currentCalories = todayProtein.caloriesEstimated ?? 0;
  const currentProtein = todayProtein.proteinGrams ?? 0;
  const remainingCalories = calTarget - currentCalories;
  const calPct = Math.min(
    100,
    Math.round((currentCalories / Math.max(1, calTarget)) * 100),
  );
  const proteinPct = Math.min(
    100,
    Math.round((currentProtein / Math.max(1, proteinTarget)) * 100),
  );

  const handleSelectDay = (day: DayType) => {
    if (day === currentDay) return;
    if (!activeDraft) {
      void switchCycleDay(day);
      return;
    }
    const doneSets = activeDraft.items.reduce(
      (acc, it) => acc + it.prefillSets.filter((s) => s.completed).length,
      0,
    );
    if (doneSets > 0 && !window.confirm(t('today.confirmSwitchActiveDay'))) {
      return;
    }
    void switchActiveWorkoutDay(day);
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

  const ledClass = activeDraft
    ? 'scada-led-active'
    : breakAnalysis.status === 'on_vacation' ||
        breakAnalysis.status === 'rest_recommended'
      ? 'scada-led-warn'
      : 'scada-led-ready';

  const statusLabel = activeDraft
    ? t('scada.statusActive')
    : breakAnalysis.status === 'on_vacation'
      ? t('scada.statusVacation')
      : breakAnalysis.status === 'rest_recommended'
        ? t('scada.statusRecovery')
        : t('scada.statusReady');

  return (
    <div className="space-y-4">
      {/* 1. SCADA System Status Strip */}
      <header className="scada-panel scada-grid-bg rounded-[14px] px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className={`scada-led ${ledClass}`} aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-[12px] font-semibold truncate">
              {statusLabel}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] font-mono-num truncate">
              {activePhase === 'build'
                ? t('app.phaseBuild')
                : t('app.phaseFoundation')}{' '}
              · {t('scada.totalSessionsTag', { count: sessions.length })}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/nutrition')}
            className="h-8 px-2.5 rounded-[8px] surface-raised text-[11px] font-medium text-[var(--accent)] hover:border-[var(--accent)] inline-flex items-center gap-1"
          >
            <Flame size={13} strokeWidth={1.75} />
            <span>{t('scada.openNutrition')}</span>
          </button>

          {breakAnalysis.status !== 'on_vacation' && (
            <button
              type="button"
              title={t('today.takeBreakBtn')}
              aria-label={t('today.takeBreakBtn')}
              onClick={() => setShowBreakModal(true)}
              className="h-8 w-8 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <CalendarOff size={15} strokeWidth={1.5} />
            </button>
          )}
        </div>
      </header>

      {/* Conditional Exception Alerts */}
      {breakAnalysis.status === 'on_vacation' && vacation && (
        <div className="rounded-[12px] bg-[var(--bg-card)] border border-[var(--warning)]/40 px-3.5 py-2.5 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-[12px] text-[var(--warning)] min-w-0">
            <CalendarOff size={15} strokeWidth={1.6} className="shrink-0" />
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
            className="h-8 px-3 rounded-[8px] btn-accent text-[12px] font-semibold shrink-0"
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

      {breakAnalysis.status === 'rest_recommended' && (
        <div className="rounded-[12px] bg-[var(--warning)]/10 border border-[var(--warning)]/35 px-3.5 py-2.5 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-[12px] text-[var(--warning)] min-w-0">
            <Wind size={15} strokeWidth={1.6} className="shrink-0" />
            <span>{t('today.restDayRecommended')}</span>
          </div>
          <button
            type="button"
            onClick={() => setShowPostureModal(true)}
            className="h-8 px-3 rounded-[8px] btn-accent text-[11px] font-semibold shrink-0"
          >
            {t('posture.startBtn')}
          </button>
        </div>
      )}

      {/* 2. SCADA 4-Tile Telemetry KPI Grid */}
      <section className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => navigate('/nutrition')}
          className="scada-panel rounded-[14px] p-3 text-start space-y-2 hover:border-[var(--accent)] transition-colors duration-150"
        >
          <div className="flex items-center justify-between gap-1 text-[11px] text-[var(--text-muted)]">
            <span className="truncate">
              {remainingCalories < 0
                ? t('scada.kpiFuelOver')
                : t('scada.kpiFuelLeft')}
            </span>
            <Flame
              size={13}
              strokeWidth={1.75}
              className={
                remainingCalories < 0
                  ? 'text-[var(--warning)]'
                  : 'text-[var(--accent)]'
              }
            />
          </div>
          <div className="flex items-baseline justify-between gap-1">
            <span
              className={`font-mono-num text-[22px] font-semibold leading-none ${
                remainingCalories < 0
                  ? 'text-[var(--warning)]'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              <bdi dir="ltr">
                {remainingCalories < 0
                  ? `+${Math.abs(remainingCalories)}`
                  : remainingCalories}
              </bdi>
            </span>
            <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
              <bdi dir="ltr">/{calTarget}</bdi>
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--bg-deepest)] overflow-hidden">
            <div
              className={`gauge-fill ${
                remainingCalories < 0
                  ? 'bg-[var(--warning)]'
                  : 'bg-[var(--accent)]'
              }`}
              style={{ transform: `scaleX(${calPct / 100})` }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/nutrition')}
          className="scada-panel rounded-[14px] p-3 text-start space-y-2 hover:border-[var(--accent)] transition-colors duration-150"
        >
          <div className="flex items-center justify-between gap-1 text-[11px] text-[var(--text-muted)]">
            <span className="truncate">{t('scada.kpiProtein')}</span>
            <span className="font-mono-num text-[11px] text-[var(--positive)]">
              {proteinPct}%
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-1">
            <span className="font-mono-num text-[22px] font-semibold leading-none">
              <bdi dir="ltr">{currentProtein}g</bdi>
            </span>
            <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
              <bdi dir="ltr">/{proteinTarget}g</bdi>
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--bg-deepest)] overflow-hidden">
            <div
              className={`gauge-fill ${
                proteinPct >= 90 ? 'bg-[var(--positive)]' : 'bg-[var(--accent)]'
              }`}
              style={{ transform: `scaleX(${proteinPct / 100})` }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/nutrition')}
          className="scada-panel rounded-[14px] p-3 text-start space-y-1.5 hover:border-[var(--accent)] transition-colors duration-150"
        >
          <div className="flex items-center justify-between gap-1 text-[11px] text-[var(--text-muted)]">
            <span className="truncate">{t('scada.kpiWeight7d')}</span>
            <Scale
              size={13}
              strokeWidth={1.75}
              className="text-[var(--text-secondary)]"
            />
          </div>
          <div className="font-mono-num text-[21px] font-semibold leading-none pt-0.5">
            {sevenDayAvg.averageKg ?? profile?.weightKg ?? '—'}{' '}
            <span className="text-[12px] text-[var(--text-muted)]">kg</span>
          </div>
          <div className="text-[11px] text-[var(--text-muted)] truncate">
            {sevenDayAvg.sampleCount > 0
              ? t('today.samplesCount', { count: sevenDayAvg.sampleCount })
              : t('today.noAvgYet')}
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            telemetryRef.current?.scrollIntoView({ behavior: 'smooth' })
          }
          className="scada-panel rounded-[14px] p-3 text-start space-y-1.5 hover:border-[var(--accent)] transition-colors duration-150"
        >
          <div className="flex items-center justify-between gap-1 text-[11px] text-[var(--text-muted)]">
            <span className="truncate">{t('scada.kpiBalance')}</span>
            <Activity
              size={13}
              strokeWidth={1.75}
              className="text-[var(--positive)]"
            />
          </div>
          <div className="font-mono-num text-[21px] font-semibold leading-none pt-0.5 text-[var(--positive)]">
            <bdi dir="ltr">
              {recoverySummary.pullSets7d}:{recoverySummary.pushSets7d}
            </bdi>
          </div>
          <div className="text-[11px] text-[var(--text-muted)] truncate font-mono-num">
            {t('scada.weekSessionsTag', { count: thisWeekCount })}
          </div>
        </button>
      </section>

      {/* 3. SCADA Mission Console (Next Workout + Launch) */}
      <section className="scada-panel rounded-[16px] p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-[11px] bg-[var(--bg-deepest)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--accent)] shrink-0">
              <PatternGlyph kind={currentDay} className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                <span className="text-[var(--accent)] font-medium">
                  {t('scada.missionConsole')}
                </span>
                <span>·</span>
                <span className="truncate">{t('today.rollingCycleTag')}</span>
              </div>
              <h1 className="text-[19px] sm:text-[21px] font-semibold leading-snug truncate">
                {t(`days.${currentDay}`)}
              </h1>
            </div>
          </div>
        </div>

        {/* Always-available Day Switcher + Phase Toggle */}
        <div className="space-y-2">
          <div className="grid grid-cols-4 gap-1 bg-[var(--bg-deepest)] p-1 rounded-[10px] border hairline-border">
            {DAY_SEQUENCE.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleSelectDay(d)}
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

          <div className="grid grid-cols-2 gap-1.5 bg-[var(--bg-deepest)] p-1 rounded-[10px] border hairline-border">
            {(['foundation', 'build'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => void setTrainingPhase(p)}
                className={`h-8 px-2 rounded-[7px] text-[11px] font-medium truncate transition-colors duration-150 ${
                  activePhase === p
                    ? 'bg-[var(--bg-raised)] text-[var(--accent)] border border-[var(--accent)]/40'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {p === 'foundation'
                  ? t('today.phaseFoundationShort')
                  : t('today.phaseBuildShort')}
              </button>
            ))}
          </div>
        </div>

        {/* Primary On-Demand Workout Launch CTA */}
        <button
          type="button"
          onClick={handleStartOrResume}
          className="w-full h-12 rounded-[11px] btn-accent font-semibold text-[15px] flex items-center justify-center gap-2"
        >
          <Play size={18} strokeWidth={1.75} />
          <span>
            {activeDraft ? t('today.resumeWorkout') : t('today.startWorkout')}
          </span>
        </button>

        {/* Compact Exercise Manifest */}
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] mb-2">
            <span>{t('today.tapToInspect')}</span>
            <span className="font-mono-num">
              {t('today.exercisesCount', { count: todayPlan.length })}
            </span>
          </div>

          <div className="divide-y divide-[var(--border-hairline)]">
            {todayPlan.map((item) => {
              const altsCount = getSwapAlternatives(
                item.exercise,
                gym,
                EXERCISES,
                item.slot.candidateIds,
              ).length;
              return (
                <button
                  key={item.slot.id}
                  type="button"
                  onClick={() => setInspectSlotId(item.slot.id)}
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

                  <div className="flex items-center gap-1.5 shrink-0">
                    {altsCount > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-[6px] surface-raised text-[var(--accent)] font-medium inline-flex items-center gap-1">
                        <ArrowLeftRight size={10} strokeWidth={1.75} />
                        <span>{t('today.altsBadge', { count: altsCount })}</span>
                      </span>
                    )}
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
              );
            })}
          </div>

          <div className="mt-2.5 pt-2.5 border-t hairline-border flex items-center gap-1.5 text-[12px] text-[var(--positive)]">
            <Activity size={14} strokeWidth={1.75} />
            <span>{t('today.mobilityFooter')}</span>
          </div>
        </div>
      </section>

      {/* 4. SCADA Body Recovery Schematic (72h) + 5-Min Posture Reset */}
      <section className="scada-panel scada-grid-bg rounded-[16px] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[14px] font-semibold">
            <Activity
              size={16}
              strokeWidth={1.75}
              className="text-[var(--accent)]"
            />
            <span>{t('scada.bodySchematic')}</span>
          </div>
          <span className="font-mono-num text-[11px] px-2 py-0.5 rounded-[6px] surface-raised text-[var(--positive)]">
            {t('progress.pullPushTag', {
              pull: recoverySummary.pullSets7d,
              push: recoverySummary.pushSets7d,
            })}
          </span>
        </div>

        <MuscleDiagram recoveryMap={recoverySummary.regionStatus} />

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-[10px] bg-[var(--bg-deepest)] border hairline-border p-2">
            <div className="text-[11px] text-[var(--text-muted)]">
              {t('progress.postureSets7d')}
            </div>
            <div className="font-mono-num text-[16px] font-semibold text-[var(--accent)]">
              {recoverySummary.postureSets7d}
            </div>
          </div>
          <div className="rounded-[10px] bg-[var(--bg-deepest)] border hairline-border p-2">
            <div className="text-[11px] text-[var(--text-muted)]">
              {t('progress.coreSets7d')}
            </div>
            <div className="font-mono-num text-[16px] font-semibold text-[var(--positive)]">
              {recoverySummary.coreSets7d}
            </div>
          </div>
          <div className="rounded-[10px] bg-[var(--bg-deepest)] border hairline-border p-2">
            <div className="text-[11px] text-[var(--text-muted)]">
              {t('progress.pullRatio7d')}
            </div>
            <div className="font-mono-num text-[16px] font-semibold">
              {recoverySummary.pullToPushRatio}×
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowPostureModal(true)}
          className="w-full rounded-[12px] bg-[var(--bg-deepest)] border hairline-border hover:border-[var(--accent)] p-3 flex items-center justify-between gap-3 text-start transition-colors duration-150"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-[9px] flex items-center justify-center shrink-0 ${
                postureDoneToday
                  ? 'bg-[var(--positive)]/15 text-[var(--positive)]'
                  : 'bg-[var(--accent)]/15 text-[var(--accent)]'
              }`}
            >
              <Wind size={17} strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold truncate">
                {t('posture.cardTitle')}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] truncate">
                {postureDoneToday
                  ? t('posture.doneToday')
                  : t('posture.cardSubtitle')}
              </div>
            </div>
          </div>
          <span className="font-mono-num text-[11px] px-2 py-1 rounded-[6px] surface-raised text-[var(--accent)] shrink-0">
            {postureStreak}d
          </span>
        </button>
      </section>

      {/* 5. Integrated Performance Telemetry Drill-Down */}
      <section
        ref={telemetryRef}
        className="scada-panel rounded-[16px] p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-[14px] font-semibold">
            <TrendingUp
              size={16}
              strokeWidth={1.75}
              className="text-[var(--accent)]"
            />
            <span>{t('scada.telemetryLogs')}</span>
          </div>

          <div className="grid grid-cols-2 gap-1 bg-[var(--bg-deepest)] p-1 rounded-[9px] border hairline-border">
            <button
              type="button"
              onClick={() => setTelemetryTab('trends')}
              className={`h-7 px-2.5 rounded-[6px] text-[11px] font-medium transition-colors duration-150 ${
                telemetryTab === 'trends'
                  ? 'bg-[var(--bg-raised)] text-[var(--accent)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {t('scada.trendsTab')}
            </button>
            <button
              type="button"
              onClick={() => setTelemetryTab('sessions')}
              className={`h-7 px-2.5 rounded-[6px] text-[11px] font-medium transition-colors duration-150 ${
                telemetryTab === 'sessions'
                  ? 'bg-[var(--bg-raised)] text-[var(--accent)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {t('scada.sessionsTab')}
            </button>
          </div>
        </div>

        {telemetryTab === 'trends' ? (
          <div className="space-y-3">
            <div className="flex gap-1.5 flex-wrap">
              {(
                [
                  { id: 'all', label: t('library.all') },
                  { id: 'push', label: t('groups.push') },
                  { id: 'pull', label: t('groups.pull') },
                  { id: 'legs', label: t('groups.legs') },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setDayFilter(tab.id);
                    setShowAllTrends(false);
                  }}
                  className={`h-7 px-2.5 rounded-[7px] text-[11px] font-medium transition-colors duration-150 ${
                    dayFilter === tab.id
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'surface-raised text-[var(--text-secondary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {filteredSeries.length === 0 ? (
              <div className="rounded-[12px] bg-[var(--bg-deepest)] border hairline-border p-3.5 text-[12px] text-[var(--text-secondary)]">
                {t('progress.noWeightData')}
              </div>
            ) : (
              <div className="space-y-2">
                {visibleSeries.map((item) => (
                  <div
                    key={item.exercise.id}
                    className="rounded-[12px] bg-[var(--bg-deepest)] border hairline-border p-2.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ExerciseThumb exercise={item.exercise} size="sm" />
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-[13px] font-medium truncate">
                          {item.exercise.name[lang]}
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap font-mono-num text-[11px]">
                          <span className="text-[var(--text-primary)] font-semibold">
                            <bdi dir="ltr">
                              {item.latestWeightKg > 0
                                ? `${item.latestWeightKg} kg × ${item.latestReps}`
                                : `${item.latestReps} ${
                                    item.exercise.trackingType === 'time'
                                      ? 's'
                                      : 'reps'
                                  }`}
                            </bdi>
                          </span>
                          {item.deltaKg !== 0 && (
                            <span
                              className={`inline-flex items-center text-[10px] px-1.5 py-0.5 rounded-[5px] ${
                                item.deltaKg > 0
                                  ? 'bg-[var(--positive)]/15 text-[var(--positive)]'
                                  : 'bg-[var(--negative)]/15 text-[var(--negative)]'
                              }`}
                            >
                              <ArrowUpRight size={11} strokeWidth={2} />
                              <bdi dir="ltr">
                                {item.deltaKg > 0
                                  ? `+${item.deltaKg}`
                                  : item.deltaKg}{' '}
                                kg
                              </bdi>
                            </span>
                          )}
                          {item.est1RM > 0 && (
                            <span className="text-[10px] text-[var(--text-muted)]">
                              1RM ~{item.est1RM}kg
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <MiniSparkline points={item.points} />
                  </div>
                ))}

                {filteredSeries.length > 4 && (
                  <button
                    type="button"
                    onClick={() => setShowAllTrends((v) => !v)}
                    className="w-full h-9 rounded-[9px] surface-raised text-[12px] font-medium text-[var(--accent)]"
                  >
                    {showAllTrends
                      ? t('scada.showLess')
                      : t('scada.showAll', { count: filteredSeries.length })}
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {sortedSessions.length === 0 ? (
              <div className="rounded-[12px] bg-[var(--bg-deepest)] border hairline-border p-3.5 text-[12px] text-[var(--text-secondary)]">
                {t('today.noSessions')}
              </div>
            ) : (
              <>
                {visibleSessions.map((s) => {
                  const expanded = expandedSessionId === s.id;
                  const setsCount = s.exercises.reduce(
                    (acc, ex) => acc + ex.sets.length,
                    0,
                  );
                  return (
                    <div
                      key={s.id}
                      className="rounded-[12px] bg-[var(--bg-deepest)] border hairline-border overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSessionId(expanded ? null : s.id)
                        }
                        className="w-full p-3 flex items-center justify-between gap-2.5 text-start"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-[8px] surface-raised flex items-center justify-center text-[var(--accent)] shrink-0">
                            <Dumbbell size={15} strokeWidth={1.6} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold truncate">
                              {t(`days.${s.dayType}`)}
                            </div>
                            <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
                              <bdi dir="ltr">{s.dateIso}</bdi> ·{' '}
                              {t('today.setsCompleted', { count: setsCount })}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono-num text-[12px] text-[var(--text-secondary)]">
                            <bdi dir="ltr">{s.totalVolumeKg} kg</bdi>
                          </span>
                          {expanded ? (
                            <ChevronUp size={15} strokeWidth={1.5} />
                          ) : (
                            <ChevronDown size={15} strokeWidth={1.5} />
                          )}
                        </div>
                      </button>

                      {expanded && (
                        <div className="px-3 pb-3 pt-2 border-t hairline-border space-y-1.5 bg-[var(--bg-card)]">
                          {s.exercises.map((exLog) => {
                            const ex = exerciseById.get(exLog.exerciseId);
                            const summary = exLog.sets
                              .map((st) => {
                                if (exLog.trackingType === 'time') {
                                  return `${st.seconds ?? 0}s`;
                                }
                                if (exLog.trackingType === 'weight_reps') {
                                  return `${st.weightKg ?? 0}×${st.reps ?? 0}`;
                                }
                                if (exLog.trackingType === 'assisted_or_weighted') {
                                  const mod = st.addedOrAssistedKg ?? 0;
                                  const prefix =
                                    mod > 0 ? `+${mod}` : mod < 0 ? `${mod}` : 'BW';
                                  return `${prefix}×${st.reps ?? 0}`;
                                }
                                return `BW×${st.reps ?? 0}`;
                              })
                              .join(' · ');

                            return (
                              <div
                                key={`${s.id}_${exLog.slotId}_${exLog.exerciseId}`}
                                className="flex items-center justify-between gap-2 text-[11px]"
                              >
                                <span className="text-[var(--text-primary)] truncate">
                                  {ex?.name[lang] ?? exLog.exerciseId}
                                </span>
                                <span className="font-mono-num text-[var(--text-secondary)] shrink-0">
                                  <bdi dir="ltr">{summary}</bdi>
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}

                {sortedSessions.length > 4 && (
                  <button
                    type="button"
                    onClick={() => setShowAllSessions((v) => !v)}
                    className="w-full h-9 rounded-[9px] surface-raised text-[12px] font-medium text-[var(--accent)] inline-flex items-center justify-center gap-1.5"
                  >
                    <History size={13} strokeWidth={1.6} />
                    <span>
                      {showAllSessions
                        ? t('scada.showLess')
                        : t('scada.showAll', { count: sortedSessions.length })}
                    </span>
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </section>

      {/* Start Vacation / Break Modal */}
      {showBreakModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md surface-card rounded-t-[20px] sm:rounded-[16px] p-5 space-y-4 pb-safe-modal">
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

      {/* Inspect Exercise Technique & Direct Gym Alternatives Modal */}
      {inspectItem && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-lg surface-card rounded-t-[20px] sm:rounded-[16px] p-5 space-y-4 max-h-[90dvh] overflow-y-auto pb-safe-modal">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[18px] font-semibold">
                  {inspectItem.exercise.name[lang]}
                </h3>
                <div className="text-[13px] text-[var(--text-secondary)]">
                  {inspectItem.exercise.primaryMuscles[lang]}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectSlotId(null)}
                className="h-9 w-9 rounded-[8px] surface-raised flex items-center justify-center shrink-0"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            {/* Direct Swap Strip right inside Today modal */}
            <div className="rounded-[12px] bg-[var(--bg-deepest)] border hairline-border p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--accent)]">
                  <ArrowLeftRight size={13} strokeWidth={1.75} />
                  <span>{t('today.swapDirectTitle')}</span>
                </div>
                {gym.preferredSlotExercises?.[inspectItem.slot.id] && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreferredSlotExercise(inspectItem.slot.id, null)
                    }
                    className="text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] underline"
                  >
                    {t('workout.restoreDefault')}
                  </button>
                )}
              </div>

              {inspectAlts.length === 0 ? (
                <div className="text-[12px] text-[var(--text-muted)]">
                  {t('workout.noAlternatives')}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-1.5 max-h-44 overflow-y-auto">
                  {inspectAlts.map((alt) => (
                    <button
                      key={alt.id}
                      type="button"
                      onClick={() =>
                        setPreferredSlotExercise(inspectItem.slot.id, alt.id)
                      }
                      className="w-full p-2 rounded-[9px] surface-raised hover:border-[var(--accent)] text-start flex items-center gap-2.5 transition-colors duration-150"
                    >
                      <ExerciseThumb exercise={alt} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-medium truncate">
                          {alt.name[lang]}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] truncate">
                          {alt.machineHint?.[lang] ?? alt.primaryMuscles[lang]}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <ExerciseTechniquePanel exercise={inspectItem.exercise} />
          </div>
        </div>
      )}

      {showPostureModal && (
        <PostureResetModal
          todayIso={todayIso}
          onClose={() => setShowPostureModal(false)}
          onCompleted={() => {
            setPostureDoneToday(true);
            setPostureStreak(getPostureStreakCount());
          }}
        />
      )}
    </div>
  );
}
