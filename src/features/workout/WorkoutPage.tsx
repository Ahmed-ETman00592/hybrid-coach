import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  ExternalLink,
  Info,
  Minus,
  Play,
  Plus,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../app/AppContext';
import { buildExerciseVideoUrl, EXERCISES } from '../../data/exercises';
import { LADDER_META } from '../../data/program';
import {
  computeSessionVolumeKg,
  getEquipmentIncrement,
  getSwapAlternatives,
} from '../../domain/coach';
import type {
  Exercise,
  JointName,
  Language,
  PlannedSlotExercise,
} from '../../domain/types';
import { PatternGlyph } from '../../ui/PatternGlyph';
import { RestTimerBar } from './RestTimerBar';

const JOINTS: JointName[] = [
  'shoulder',
  'elbow',
  'wrist',
  'lower_back',
  'knee',
];

export function WorkoutPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const lang = (i18n.language === 'en' ? 'en' : 'ar') as Language;

  const {
    profile,
    gym,
    activeDraft,
    startWorkout,
    updateDraftSet,
    addDraftSet,
    swapDraftExercise,
    setDraftPain,
    discardWorkout,
    completeActiveWorkout,
    previewLevelUps,
  } = useApp();

  const [endsAtMs, setEndsAtMs] = useState<number | null>(null);
  const [wakeLockActive, setWakeLockActive] = useState(false);

  // Hold stopwatch state for 'time' exercises: { key: "slotId:setIdx", startedAtMs }
  const [holdClock, setHoldClock] = useState<{
    key: string;
    startedAtMs: number;
  } | null>(null);
  const [holdElapsedSec, setHoldElapsedSec] = useState(0);

  // Drawers / modals
  const [infoExercise, setInfoExercise] = useState<Exercise | null>(null);
  const [swapTarget, setSwapTarget] = useState<PlannedSlotExercise | null>(
    null,
  );
  const [painTargetSlotId, setPainTargetSlotId] = useState<string | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [saveWarning, setSaveWarning] = useState<string | null>(null);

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

  const completedSetsTotal = activeDraft.items.reduce(
    (acc, item) => acc + item.prefillSets.filter((s) => s.completed).length,
    0,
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
            prev ? Math.max(Date.now(), prev) + delta * 1000 : Date.now() + delta * 1000,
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

          return (
            <section
              key={item.slot.id}
              className="surface-card rounded-[16px] p-4 space-y-3"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] px-2 py-0.5 rounded-[6px] surface-raised text-[var(--text-muted)]">
                      {t(`blocks.${item.slot.block}`)}
                    </span>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-[6px] font-medium ${
                        item.recommendation.action === 'increase_weight' ||
                        item.recommendation.action === 'level_up'
                          ? 'bg-[var(--positive)]/15 text-[var(--positive)]'
                          : item.recommendation.action === 'pain_caution' ||
                              item.recommendation.action === 'deload_weight'
                            ? 'bg-[var(--negative)]/15 text-[var(--negative)]'
                            : 'surface-raised text-[var(--text-secondary)]'
                      }`}
                    >
                      {t(`coach.action.${item.recommendation.action}`)}
                    </span>
                  </div>
                  <h2 className="text-[17px] font-semibold mt-1.5">
                    {ex.name[lang]}
                  </h2>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    {t(
                      item.recommendation.reasonKey,
                      item.recommendation.reasonParams ?? {},
                    )}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setInfoExercise(ex)}
                    title={t('workout.info')}
                    aria-label={t('workout.info')}
                    className="h-9 w-9 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)]"
                  >
                    <Info size={17} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSwapTarget(item)}
                    title={t('workout.swap')}
                    aria-label={t('workout.swap')}
                    className="h-9 w-9 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)]"
                  >
                    <ArrowLeftRight size={17} strokeWidth={1.5} />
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
                    <AlertTriangle size={17} strokeWidth={1.5} />
                  </button>
                </div>
              </div>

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

              {/* Sets Table */}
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
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        {/* Set index */}
                        <span className="font-mono-num text-[13px] font-medium text-[var(--text-muted)] w-6 text-center">
                          {set.setNumber}
                        </span>

                        {/* Primary metric depending on trackingType */}
                        {ex.trackingType === 'weight_reps' && (
                          <div className="flex items-center gap-1">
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
                              className="w-8 h-9 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)]"
                            >
                              <Minus size={14} strokeWidth={1.5} />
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
                              className="w-14 h-9 rounded-[8px] surface-raised font-mono-num text-[14px] text-center outline-none"
                            />
                            <button
                              type="button"
                              aria-label="increase weight"
                              onClick={() =>
                                updateDraftSet(item.slot.id, idx, {
                                  weightKg: (set.weightKg ?? 0) + inc,
                                })
                              }
                              className="w-8 h-9 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)]"
                            >
                              <Plus size={14} strokeWidth={1.5} />
                            </button>
                          </div>
                        )}

                        {ex.trackingType === 'assisted_or_weighted' && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label="decrease load"
                              onClick={() =>
                                updateDraftSet(item.slot.id, idx, {
                                  addedOrAssistedKg:
                                    (set.addedOrAssistedKg ?? 0) - 2.5,
                                })
                              }
                              className="w-8 h-9 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)]"
                            >
                              <Minus size={14} strokeWidth={1.5} />
                            </button>
                            <input
                              type="number"
                              step="2.5"
                              inputMode="decimal"
                              value={set.addedOrAssistedKg ?? 0}
                              onChange={(e) =>
                                updateDraftSet(item.slot.id, idx, {
                                  addedOrAssistedKg: Number(e.target.value) || 0,
                                })
                              }
                              className="w-14 h-9 rounded-[8px] surface-raised font-mono-num text-[14px] text-center outline-none"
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
                              className="w-8 h-9 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)]"
                            >
                              <Plus size={14} strokeWidth={1.5} />
                            </button>
                          </div>
                        )}

                        {ex.trackingType === 'bodyweight_reps' && (
                          <span className="text-[12px] px-2.5 py-1.5 rounded-[8px] surface-raised text-[var(--text-muted)]">
                            {t('workout.bwTag')}
                          </span>
                        )}

                        {/* Reps or Time */}
                        {ex.trackingType === 'time' ? (
                          <div className="flex items-center gap-1.5">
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
                              className="w-8 h-9 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)]"
                            >
                              <Minus size={14} strokeWidth={1.5} />
                            </button>
                            <input
                              type="number"
                              inputMode="numeric"
                              value={
                                isHolding ? holdElapsedSec : (set.seconds ?? 30)
                              }
                              onChange={(e) =>
                                updateDraftSet(item.slot.id, idx, {
                                  seconds: Math.max(
                                    1,
                                    Number(e.target.value) || 0,
                                  ),
                                })
                              }
                              className="w-14 h-9 rounded-[8px] surface-raised font-mono-num text-[14px] text-center outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateDraftSet(item.slot.id, idx, {
                                  seconds: (set.seconds ?? 30) + 5,
                                })
                              }
                              className="w-8 h-9 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)]"
                            >
                              <Plus size={14} strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleHoldClock(item, idx)}
                              className={`h-9 px-2.5 rounded-[8px] text-[12px] font-medium flex items-center gap-1 ${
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
                              <span>
                                {isHolding
                                  ? t('workout.holdTimerStop')
                                  : t('workout.holdTimerStart')}
                              </span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label="decrease reps"
                              onClick={() =>
                                updateDraftSet(item.slot.id, idx, {
                                  reps: Math.max(1, (set.reps ?? 8) - 1),
                                })
                              }
                              className="w-8 h-9 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)]"
                            >
                              <Minus size={14} strokeWidth={1.5} />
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
                              className="w-12 h-9 rounded-[8px] surface-raised font-mono-num text-[14px] text-center outline-none"
                            />
                            <button
                              type="button"
                              aria-label="increase reps"
                              onClick={() =>
                                updateDraftSet(item.slot.id, idx, {
                                  reps: (set.reps ?? 8) + 1,
                                })
                              }
                              className="w-8 h-9 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)]"
                            >
                              <Plus size={14} strokeWidth={1.5} />
                            </button>
                          </div>
                        )}

                        {/* RPE + Complete */}
                        <div className="flex items-center gap-1.5">
                          <select
                            aria-label="RPE"
                            value={set.rpe}
                            onChange={(e) =>
                              updateDraftSet(item.slot.id, idx, {
                                rpe: Number(e.target.value),
                              })
                            }
                            className="h-9 px-1.5 rounded-[8px] surface-raised font-mono-num text-[12px] text-[var(--text-secondary)] outline-none"
                          >
                            {[6, 7, 8, 9, 10].map((r) => (
                              <option key={r} value={r}>
                                RPE {r}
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

              <button
                type="button"
                onClick={() => addDraftSet(item.slot.id)}
                className="h-9 px-3 rounded-[8px] surface-raised text-[12px] font-medium text-[var(--text-secondary)] inline-flex items-center gap-1.5"
              >
                <Plus size={14} strokeWidth={1.5} />
                <span>{t('workout.addSet')}</span>
              </button>
            </section>
          );
        })}
      </div>

      {/* Info Modal */}
      {infoExercise && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-lg surface-card rounded-t-[20px] sm:rounded-[16px] p-5 space-y-4 max-h-[85vh] overflow-y-auto pb-safe">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[18px] font-semibold">
                  {infoExercise.name[lang]}
                </h3>
                <div className="text-[13px] text-[var(--text-secondary)]">
                  {infoExercise.primaryMuscles[lang]}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInfoExercise(null)}
                className="h-9 w-9 rounded-[8px] surface-raised flex items-center justify-center"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            <div className="space-y-2">
              <h4 className="text-[13px] font-medium text-[var(--positive)]">
                {t('workout.infoCues')}
              </h4>
              <ul className="space-y-1.5 text-[14px] text-[var(--text-primary)] list-disc ps-5">
                {infoExercise.cues[lang].map((cue) => (
                  <li key={cue}>{cue}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="text-[13px] font-medium text-[var(--negative)]">
                {t('workout.infoMistakes')}
              </h4>
              <ul className="space-y-1.5 text-[14px] text-[var(--text-secondary)] list-disc ps-5">
                {infoExercise.mistakes[lang].map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>

            <a
              href={buildExerciseVideoUrl(infoExercise)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 rounded-[10px] bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-[14px] flex items-center justify-center gap-2"
            >
              <span>{t('workout.watchVideo')}</span>
              <ExternalLink size={16} strokeWidth={1.75} />
            </a>
          </div>
        </div>
      )}

      {/* Swap Modal */}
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
                      className="w-full p-3 rounded-[12px] surface-raised text-start hover:border-[var(--accent)] transition-colors duration-150"
                    >
                      <div className="text-[15px] font-medium">
                        {alt.name[lang]}
                      </div>
                      <div className="text-[12px] text-[var(--text-muted)]">
                        {alt.primaryMuscles[lang]}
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
