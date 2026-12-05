import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Minus,
  Play,
  Plus,
  ShieldCheck,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../app/AppContext';
import { EXERCISES } from '../../data/exercises';
import { LADDER_META } from '../../data/program';
import {
  computeSessionVolumeKg,
  getEquipmentIncrement,
  getSwapAlternatives,
} from '../../domain/coach';
import type {
  FormQuality,
  JointName,
  Language,
  PlannedSlotExercise,
} from '../../domain/types';
import {
  ExerciseInlineStrip,
  ExerciseThumb,
} from '../../ui/ExerciseVisual';
import { PatternGlyph } from '../../ui/PatternGlyph';
import { RestTimerBar } from './RestTimerBar';

const JOINTS: JointName[] = [
  'shoulder',
  'elbow',
  'wrist',
  'lower_back',
  'knee',
];

function formatElapsed(startedAtIso: string, nowMs: number): string {
  const startMs = Date.parse(startedAtIso);
  if (!Number.isFinite(startMs)) return '00:00';
  const sec = Math.max(0, Math.floor((nowMs - startMs) / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function WorkoutPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const lang = (i18n.language === 'en' ? 'en' : 'ar') as Language;

  const {
    profile,
    gym,
    activeDraft,
    getLastSessionSummaryForExercise,
    startWorkout,
    updateDraftSet,
    addDraftSet,
    swapDraftExercise,
    setDraftPain,
    setDraftFormQuality,
    discardWorkout,
    completeActiveWorkout,
    previewLevelUps,
  } = useApp();

  const [endsAtMs, setEndsAtMs] = useState<number | null>(null);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Photos & cues are VISIBLE by default so Ahmed never has to click to see an exercise
  const [collapsedForms, setCollapsedForms] = useState<Record<string, boolean>>(
    {},
  );
  const [warmupOpen, setWarmupOpen] = useState(false);
  const [warmupChecks, setWarmupChecks] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);

  // Hold stopwatch state for 'time' exercises: { key: "slotId:setIdx", startedAtMs }
  const [holdClock, setHoldClock] = useState<{
    key: string;
    startedAtMs: number;
  } | null>(null);
  const [holdElapsedSec, setHoldElapsedSec] = useState(0);

  // Modals
  const [swapTarget, setSwapTarget] = useState<PlannedSlotExercise | null>(
    null,
  );
  const [painTargetSlotId, setPainTargetSlotId] = useState<string | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [saveWarning, setSaveWarning] = useState<string | null>(null);

  // Elapsed workout clock (timestamp-safe)
  useEffect(() => {
    if (!activeDraft) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeDraft?.id]);

  // Request WakeLock while an active workout is open
  useEffect(() => {
    if (!activeDraft) return;
    let sentinel: { release: () => Promise<void> } | null = null;
    let cancelled = false;

    const acquire = async () => {
      try {
        const nav = navigator as Navigator & {
          wakeLock?: {
            request: (type: 'screen') => Promise<{ release: () => Promise<void> }>;
          };
        };
        if (nav.wakeLock) {
          const s = await nav.wakeLock.request('screen');
          if (!cancelled) {
            sentinel = s;
            setWakeLockActive(true);
          } else {
            await s.release();
          }
        }
      } catch {
        setWakeLockActive(false);
      }
    };

    void acquire();
    return () => {
      cancelled = true;
      setWakeLockActive(false);
      if (sentinel) {
        void sentinel.release().catch(() => {});
      }
    };
  }, [activeDraft?.id]);

  // Tick hold stopwatch when active
  useEffect(() => {
    if (!holdClock) {
      setHoldElapsedSec(0);
      return;
    }
    const tick = () => {
      setHoldElapsedSec(
        Math.max(0, Math.floor((Date.now() - holdClock.startedAtMs) / 1000)),
      );
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [holdClock]);

  if (!activeDraft) {
    const nextDay = profile?.nextDayType ?? 'push';
    return (
      <div className="surface-card rounded-[16px] p-5 text-center space-y-4">
        <div className="w-12 h-12 rounded-[12px] surface-raised mx-auto flex items-center justify-center text-[var(--accent)]">
          <PatternGlyph kind={nextDay} className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h1 className="text-[20px] font-semibold">{t(`days.${nextDay}`)}</h1>
          <p className="text-[14px] text-[var(--text-secondary)]">
            {t('today.nextWorkout')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => startWorkout(nextDay)}
          className="h-12 px-6 rounded-[10px] bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-[15px] inline-flex items-center gap-2"
        >
          <Play size={18} strokeWidth={1.75} />
          <span>{t('today.startWorkout')}</span>
        </button>
      </div>
    );
  }

  const allCollapsed = activeDraft.items.every(
    (item) => collapsedForms[item.slot.id],
  );

  const toggleAllForms = () => {
    const nextValue = !allCollapsed;
    const nextMap: Record<string, boolean> = {};
    for (const item of activeDraft.items) {
      nextMap[item.slot.id] = nextValue;
    }
    setCollapsedForms(nextMap);
  };

  const toggleForm = (slotId: string) => {
    setCollapsedForms((prev) => ({ ...prev, [slotId]: !prev[slotId] }));
  };

  const handleToggleComplete = (
    item: PlannedSlotExercise,
    setIndex: number,
    currentlyCompleted: boolean,
  ) => {
    const nextDone = !currentlyCompleted;
    updateDraftSet(item.slot.id, setIndex, { completed: nextDone });
    if (nextDone) {
      setEndsAtMs(Date.now() + item.slot.restSeconds * 1000);
    }
  };

  const handleToggleHoldClock = (
    item: PlannedSlotExercise,
    setIndex: number,
  ) => {
    const key = `${item.slot.id}:${setIndex}`;
    if (holdClock && holdClock.key === key) {
      const finalSec = Math.max(
        1,
        Math.round((Date.now() - holdClock.startedAtMs) / 1000),
      );
      updateDraftSet(item.slot.id, setIndex, {
        seconds: finalSec,
        completed: true,
      });
      setHoldClock(null);
      setEndsAtMs(Date.now() + item.slot.restSeconds * 1000);
    } else {
      setHoldClock({ key, startedAtMs: Date.now() });
    }
  };

  const handleDiscard = () => {
    if (window.confirm(t('workout.confirmDiscard'))) {
      discardWorkout();
      navigate('/');
    }
  };

  const handleOpenSummary = () => {
    const completedCount = activeDraft.items.reduce(
      (acc, item) => acc + item.prefillSets.filter((s) => s.completed).length,
      0,
    );
    if (completedCount === 0) {
      setSaveWarning(t('workout.noCompletedWarning'));
      return;
    }
    setSaveWarning(null);
    setShowSummary(true);
  };

  const handleConfirmFinish = async () => {
    const res = await completeActiveWorkout();
    if (res) {
      setShowSummary(false);
      navigate('/');
    }
  };

  const totalSetsCount = activeDraft.items.reduce(
    (acc, item) => acc + item.prefillSets.length,
    0,
  );
  const completedSetsTotal = activeDraft.items.reduce(
    (acc, item) => acc + item.prefillSets.filter((s) => s.completed).length,
    0,
  );
  const progressPct = Math.round(
    (completedSetsTotal / Math.max(1, totalSetsCount)) * 100,
  );

  const liveVolumeKg = computeSessionVolumeKg(
    activeDraft.items.map((item) => ({
      slotId: item.slot.id,
      exerciseId: item.exercise.id,
      trackingType: item.exercise.trackingType,
      sets: item.prefillSets.filter((s) => s.completed),
    })),
    profile?.weightKg ?? 75,
  );
  const unlockedLevelUps = showSummary ? previewLevelUps() : [];

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-[12px] text-[var(--text-muted)]">
            {t('workout.activeTitle')}
          </div>
          <h1 className="text-[20px] font-semibold">
            {t(`days.${activeDraft.dayType}`)}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDiscard}
            className="h-10 px-3 rounded-[10px] surface-raised text-[13px] font-medium text-[var(--text-secondary)] flex items-center gap-1.5"
          >
            <Trash2 size={16} strokeWidth={1.5} />
            <span>{t('workout.cancel')}</span>
          </button>
          <button
            type="button"
            onClick={handleOpenSummary}
            className="h-10 px-4 rounded-[10px] bg-[var(--accent)] text-[var(--accent-ink)] text-[14px] font-semibold flex items-center gap-1.5"
          >
            <Check size={16} strokeWidth={1.75} />
            <span>{t('workout.finish')}</span>
          </button>
        </div>
      </div>

      {/* Live Elapsed + Progress + Global Photos Toggle */}
      <div className="surface-card rounded-[14px] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2 text-[13px] flex-wrap">
          <div className="flex items-center gap-3">
            <span className="text-[var(--text-secondary)]">
              {t('workout.elapsed')}{' '}
              <span className="font-mono-num text-[var(--text-primary)] font-medium ms-1">
                {formatElapsed(activeDraft.startedAt, nowMs)}
              </span>
            </span>
            <span className="font-mono-num text-[13px] text-[var(--accent)] font-medium">
              {t('workout.progressLabel', {
                done: completedSetsTotal,
                total: totalSetsCount,
              })}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleAllForms}
            className="h-7 px-2.5 rounded-[7px] surface-raised text-[12px] text-[var(--text-secondary)] inline-flex items-center gap-1.5"
          >
            {allCollapsed ? (
              <Eye size={13} strokeWidth={1.5} />
            ) : (
              <EyeOff size={13} strokeWidth={1.5} />
            )}
            <span>
              {allCollapsed
                ? t('workout.showAllForms')
                : t('workout.hideAllForms')}
            </span>
          </button>
        </div>
        <div className="h-1.5 rounded-full bg-[var(--bg-raised)] overflow-hidden">
          <div
            className="h-full bg-[var(--accent)] transition-[width] duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Technique-First Foundation Reminder */}
      <div className="rounded-[12px] bg-[var(--bg-card)] border hairline-border px-3.5 py-2.5 flex items-center gap-2.5 text-[12px] text-[var(--text-secondary)]">
        <ShieldCheck
          size={17}
          strokeWidth={1.5}
          className="text-[var(--positive)] shrink-0"
        />
        <span>{t('workout.foundationBanner')}</span>
      </div>

      {/* Quick Collapsible Warmup Strip */}
      <div className="surface-card rounded-[14px] overflow-hidden">
        <button
          type="button"
          onClick={() => setWarmupOpen((o) => !o)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between text-[13px] font-medium text-[var(--text-secondary)]"
        >
          <span>{t('workout.warmupTitle')}</span>
          {warmupOpen ? (
            <ChevronUp size={16} strokeWidth={1.5} />
          ) : (
            <ChevronDown size={16} strokeWidth={1.5} />
          )}
        </button>
        {warmupOpen && (
          <div className="px-3.5 pb-3 space-y-2 border-t hairline-border pt-2.5">
            {(['warmupStep1', 'warmupStep2', 'warmupStep3'] as const).map(
              (key, idx) => (
                <label
                  key={key}
                  className="flex items-center gap-2.5 text-[13px] text-[var(--text-secondary)] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={warmupChecks[idx]}
                    onChange={() =>
                      setWarmupChecks((prev) => {
                        const copy: [boolean, boolean, boolean] = [...prev];
                        copy[idx] = !copy[idx];
                        return copy;
                      })
                    }
                    className="w-4 h-4 accent-[var(--accent)]"
                  />
                  <span
                    className={
                      warmupChecks[idx]
                        ? 'line-through text-[var(--text-muted)]'
                        : ''
                    }
                  >
                    {t(`workout.${key}`)}
                  </span>
                </label>
              ),
            )}
          </div>
        )}
      </div>

      {saveWarning && (
        <div className="surface-card border border-[var(--negative)] rounded-[12px] p-3 text-[13px] text-[var(--negative)]">
          {saveWarning}
        </div>
      )}

      {/* Rest Timer */}
      <RestTimerBar
        endsAtMs={endsAtMs}
        onStartTimer={(sec) => setEndsAtMs(Date.now() + sec * 1000)}
        onAddSeconds={(delta) =>
          setEndsAtMs((prev) =>
            prev
              ? Math.max(Date.now(), prev) + delta * 1000
              : Date.now() + delta * 1000,
          )
        }
        onStopTimer={() => setEndsAtMs(null)}
        wakeLockActive={wakeLockActive}
      />

      {/* Exercise Cards */}
      <div className="space-y-4">
        {activeDraft.items.map((item) => {
          const ex = item.exercise;
          const inc = getEquipmentIncrement(ex, gym);
          const painJoint = activeDraft.painMap[item.slot.id];
          const formQuality: FormQuality =
            activeDraft.formMap?.[item.slot.id] ?? 'clean';
          const isFormVisible = !collapsedForms[item.slot.id];
          const lastSummary = getLastSessionSummaryForExercise(ex.id);

          return (
            <section
              key={item.slot.id}
              className="surface-card rounded-[16px] p-4 space-y-3"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] px-2 py-0.5 rounded-[6px] surface-raised text-[var(--text-muted)]">
                      {t(`blocks.${item.slot.block}`)}
                    </span>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-[6px] font-medium ${
                        item.recommendation.action === 'increase_weight' ||
                        item.recommendation.action === 'level_up'
                          ? 'bg-[var(--positive)]/15 text-[var(--positive)]'
                          : item.recommendation.action === 'pain_caution' ||
                              item.recommendation.action === 'deload_weight' ||
                              item.recommendation.action === 'deload_for_form'
                            ? 'bg-[var(--negative)]/15 text-[var(--negative)]'
                            : item.recommendation.action === 'hold_for_form'
                              ? 'bg-[var(--accent)]/15 text-[var(--accent)]'
                              : 'surface-raised text-[var(--text-secondary)]'
                      }`}
                    >
                      {t(`coach.action.${item.recommendation.action}`)}
                    </span>
                  </div>
                  <h2 className="text-[17px] font-semibold mt-1 leading-snug">
                    {ex.name[lang]}
                  </h2>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    {t(
                      item.recommendation.reasonKey,
                      item.recommendation.reasonParams ?? {},
                    )}
                  </p>
                  {lastSummary && (
                    <div className="text-[12px] text-[var(--text-muted)] mt-1">
                      {t('workout.lastTime')}:{' '}
                      <span className="font-mono-num text-[var(--text-secondary)]">
                        <bdi dir="ltr">{lastSummary}</bdi>
                      </span>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleForm(item.slot.id)}
                    title={
                      isFormVisible
                        ? t('workout.hideForm')
                        : t('workout.showForm')
                    }
                    aria-label={
                      isFormVisible
                        ? t('workout.hideForm')
                        : t('workout.showForm')
                    }
                    className={`h-9 px-2.5 rounded-[8px] text-[12px] font-medium flex items-center gap-1 border ${
                      isFormVisible
                        ? 'bg-[var(--bg-raised)] border-[var(--accent)] text-[var(--accent)]'
                        : 'surface-raised text-[var(--text-secondary)]'
                    }`}
                  >
                    {isFormVisible ? (
                      <EyeOff size={15} strokeWidth={1.5} />
                    ) : (
                      <Eye size={15} strokeWidth={1.5} />
                    )}
                    <span className="hidden sm:inline">
                      {isFormVisible
                        ? t('workout.hideForm')
                        : t('workout.showForm')}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSwapTarget(item)}
                    title={t('workout.swap')}
                    aria-label={t('workout.swap')}
                    className="h-9 w-9 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)]"
                  >
                    <ArrowLeftRight size={16} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPainTargetSlotId(item.slot.id)}
                    title={t('workout.pain')}
                    aria-label={t('workout.pain')}
                    className={`h-9 w-9 rounded-[8px] flex items-center justify-center border ${
                      painJoint
                        ? 'bg-[var(--negative)]/15 border-[var(--negative)] text-[var(--negative)]'
                        : 'surface-raised text-[var(--text-secondary)]'
                    }`}
                  >
                    <AlertTriangle size={16} strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              {/* Start->End Photos & Form Cues (Visible by default!) */}
              {isFormVisible && <ExerciseInlineStrip exercise={ex} />}

              {painJoint && (
                <div className="rounded-[10px] bg-[var(--negative)]/10 border border-[var(--negative)]/40 p-2.5 text-[12px] text-[var(--negative)] flex items-center justify-between gap-2">
                  <span>
                    {t('workout.painBanner', {
                      joint: t(`joints.${painJoint}`),
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSwapTarget(item)}
                    className="px-2.5 py-1 rounded-[6px] bg-[var(--bg-card)] text-[var(--text-primary)] shrink-0 font-medium"
                  >
                    {t('workout.swap')}
                  </button>
                </div>
              )}

              {ex.trackingType === 'assisted_or_weighted' && (
                <div className="text-[11px] text-[var(--text-muted)]">
                  {t('workout.assistHint')}
                </div>
              )}

              {/* Pixel-aligned Column Headers */}
              <div className="grid grid-cols-[24px_1fr_1fr_auto] items-center gap-2 px-2.5 text-[11px] text-[var(--text-muted)]">
                <span className="text-center">{t('workout.setCol')}</span>
                <span className="text-center">
                  {ex.trackingType === 'weight_reps'
                    ? t('workout.weightCol')
                    : ex.trackingType === 'assisted_or_weighted'
                      ? t('workout.assistCol')
                      : t('workout.bwTag')}
                </span>
                <span className="text-center">
                  {ex.trackingType === 'time'
                    ? t('workout.secondsCol')
                    : t('workout.repsCol')}
                </span>
                <span className="w-[88px] text-center">
                  {t('workout.rpeCol')} · {t('workout.doneCol')}
                </span>
              </div>

              {/* Sets Grid */}
              <div className="space-y-2">
                {item.prefillSets.map((set, idx) => {
                  const holdKey = `${item.slot.id}:${idx}`;
                  const isHolding = holdClock?.key === holdKey;

                  return (
                    <div
                      key={set.setNumber}
                      className={`rounded-[12px] p-2.5 border transition-colors duration-150 ${
                        set.completed
                          ? 'bg-[var(--bg-raised)] border-[var(--positive)]/45'
                          : 'bg-[var(--bg-deepest)] border-[var(--border-hairline)]'
                      }`}
                    >
                      <div className="grid grid-cols-[24px_1fr_1fr_auto] items-center gap-2">
                        {/* Set index */}
                        <span className="font-mono-num text-[13px] font-medium text-[var(--text-muted)] text-center">
                          {set.setNumber}
                        </span>

                        {/* Primary metric depending on trackingType */}
                        <div className="flex items-center justify-center gap-1">
                          {ex.trackingType === 'weight_reps' && (
                            <>
                              <button
                                type="button"
                                aria-label="decrease weight"
                                onClick={() =>
                                  updateDraftSet(item.slot.id, idx, {
                                    weightKg: Math.max(
                                      0,
                                      (set.weightKg ?? 0) - inc,
                                    ),
                                  })
                                }
                                className="w-7 h-9 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)] shrink-0"
                              >
                                <Minus size={13} strokeWidth={1.5} />
                              </button>
                              <input
                                type="number"
                                step="0.5"
                                inputMode="decimal"
                                value={set.weightKg ?? 0}
                                onChange={(e) =>
                                  updateDraftSet(item.slot.id, idx, {
                                    weightKg: Math.max(
                                      0,
                                      Number(e.target.value) || 0,
                                    ),
                                  })
                                }
                                className="w-12 h-9 rounded-[8px] surface-raised font-mono-num text-[14px] text-center outline-none"
                              />
                              <button
                                type="button"
                                aria-label="increase weight"
                                onClick={() =>
                                  updateDraftSet(item.slot.id, idx, {
                                    weightKg: (set.weightKg ?? 0) + inc,
                                  })
                                }
                                className="w-7 h-9 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)] shrink-0"
                              >
                                <Plus size={13} strokeWidth={1.5} />
                              </button>
                            </>
                          )}

                          {ex.trackingType === 'assisted_or_weighted' && (
                            <>
                              <button
                                type="button"
                                aria-label="decrease load"
                                onClick={() =>
                                  updateDraftSet(item.slot.id, idx, {
                                    addedOrAssistedKg:
                                      (set.addedOrAssistedKg ?? 0) - 2.5,
                                  })
                                }
                                className="w-7 h-9 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)] shrink-0"
                              >
                                <Minus size={13} strokeWidth={1.5} />
                              </button>
                              <input
                                type="number"
                                step="2.5"
                                inputMode="decimal"
                                value={set.addedOrAssistedKg ?? 0}
                                onChange={(e) =>
                                  updateDraftSet(item.slot.id, idx, {
                                    addedOrAssistedKg:
                                      Number(e.target.value) || 0,
                                  })
                                }
                                className="w-12 h-9 rounded-[8px] surface-raised font-mono-num text-[14px] text-center outline-none"
                              />
                              <button
                                type="button"
                                aria-label="increase load"
                                onClick={() =>
                                  updateDraftSet(item.slot.id, idx, {
                                    addedOrAssistedKg:
                                      (set.addedOrAssistedKg ?? 0) + 2.5,
                                  })
                                }
                                className="w-7 h-9 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)] shrink-0"
                              >
                                <Plus size={13} strokeWidth={1.5} />
                              </button>
                            </>
                          )}

                          {(ex.trackingType === 'bodyweight_reps' ||
                            ex.trackingType === 'time') && (
                            <span className="text-[12px] px-2.5 py-1.5 rounded-[8px] surface-raised text-[var(--text-muted)]">
                              {t('workout.bwTag')}
                            </span>
                          )}
                        </div>

                        {/* Reps or Time */}
                        <div className="flex items-center justify-center gap-1">
                          {ex.trackingType === 'time' ? (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraftSet(item.slot.id, idx, {
                                    seconds: Math.max(
                                      5,
                                      (set.seconds ?? 30) - 5,
                                    ),
                                  })
                                }
                                className="w-7 h-9 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)] shrink-0"
                              >
                                <Minus size={13} strokeWidth={1.5} />
                              </button>
                              <input
                                type="number"
                                inputMode="numeric"
                                value={
                                  isHolding
                                    ? holdElapsedSec
                                    : (set.seconds ?? 30)
                                }
                                onChange={(e) =>
                                  updateDraftSet(item.slot.id, idx, {
                                    seconds: Math.max(
                                      1,
                                      Number(e.target.value) || 0,
                                    ),
                                  })
                                }
                                className="w-11 h-9 rounded-[8px] surface-raised font-mono-num text-[14px] text-center outline-none"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraftSet(item.slot.id, idx, {
                                    seconds: (set.seconds ?? 30) + 5,
                                  })
                                }
                                className="w-7 h-9 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)] shrink-0"
                              >
                                <Plus size={13} strokeWidth={1.5} />
                              </button>
                              <button
                                type="button"
                                aria-label={
                                  isHolding
                                    ? t('workout.holdTimerStop')
                                    : t('workout.holdTimerStart')
                                }
                                onClick={() => handleToggleHoldClock(item, idx)}
                                className={`h-9 w-8 rounded-[8px] flex items-center justify-center shrink-0 ${
                                  isHolding
                                    ? 'bg-[var(--negative)] text-white'
                                    : 'surface-raised text-[var(--accent)]'
                                }`}
                              >
                                {isHolding ? (
                                  <Square size={12} strokeWidth={1.75} />
                                ) : (
                                  <Play size={12} strokeWidth={1.75} />
                                )}
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                aria-label="decrease reps"
                                onClick={() =>
                                  updateDraftSet(item.slot.id, idx, {
                                    reps: Math.max(1, (set.reps ?? 8) - 1),
                                  })
                                }
                                className="w-7 h-9 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)] shrink-0"
                              >
                                <Minus size={13} strokeWidth={1.5} />
                              </button>
                              <input
                                type="number"
                                inputMode="numeric"
                                value={set.reps ?? 8}
                                onChange={(e) =>
                                  updateDraftSet(item.slot.id, idx, {
                                    reps: Math.max(
                                      0,
                                      Number(e.target.value) || 0,
                                    ),
                                  })
                                }
                                className="w-11 h-9 rounded-[8px] surface-raised font-mono-num text-[14px] text-center outline-none"
                              />
                              <button
                                type="button"
                                aria-label="increase reps"
                                onClick={() =>
                                  updateDraftSet(item.slot.id, idx, {
                                    reps: (set.reps ?? 8) + 1,
                                  })
                                }
                                className="w-7 h-9 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)] shrink-0"
                              >
                                <Plus size={13} strokeWidth={1.5} />
                              </button>
                            </>
                          )}
                        </div>

                        {/* RPE + Complete */}
                        <div className="flex items-center justify-end gap-1.5 w-[88px]">
                          <select
                            aria-label="RPE"
                            value={set.rpe}
                            onChange={(e) =>
                              updateDraftSet(item.slot.id, idx, {
                                rpe: Number(e.target.value),
                              })
                            }
                            className="h-9 w-10 px-1 rounded-[8px] surface-raised font-mono-num text-[12px] text-center text-[var(--text-secondary)] outline-none"
                          >
                            {[6, 7, 8, 9, 10].map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            aria-label={t('workout.doneCol')}
                            onClick={() =>
                              handleToggleComplete(item, idx, set.completed)
                            }
                            className={`h-9 w-10 rounded-[8px] flex items-center justify-center border transition-colors duration-150 ${
                              set.completed
                                ? 'bg-[var(--positive)] border-[var(--positive)] text-[var(--accent-ink)]'
                                : 'surface-raised text-[var(--text-secondary)]'
                            }`}
                          >
                            <Check size={18} strokeWidth={2} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add Set + Technique Quality Gate */}
              <div className="pt-1 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => addDraftSet(item.slot.id)}
                    className="h-8 px-3 rounded-[8px] surface-raised text-[12px] font-medium text-[var(--text-secondary)] inline-flex items-center gap-1.5"
                  >
                    <Plus size={14} strokeWidth={1.5} />
                    <span>{t('workout.addSet')}</span>
                  </button>

                  <span className="text-[12px] text-[var(--text-muted)]">
                    {t('workout.formQualityLabel')}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'clean', label: t('workout.formClean') },
                      { id: 'okay', label: t('workout.formOkay') },
                      { id: 'shaky', label: t('workout.formShaky') },
                    ] as { id: FormQuality; label: string }[]
                  ).map((opt) => {
                    const active = formQuality === opt.id;
                    const activeStyle =
                      opt.id === 'clean'
                        ? 'bg-[var(--positive)]/15 border-[var(--positive)] text-[var(--positive)]'
                        : opt.id === 'okay'
                          ? 'bg-[var(--accent)]/15 border-[var(--accent)] text-[var(--accent)]'
                          : 'bg-[var(--negative)]/15 border-[var(--negative)] text-[var(--negative)]';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setDraftFormQuality(item.slot.id, opt.id)
                        }
                        className={`h-9 rounded-[8px] border text-[12px] font-medium transition-colors duration-150 ${
                          active
                            ? activeStyle
                            : 'surface-raised text-[var(--text-secondary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {formQuality === 'okay' && (
                  <p className="text-[12px] text-[var(--accent)]">
                    {t('workout.formOkayHint')}
                  </p>
                )}
                {formQuality === 'shaky' && (
                  <p className="text-[12px] text-[var(--negative)]">
                    {t('workout.formShakyHint')}
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Swap Modal with thumbnails */}
      {swapTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md surface-card rounded-t-[20px] sm:rounded-[16px] p-5 space-y-3 pb-safe">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[16px] font-semibold">
                {t('workout.swapTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setSwapTarget(null)}
                className="h-9 w-9 rounded-[8px] surface-raised flex items-center justify-center"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            {(() => {
              const alts = getSwapAlternatives(
                swapTarget.exercise,
                gym,
                EXERCISES,
              );
              if (alts.length === 0) {
                return (
                  <p className="text-[14px] text-[var(--text-secondary)] py-4">
                    {t('workout.noAlternatives')}
                  </p>
                );
              }
              return (
                <div className="space-y-2">
                  {alts.map((alt) => (
                    <button
                      key={alt.id}
                      type="button"
                      onClick={() => {
                        swapDraftExercise(swapTarget.slot.id, alt.id);
                        setSwapTarget(null);
                      }}
                      className="w-full p-2.5 rounded-[12px] surface-raised text-start hover:border-[var(--accent)] transition-colors duration-150 flex items-center gap-3"
                    >
                      <ExerciseThumb exercise={alt} size="sm" />
                      <div className="min-w-0">
                        <div className="text-[14px] font-medium truncate">
                          {alt.name[lang]}
                        </div>
                        <div className="text-[12px] text-[var(--text-muted)] truncate">
                          {alt.primaryMuscles[lang]}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Pain Flag Modal */}
      {painTargetSlotId && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-sm surface-card rounded-t-[20px] sm:rounded-[16px] p-5 space-y-3 pb-safe">
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-semibold">
                {t('workout.pain')}
              </h3>
              <button
                type="button"
                onClick={() => setPainTargetSlotId(null)}
                className="h-9 w-9 rounded-[8px] surface-raised flex items-center justify-center"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {JOINTS.map((joint) => (
                <button
                  key={joint}
                  type="button"
                  onClick={() => {
                    setDraftPain(painTargetSlotId, joint);
                    setPainTargetSlotId(null);
                  }}
                  className="h-11 rounded-[10px] surface-raised text-[14px] font-medium text-[var(--text-primary)]"
                >
                  {t(`joints.${joint}`)}
                </button>
              ))}
            </div>
            {activeDraft.painMap[painTargetSlotId] && (
              <button
                type="button"
                onClick={() => {
                  setDraftPain(painTargetSlotId, undefined);
                  setPainTargetSlotId(null);
                }}
                className="w-full h-10 rounded-[10px] border border-[var(--border-strong)] text-[13px] text-[var(--text-secondary)]"
              >
                {t('workout.painClear')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Finish Summary Modal */}
      {showSummary && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md surface-card rounded-t-[20px] sm:rounded-[16px] p-5 space-y-4 pb-safe">
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-semibold">
                {t('workout.summaryTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setShowSummary(false)}
                className="h-9 w-9 rounded-[8px] surface-raised flex items-center justify-center"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="surface-raised rounded-[12px] p-3">
                <div className="text-[12px] text-[var(--text-muted)]">
                  {t('workout.summarySets')}
                </div>
                <div className="font-mono-num text-[24px] font-semibold">
                  {completedSetsTotal}
                </div>
              </div>
              <div className="surface-raised rounded-[12px] p-3">
                <div className="text-[12px] text-[var(--text-muted)]">
                  {t('workout.summaryVolume')}
                </div>
                <div className="font-mono-num text-[24px] font-semibold">
                  {liveVolumeKg} kg
                </div>
              </div>
            </div>

            {unlockedLevelUps.length > 0 && (
              <div className="rounded-[12px] bg-[var(--positive)]/10 border border-[var(--positive)]/40 p-3 space-y-1.5">
                <div className="text-[13px] font-semibold text-[var(--positive)]">
                  {t('workout.summaryLevelUps')}
                </div>
                {unlockedLevelUps.map((up) => (
                  <div
                    key={up.ladderId}
                    className="text-[13px] flex items-center justify-between"
                  >
                    <span>{LADDER_META[up.ladderId].name[lang]}</span>
                    <span className="font-mono-num text-[var(--positive)]">
                      {t('today.levelLabel', { level: up.newLevel })}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleConfirmFinish()}
              className="w-full h-12 rounded-[10px] bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-[15px]"
            >
              {t('workout.summaryConfirm')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
