import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  ChevronDown,
  Clock,
  Film,
  Flame,
  HeartPulse,
  Minus,
  Pause,
  Play,
  Plus,
  Share2,
  ShieldCheck,
  SkipForward,
  Square,
  Timer,
  Trash2,
  Wind,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../app/AppContext';
import { EXERCISES } from '../../data/exercises';
import {
  DAY_CARDIO_FINISHER,
  DAY_RAMP_WARMUP,
  DAY_STRETCHES,
} from '../../data/mobility';
import { DAY_SEQUENCE, LADDER_META } from '../../data/program';
import {
  computeRampUpSets,
  computeSessionVolumeKg,
  findNextUnfinishedIndex,
  getEquipmentIncrement,
  getSwapAlternatives,
  normalizeDayType,
} from '../../domain/coach';
import type { Language, PlannedSlotExercise } from '../../domain/types';
import {
  ExerciseTechniquePanel,
  ExerciseThumb,
} from '../../ui/ExerciseVisual';
import { PatternGlyph } from '../../ui/PatternGlyph';

const CHECKLIST_PREFIX = 'hc_workout_checklist_v1_';

interface WorkoutChecklistState {
  activeView?: string;
  raiseDone: boolean;
  mobilizeChecks: Record<string, boolean>;
  potentiateDone: boolean;
  cardioDone: boolean;
  stretchChecks: Record<string, boolean>;
}

const EMPTY_CHECKLIST: WorkoutChecklistState = {
  activeView: 'auto',
  raiseDone: false,
  mobilizeChecks: {},
  potentiateDone: false,
  cardioDone: false,
  stretchChecks: {},
};

function loadWorkoutChecklist(draftId?: string): WorkoutChecklistState {
  if (typeof window === 'undefined' || !draftId) return EMPTY_CHECKLIST;
  try {
    const raw = window.localStorage.getItem(`${CHECKLIST_PREFIX}${draftId}`);
    if (!raw) return EMPTY_CHECKLIST;
    const parsed = JSON.parse(raw) as Partial<WorkoutChecklistState>;
    return {
      activeView:
        typeof parsed.activeView === 'string' && parsed.activeView
          ? parsed.activeView
          : 'auto',
      raiseDone: Boolean(parsed.raiseDone),
      mobilizeChecks:
        parsed.mobilizeChecks && typeof parsed.mobilizeChecks === 'object'
          ? parsed.mobilizeChecks
          : {},
      potentiateDone: Boolean(parsed.potentiateDone),
      cardioDone: Boolean(parsed.cardioDone),
      stretchChecks:
        parsed.stretchChecks && typeof parsed.stretchChecks === 'object'
          ? parsed.stretchChecks
          : {},
    };
  } catch {
    return EMPTY_CHECKLIST;
  }
}

function clearWorkoutChecklist(draftId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (draftId) {
      window.localStorage.removeItem(`${CHECKLIST_PREFIX}${draftId}`);
    }
    for (let i = window.localStorage.length - 1; i >= 0; i--) {
      const k = window.localStorage.key(i);
      if (k?.startsWith(CHECKLIST_PREFIX) && k !== `${CHECKLIST_PREFIX}${draftId ?? ''}`) {
        window.localStorage.removeItem(k);
      }
    }
  } catch {
    // Ignore storage errors
  }
}

function formatElapsed(startedAtIso: string, nowMs: number): string {
  const startMs = Date.parse(startedAtIso);
  if (!Number.isFinite(startMs)) return '00:00';
  const sec = Math.max(0, Math.floor((nowMs - startMs) / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function NumericSetInput({
  value,
  step,
  min,
  inputMode = 'decimal',
  className,
  onCommit,
}: {
  value: number;
  step?: string;
  min?: number;
  inputMode?: 'decimal' | 'numeric';
  className: string;
  onCommit: (next: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) {
      setDraft(String(value));
    }
  }, [value]);

  return (
    <input
      type="number"
      step={step}
      inputMode={inputMode}
      value={draft}
      onFocus={(e) => {
        focusedRef.current = true;
        e.currentTarget.select();
      }}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        if (raw === '' || raw === '-' || raw.endsWith('.')) return;
        const parsed = Number(raw);
        if (Number.isFinite(parsed)) {
          onCommit(min !== undefined ? Math.max(min, parsed) : parsed);
        }
      }}
      onBlur={() => {
        focusedRef.current = false;
        const raw = draft.trim();
        if (raw === '' || raw === '-') {
          const fallback = min !== undefined ? Math.max(min, 0) : 0;
          onCommit(fallback);
          setDraft(String(fallback));
          return;
        }
        const parsed = Number(raw);
        if (Number.isFinite(parsed)) {
          const clamped = min !== undefined ? Math.max(min, parsed) : parsed;
          onCommit(clamped);
          setDraft(String(clamped));
        } else {
          setDraft(String(value));
        }
      }}
      className={className}
    />
  );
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
    switchActiveWorkoutDay,
    startRestTimer,
    updateDraftSet,
    addDraftSet,
    removeDraftSet,
    swapDraftExercise,
    resetSlotPreference,
    postponeDraftExercise,
    discardWorkout,
    completeActiveWorkout,
    previewLevelUps,
  } = useApp();

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [activeView, setActiveView] = useState<string>(
    () => loadWorkoutChecklist(activeDraft?.id).activeView ?? 'auto',
  );
  const [showDaySwitch, setShowDaySwitch] = useState(false);
  const [techniqueOpen, setTechniqueOpen] = useState(false);
  const [raiseDone, setRaiseDone] = useState(
    () => loadWorkoutChecklist(activeDraft?.id).raiseDone,
  );
  const [mobilizeChecks, setMobilizeChecks] = useState<Record<string, boolean>>(
    () => loadWorkoutChecklist(activeDraft?.id).mobilizeChecks,
  );
  const [potentiateDone, setPotentiateDone] = useState(
    () => loadWorkoutChecklist(activeDraft?.id).potentiateDone,
  );
  const [frozenMedia, setFrozenMedia] = useState<Record<string, boolean>>({});
  const [cardioDone, setCardioDone] = useState(
    () => loadWorkoutChecklist(activeDraft?.id).cardioDone,
  );
  const [stretchChecks, setStretchChecks] = useState<Record<string, boolean>>(
    () => loadWorkoutChecklist(activeDraft?.id).stretchChecks,
  );
  const [busyTarget, setBusyTarget] = useState<PlannedSlotExercise | null>(
    null,
  );
  const [swapMode, setSwapMode] = useState<'once' | 'permanent'>('once');
  const [advancingMsg, setAdvancingMsg] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [saveWarning, setSaveWarning] = useState<string | null>(null);

  const [holdClock, setHoldClock] = useState<{
    key: string;
    startedAtMs: number;
  } | null>(null);
  const [holdElapsedSec, setHoldElapsedSec] = useState(0);

  const advanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const id = activeDraft?.id;
    const saved = loadWorkoutChecklist(id);
    setActiveView(saved.activeView ?? 'auto');
    setRaiseDone(saved.raiseDone);
    setMobilizeChecks(saved.mobilizeChecks);
    setPotentiateDone(saved.potentiateDone);
    setCardioDone(saved.cardioDone);
    setStretchChecks(saved.stretchChecks);
    clearWorkoutChecklist(id);
  }, [activeDraft?.id]);

  useEffect(() => {
    const id = activeDraft?.id;
    if (typeof window === 'undefined' || !id) return;
    try {
      const payload: WorkoutChecklistState = {
        activeView,
        raiseDone,
        mobilizeChecks,
        potentiateDone,
        cardioDone,
        stretchChecks,
      };
      window.localStorage.setItem(
        `${CHECKLIST_PREFIX}${id}`,
        JSON.stringify(payload),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    activeDraft?.id,
    activeView,
    raiseDone,
    mobilizeChecks,
    potentiateDone,
    cardioDone,
    stretchChecks,
  ]);

  useEffect(() => {
    if (!activeDraft) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeDraft?.id]);

  // Keep screen awake during active workout where supported (iOS 16.4+)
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
          if (!cancelled) sentinel = s;
          else await s.release();
        }
      } catch {
        // Ignore unsupported / power-save blocks
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && !cancelled) {
        void acquire();
      }
    };

    void acquire();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      if (sentinel) {
        void sentinel.release().catch(() => {});
      }
    };
  }, [activeDraft?.id]);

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

  // Reset technique drawer when switching active exercise
  useEffect(() => {
    setTechniqueOpen(false);
  }, [activeView]);

  const safeDay = normalizeDayType(activeDraft?.dayType ?? profile?.nextDayType);
  const rampPlan = DAY_RAMP_WARMUP[safeDay];
  const dayCardio = DAY_CARDIO_FINISHER[safeDay];
  const dayStretches = DAY_STRETCHES[safeDay];
  const warmupTotalCount = 2 + rampPlan.drills.length;
  const warmupDoneCount =
    (raiseDone ? 1 : 0) +
    rampPlan.drills.filter((d) => Boolean(mobilizeChecks[d.id])).length +
    (potentiateDone ? 1 : 0);
  const warmupAllDone = warmupDoneCount === warmupTotalCount;

  const toggleFrozenMedia = (key: string) =>
    setFrozenMedia((prev) => ({ ...prev, [key]: !prev[key] }));

  const resolvedSlotId = useMemo(() => {
    if (!activeDraft) return 'stretches';
    if (activeView === 'warmup') return 'warmup';
    if (activeView === 'stretches') return 'stretches';
    if (
      activeView !== 'auto' &&
      activeDraft.items.some((i) => i.slot.id === activeView)
    ) {
      return activeView;
    }
    const completedCount = activeDraft.items.reduce(
      (acc, it) => acc + it.prefillSets.filter((s) => s.completed).length,
      0,
    );
    if (completedCount === 0 && !warmupAllDone) {
      return 'warmup';
    }
    const nextIdx = findNextUnfinishedIndex(activeDraft.items, 0);
    return nextIdx === -1 ? 'stretches' : activeDraft.items[nextIdx].slot.id;
  }, [activeDraft, activeView, warmupAllDone]);

  if (!activeDraft) {
    const nextDay = normalizeDayType(profile?.nextDayType);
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
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="h-12 px-4 rounded-[10px] surface-raised text-[14px] font-medium inline-flex items-center gap-1.5"
          >
            <ArrowLeft size={16} strokeWidth={1.6} className="icon-directional" />
            <span>{t('scada.backToControl')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveView('auto');
              startWorkout(nextDay);
            }}
            className="h-12 px-6 rounded-[10px] bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-[15px] inline-flex items-center gap-2"
          >
            <Play size={18} strokeWidth={1.75} />
            <span>{t('today.startWorkout')}</span>
          </button>
        </div>
      </div>
    );
  }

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

  const activeIndex = activeDraft.items.findIndex(
    (i) => i.slot.id === resolvedSlotId,
  );
  const activeItem = activeIndex >= 0 ? activeDraft.items[activeIndex] : null;
  const allExercisesDone = activeDraft.items.every((item) =>
    item.prefillSets.every((s) => s.completed),
  );

  const scheduleAutoAdvance = (
    item: PlannedSlotExercise,
    setIndex: number,
    nextDone: boolean,
  ) => {
    if (!nextDone) return;
    const simulatedSets = item.prefillSets.map((s, idx) =>
      idx === setIndex ? { ...s, completed: true } : s,
    );
    const exerciseNowComplete = simulatedSets.every((s) => s.completed);
    if (!exerciseNowComplete) return;

    const simulatedItems = activeDraft.items.map((it) =>
      it.slot.id === item.slot.id ? { ...it, prefillSets: simulatedSets } : it,
    );
    const nextIdx = findNextUnfinishedIndex(simulatedItems, activeIndex + 1);
    const nextTarget =
      nextIdx === -1 ? 'stretches' : simulatedItems[nextIdx].slot.id;

    if (advanceTimerRef.current) {
      window.clearTimeout(advanceTimerRef.current);
    }
    setAdvancingMsg(true);
    advanceTimerRef.current = window.setTimeout(() => {
      setAdvancingMsg(false);
      setActiveView(nextTarget);
    }, 450);
  };

  const handleToggleComplete = (
    item: PlannedSlotExercise,
    setIndex: number,
    currentlyCompleted: boolean,
  ) => {
    const nextDone = !currentlyCompleted;
    updateDraftSet(item.slot.id, setIndex, { completed: nextDone });
    if (nextDone) {
      startRestTimer(item.slot.restSeconds);
      scheduleAutoAdvance(item, setIndex, true);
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
      startRestTimer(item.slot.restSeconds);
      scheduleAutoAdvance(item, setIndex, true);
    } else {
      setHoldClock({ key, startedAtMs: Date.now() });
    }
  };

  const handlePostpone = (slotId: string) => {
    const remainingOther = activeDraft.items.find(
      (i) => i.slot.id !== slotId && i.prefillSets.some((s) => !s.completed),
    );
    postponeDraftExercise(slotId);
    setBusyTarget(null);
    if (remainingOther) {
      setActiveView(remainingOther.slot.id);
    }
  };

  const handleDiscard = () => {
    if (window.confirm(t('workout.confirmDiscard'))) {
      clearWorkoutChecklist();
      discardWorkout();
      navigate('/');
    }
  };

  const handleOpenSummary = () => {
    if (completedSetsTotal === 0) {
      setSaveWarning(t('workout.noCompletedWarning'));
      return;
    }
    setSaveWarning(null);
    setShowSummary(true);
  };

  const handleConfirmFinish = async () => {
    const res = await completeActiveWorkout();
    if (res) {
      clearWorkoutChecklist();
      setShowSummary(false);
      navigate('/');
    }
  };

  const handleSelectWorkoutDay = (day: typeof safeDay) => {
    setShowDaySwitch(false);
    if (day === safeDay) return;
    if (
      completedSetsTotal > 0 &&
      !window.confirm(t('today.confirmSwitchActiveDay'))
    ) {
      return;
    }
    setActiveView('auto');
    void switchActiveWorkoutDay(day);
  };

  const handleShareWorkoutCard = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 520;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('HYBRID COACH · SWIMMER ATHLETE SYSTEM', 56, 78);

    ctx.fillStyle = '#eef2f7';
    ctx.font = 'bold 44px system-ui, sans-serif';
    if (lang === 'ar') {
      ctx.save();
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillText(t(`days.${safeDay}`), canvas.width - 56, 145);
      ctx.restore();
    } else {
      ctx.fillText(t(`days.${safeDay}`), 56, 145);
    }

    ctx.fillStyle = '#9da7b8';
    ctx.font = '24px system-ui, sans-serif';
    const userLabel = profile?.name ? `${profile.name} · ` : '';
    ctx.fillText(
      `${userLabel}${new Date().toISOString().slice(0, 10)} · ${formatElapsed(activeDraft.startedAt, nowMs)}`,
      56,
      195,
    );

    const metrics = [
      { label: t('workout.summarySets'), val: `${completedSetsTotal}` },
      { label: t('workout.summaryVolume'), val: `${liveVolumeKg} kg` },
      {
        label: t('workout.warmupTab'),
        val: warmupAllDone ? 'RAMP ✓' : `${warmupDoneCount}/${warmupTotalCount}`,
      },
    ];
    metrics.forEach((m, i) => {
      const bx = 56 + i * 268;
      ctx.fillStyle = '#111620';
      ctx.fillRect(bx, 240, 248, 130);
      ctx.strokeStyle = 'rgba(238, 242, 247, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, 240, 248, 130);
      ctx.save();
      if (lang === 'ar') {
        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.fillStyle = '#9da7b8';
        ctx.font = '20px system-ui, sans-serif';
        ctx.fillText(m.label, bx + 228, 282);
      } else {
        ctx.fillStyle = '#9da7b8';
        ctx.font = '20px system-ui, sans-serif';
        ctx.fillText(m.label, bx + 20, 282);
      }
      ctx.restore();
      ctx.fillStyle = i === 1 ? '#34d399' : '#38bdf8';
      ctx.font = 'bold 38px monospace';
      ctx.fillText(m.val, bx + 20, 340);
    });

    ctx.fillStyle = '#34d399';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Strength · Posture · 360 Core · Mobility', 56, 445);

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], 'hybrid-coach-session.png', {
        type: 'image/png',
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: t('app.name'),
            text: `${t(`days.${safeDay}`)} — ${completedSetsTotal} sets · ${liveVolumeKg} kg`,
          });
          return;
        } catch {
          // Fallback to PNG download
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hybrid-coach-${safeDay}-${new Date().toISOString().slice(0, 10)}.png`;
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  const liveVolumeKg = computeSessionVolumeKg(
    activeDraft.items.map((item) => ({
      slotId: item.slot.id,
      exerciseId: item.exercise.id,
      trackingType: item.exercise.trackingType,
      sets: item.prefillSets.filter((s) => s.completed),
    })),
    profile?.weightKg ?? 75,
  );

  const firstLift = activeDraft.items[0];
  const firstWorkingWeight = firstLift?.prefillSets[0]?.weightKg ?? 0;
  const firstIncrement = firstLift ? getEquipmentIncrement(firstLift.exercise, gym) : 2.5;
  const rampUpSets = computeRampUpSets(firstWorkingWeight, firstIncrement);

  return (
    <div className="space-y-3.5">
      {/* Compact Header Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[12px] text-[var(--text-muted)]">
              <button
                type="button"
                onClick={() => setShowDaySwitch((s) => !s)}
                className="inline-flex items-center gap-1 text-[var(--accent)] font-medium hover:underline truncate"
              >
                <span className="truncate">{t(`days.${safeDay}`)}</span>
                <ChevronDown size={13} strokeWidth={2} className="shrink-0" />
              </button>
              <span>·</span>
              <span className="font-mono-num text-[var(--text-primary)] font-medium">
                {formatElapsed(activeDraft.startedAt, nowMs)}
              </span>
              <span>·</span>
              <span className="font-mono-num">
                {completedSetsTotal}/{totalSetsCount}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-36 sm:w-48 rounded-full bg-[var(--bg-raised)] overflow-hidden">
              <div
                className="gauge-fill bg-[var(--accent)]"
                style={{ transform: `scaleX(${progressPct / 100})` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/')}
              title={t('scada.backToControl')}
              aria-label={t('scada.backToControl')}
              className="h-9 px-2.5 rounded-[9px] surface-raised text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 text-[12px] font-medium"
            >
              <ArrowLeft size={15} strokeWidth={1.6} className="icon-directional" />
              <span className="hidden sm:inline">{t('scada.backToControl')}</span>
            </button>
            <button
              type="button"
              onClick={handleDiscard}
              aria-label={t('workout.cancel')}
              className="h-9 w-9 rounded-[9px] surface-raised text-[var(--text-secondary)] flex items-center justify-center"
            >
              <Trash2 size={16} strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={handleOpenSummary}
              className="h-9 px-3.5 rounded-[9px] btn-accent text-[13px] font-semibold flex items-center gap-1.5"
            >
              <Check size={16} strokeWidth={2} />
              <span>{t('workout.finish')}</span>
            </button>
          </div>
        </div>

        {showDaySwitch && (
          <div className="grid grid-cols-4 gap-1 bg-[var(--bg-deepest)] p-1 rounded-[10px] border hairline-border">
            {DAY_SEQUENCE.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleSelectWorkoutDay(d)}
                className={`h-8 px-1.5 rounded-[7px] text-[12px] font-medium truncate ${
                  safeDay === d
                    ? 'bg-[var(--bg-raised)] text-[var(--accent)] border border-[var(--accent)]/45'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {t(`daysShort.${d}`)}
              </button>
            ))}
          </div>
        )}
      </div>

      {saveWarning && (
        <div className="surface-card border border-[var(--negative)] rounded-[12px] p-3 text-[13px] text-[var(--negative)]">
          {saveWarning}
        </div>
      )}

      {/* Queue Stepper Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveView('warmup')}
          className={`h-9 px-3 rounded-[9px] text-[12px] font-medium shrink-0 inline-flex items-center gap-1.5 border transition-colors duration-150 ${
            resolvedSlotId === 'warmup'
              ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-ink)] font-semibold'
              : warmupAllDone
                ? 'bg-[var(--positive)]/15 border-[var(--positive)]/45 text-[var(--positive)]'
                : 'surface-raised text-[var(--text-secondary)]'
          }`}
        >
          <Flame size={13} strokeWidth={1.75} />
          <span>{t('workout.warmupTab')}</span>
          <span className="font-mono-num text-[10px] opacity-80">
            {warmupDoneCount}/{warmupTotalCount}
          </span>
        </button>

        {activeDraft.items.map((item, idx) => {
          const isDone = item.prefillSets.every((s) => s.completed);
          const isActive = resolvedSlotId === item.slot.id;
          return (
            <button
              key={item.slot.id}
              type="button"
              onClick={() => setActiveView(item.slot.id)}
              className={`h-9 px-3 rounded-[9px] text-[12px] font-medium shrink-0 inline-flex items-center gap-1.5 border transition-colors duration-150 ${
                isActive
                  ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-ink)] font-semibold'
                  : isDone
                    ? 'bg-[var(--positive)]/10 border-[var(--positive)]/35 text-[var(--positive)] opacity-80'
                    : 'surface-raised text-[var(--text-secondary)]'
              }`}
            >
              <span className="font-mono-num">{idx + 1}</span>
              {isDone && <Check size={13} strokeWidth={2.25} />}
              {isActive && (
                <span className="max-w-[110px] truncate">
                  {item.exercise.name[lang]}
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setActiveView('stretches')}
          className={`h-9 px-3 rounded-[9px] text-[12px] font-medium shrink-0 inline-flex items-center gap-1.5 border transition-colors duration-150 ${
            resolvedSlotId === 'stretches'
              ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-ink)] font-semibold'
              : allExercisesDone
                ? 'bg-[var(--positive)]/15 border-[var(--positive)] text-[var(--positive)]'
                : 'surface-raised text-[var(--text-secondary)]'
          }`}
        >
          <Wind size={13} strokeWidth={1.75} />
          <span>{t('workout.stretchesTab')}</span>
        </button>
      </div>

      {/* Auto-advance toast */}
      {advancingMsg && (
        <div className="rounded-[10px] bg-[var(--positive)]/15 border border-[var(--positive)]/40 px-3 py-2 text-[13px] font-medium text-[var(--positive)] flex items-center gap-2">
          <Check size={16} strokeWidth={2} />
          <span>{t('workout.advancingNext')}</span>
        </div>
      )}

      {/* FOCUS VIEW: RAMP Warm-Up OR Active Exercise OR Heart-Health Cardio + Stretches */}
      {resolvedSlotId === 'warmup' ? (
        <section className="surface-card rounded-[16px] p-3.5 sm:p-4 space-y-4">
          {/* Warm-up Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2">
                <Flame size={17} strokeWidth={1.75} className="text-[var(--accent)] shrink-0" />
                <h2 className="text-[16px] font-semibold truncate">
                  {t('workout.warmupTitle')}
                </h2>
                <span className="font-mono-num text-[11px] px-1.5 py-0.5 rounded-[6px] surface-raised text-[var(--accent)] font-medium shrink-0">
                  {warmupDoneCount}/{warmupTotalCount}
                </span>
              </div>
              <p className="text-[12px] text-[var(--text-secondary)]">
                {t('workout.warmupSubtitle')}
              </p>
            </div>

            {firstLift && (
              <button
                type="button"
                onClick={() => setActiveView(firstLift.slot.id)}
                className="h-8 px-2.5 rounded-[8px] surface-raised text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0 inline-flex items-center gap-1"
              >
                <SkipForward size={12} strokeWidth={1.75} />
                <span>{t('workout.skipToFirstLift')}</span>
              </button>
            )}
          </div>

          {/* Stage 1: R — Raise */}
          <div
            className={`rounded-[14px] p-3 border transition-colors duration-150 space-y-2.5 ${
              raiseDone
                ? 'bg-[var(--bg-raised)] border-[var(--positive)]/45'
                : 'bg-[var(--bg-deepest)] border-[var(--border-hairline)]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 cursor-pointer min-w-0">
                <input
                  type="checkbox"
                  checked={raiseDone}
                  onChange={() => setRaiseDone((v) => !v)}
                  className="w-4 h-4 accent-[var(--positive)] shrink-0"
                />
                <span
                  className={`text-[13px] font-semibold ${
                    raiseDone ? 'line-through text-[var(--text-muted)]' : 'text-[var(--accent)]'
                  }`}
                >
                  {t('workout.rampRaiseTitle')}
                </span>
              </label>

              <button
                type="button"
                onClick={() => startRestTimer(rampPlan.raiseDurationSec)}
                className="h-8 px-2.5 rounded-[8px] surface-raised font-mono-num text-[12px] text-[var(--accent)] inline-flex items-center gap-1 shrink-0"
              >
                <Timer size={13} strokeWidth={1.75} />
                <span>{Math.round(rampPlan.raiseDurationSec / 60)}m</span>
              </button>
            </div>

            <div className="grid grid-cols-[96px_1fr] sm:grid-cols-[112px_1fr] gap-3 items-center">
              <button
                type="button"
                onClick={() => toggleFrozenMedia('raise')}
                title={t('workout.tapToToggleAnim')}
                className="relative w-24 h-20 sm:w-28 sm:h-24 rounded-[10px] overflow-hidden media-stage flex items-center justify-center shrink-0"
              >
                <img
                  src={frozenMedia.raise ? rampPlan.raiseThumb : rampPlan.raiseGif}
                  alt={t('workout.rampRaiseTitle')}
                  className="w-full h-full object-contain"
                />
                <span className="absolute bottom-1 end-1 w-5 h-5 rounded-full bg-black/65 text-white flex items-center justify-center">
                  {frozenMedia.raise ? <Play size={10} /> : <Pause size={10} />}
                </span>
              </button>
              <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                {rampPlan.raise[lang]}
              </p>
            </div>
          </div>

          {/* Stage 2: A+M — Activate & Mobilize (4 Animated 3D Drills) */}
          <div className="space-y-2.5">
            <div className="text-[12px] font-semibold text-[var(--accent)]">
              {t('workout.rampMobilizeTitle')}
            </div>

            <div className="space-y-2.5">
              {rampPlan.drills.map((drill) => {
                const checked = Boolean(mobilizeChecks[drill.id]);
                const frozen = Boolean(frozenMedia[drill.id]);
                return (
                  <div
                    key={drill.id}
                    className={`rounded-[14px] p-3 border transition-colors duration-150 space-y-2.5 ${
                      checked
                        ? 'bg-[var(--bg-raised)] border-[var(--positive)]/45'
                        : 'bg-[var(--bg-deepest)] border-[var(--border-hairline)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 cursor-pointer min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setMobilizeChecks((prev) => ({
                              ...prev,
                              [drill.id]: !prev[drill.id],
                            }))
                          }
                          className="w-4 h-4 accent-[var(--positive)] shrink-0"
                        />
                        <span
                          className={`text-[13px] font-semibold truncate ${
                            checked ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {drill.name[lang]}
                        </span>
                      </label>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] px-2 py-0.5 rounded-[6px] surface-raised text-[var(--text-secondary)]">
                          {drill.prescription[lang]}
                        </span>
                        <button
                          type="button"
                          onClick={() => startRestTimer(drill.durationSec)}
                          className="h-7 px-2 rounded-[7px] surface-raised font-mono-num text-[11px] text-[var(--accent)] inline-flex items-center gap-1"
                        >
                          <Timer size={12} strokeWidth={1.75} />
                          <span>{drill.durationSec}s</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-[96px_1fr] sm:grid-cols-[112px_1fr] gap-3 items-center">
                      <button
                        type="button"
                        onClick={() => toggleFrozenMedia(drill.id)}
                        title={t('workout.tapToToggleAnim')}
                        className="relative w-24 h-20 sm:w-28 sm:h-24 rounded-[10px] overflow-hidden media-stage flex items-center justify-center shrink-0"
                      >
                        <img
                          src={frozen ? drill.thumb : drill.gif}
                          alt={drill.name[lang]}
                          className="w-full h-full object-contain"
                        />
                        <span className="absolute bottom-1 end-1 w-5 h-5 rounded-full bg-black/65 text-white flex items-center justify-center">
                          {frozen ? <Play size={10} /> : <Pause size={10} />}
                        </span>
                      </button>
                      <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                        {drill.cue[lang]}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Stage 3: P — Potentiate (Lift #1 Animated Ramp-Up) */}
          {firstLift && (
            <div
              className={`rounded-[14px] p-3 border transition-colors duration-150 space-y-2.5 ${
                potentiateDone
                  ? 'bg-[var(--bg-raised)] border-[var(--positive)]/45'
                  : 'bg-[var(--bg-deepest)] border-[var(--accent)]/35'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 cursor-pointer min-w-0">
                  <input
                    type="checkbox"
                    checked={potentiateDone}
                    onChange={() => setPotentiateDone((v) => !v)}
                    className="w-4 h-4 accent-[var(--positive)] shrink-0"
                  />
                  <span
                    className={`text-[13px] font-semibold truncate ${
                      potentiateDone ? 'line-through text-[var(--text-muted)]' : 'text-[var(--accent)]'
                    }`}
                  >
                    {t('workout.rampPotentiateTitle')}
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => startRestTimer(60)}
                  className="h-8 px-2.5 rounded-[8px] surface-raised font-mono-num text-[12px] text-[var(--accent)] inline-flex items-center gap-1 shrink-0"
                >
                  <Timer size={13} strokeWidth={1.75} />
                  <span>60s</span>
                </button>
              </div>

              <div className="grid grid-cols-[96px_1fr] sm:grid-cols-[112px_1fr] gap-3 items-center">
                <button
                  type="button"
                  onClick={() => toggleFrozenMedia('potentiate')}
                  title={t('workout.tapToToggleAnim')}
                  className="relative w-24 h-20 sm:w-28 sm:h-24 rounded-[10px] overflow-hidden media-stage flex items-center justify-center shrink-0"
                >
                  <img
                    src={frozenMedia.potentiate ? firstLift.exercise.thumb : firstLift.exercise.gif}
                    alt={firstLift.exercise.name[lang]}
                    className="w-full h-full object-contain"
                  />
                  <span className="absolute bottom-1 end-1 w-5 h-5 rounded-full bg-black/65 text-white flex items-center justify-center">
                    {frozenMedia.potentiate ? <Play size={10} /> : <Pause size={10} />}
                  </span>
                </button>
                <div className="space-y-1.5 min-w-0">
                  <div className="text-[12px] text-[var(--text-secondary)]">
                    {rampPlan.potentiateNote[lang]}{' '}
                    <span className="font-semibold text-[var(--text-primary)]">
                      ({firstLift.exercise.name[lang]})
                    </span>
                  </div>
                  {rampUpSets.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {rampUpSets.map((r) => (
                        <span
                          key={r.pct}
                          className="font-mono-num text-[11px] px-2 py-1 rounded-[6px] surface-raised text-[var(--text-primary)]"
                        >
                          <bdi dir="ltr">
                            {r.pct}% → {r.weightKg} kg × {r.reps}
                          </bdi>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {t('workout.potentiateFallback')}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {firstLift && (
            <button
              type="button"
              onClick={() => setActiveView(firstLift.slot.id)}
              className={`w-full h-12 rounded-[10px] font-semibold text-[15px] flex items-center justify-center gap-2 transition-colors duration-150 ${
                warmupAllDone
                  ? 'bg-[var(--positive)] text-black'
                  : 'bg-[var(--accent)] text-[var(--accent-ink)]'
              }`}
            >
              <Play size={17} strokeWidth={2} />
              <span className="truncate">
                {t('workout.startFirstLift')}: {firstLift.exercise.name[lang]}
              </span>
            </button>
          )}
        </section>
      ) : resolvedSlotId === 'stretches' || !activeItem ? (
        <section className="surface-card rounded-[16px] p-4 space-y-4">
          {/* Heart Health / Zone 2 Cardio Finisher */}
          <div
            className={`rounded-[14px] p-3.5 border transition-colors duration-150 space-y-2.5 ${
              cardioDone
                ? 'bg-[var(--bg-raised)] border-[var(--positive)]/50'
                : 'bg-[var(--bg-deepest)] border-[var(--accent)]/35'
            }`}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="flex items-center gap-2 cursor-pointer min-w-0">
                <input
                  type="checkbox"
                  checked={cardioDone}
                  onChange={() => setCardioDone((v) => !v)}
                  className="w-4 h-4 accent-[var(--positive)] shrink-0"
                />
                <HeartPulse
                  size={16}
                  strokeWidth={1.75}
                  className="text-[var(--accent)] shrink-0"
                />
                <span
                  className={`text-[14px] font-semibold ${
                    cardioDone
                      ? 'line-through text-[var(--text-muted)]'
                      : 'text-[var(--text-primary)]'
                  }`}
                >
                  {dayCardio.title[lang]}
                </span>
              </label>

              <button
                type="button"
                onClick={() => startRestTimer(dayCardio.durationMin * 60)}
                className="h-8 px-2.5 rounded-[8px] surface-raised font-mono-num text-[12px] text-[var(--accent)] inline-flex items-center gap-1 shrink-0"
              >
                <Timer size={13} strokeWidth={1.75} />
                <span>{dayCardio.durationMin}m</span>
              </button>
            </div>

            <div className="text-[11px] font-medium text-[var(--accent)]">
              {dayCardio.intensityTag[lang]}
            </div>
            <div className="grid grid-cols-[96px_1fr] gap-3 items-center">
              <button
                type="button"
                onClick={() => toggleFrozenMedia('cardio')}
                title={t('workout.tapToToggleAnim')}
                className="relative w-24 h-20 rounded-[10px] overflow-hidden media-stage flex items-center justify-center shrink-0"
              >
                <img
                  src={frozenMedia.cardio ? dayCardio.thumb : dayCardio.gif}
                  alt={dayCardio.title[lang]}
                  className="w-full h-full object-contain"
                />
                <span className="absolute bottom-1 end-1 w-5 h-5 rounded-full bg-black/65 text-white flex items-center justify-center">
                  {frozenMedia.cardio ? <Play size={10} /> : <Pause size={10} />}
                </span>
              </button>
              <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                {dayCardio.cue[lang]}
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[12px] text-[var(--positive)] font-semibold">
              <Wind size={15} strokeWidth={1.75} />
              <span>{t('workout.stretchesTitle')}</span>
            </div>
            <p className="text-[13px] text-[var(--text-secondary)]">
              {t('workout.stretchesHint')}
            </p>
          </div>

          <div className="space-y-3">
            {dayStretches.map((st) => {
              const checked = Boolean(stretchChecks[st.id]);
              return (
                <div
                  key={st.id}
                  className={`rounded-[14px] p-3 border transition-colors duration-150 space-y-2.5 ${
                    checked
                      ? 'bg-[var(--bg-raised)] border-[var(--positive)]/45'
                      : 'bg-[var(--bg-deepest)] border-[var(--border-hairline)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2.5 cursor-pointer min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setStretchChecks((prev) => ({
                            ...prev,
                            [st.id]: !prev[st.id],
                          }))
                        }
                        className="w-4 h-4 accent-[var(--positive)] shrink-0"
                      />
                      <span
                        className={`text-[14px] font-semibold truncate ${
                          checked
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {st.name[lang]}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => startRestTimer(st.durationSec)}
                      className="h-8 px-2.5 rounded-[8px] surface-raised text-[12px] font-mono-num text-[var(--accent)] inline-flex items-center gap-1 shrink-0"
                    >
                      <Timer size={13} strokeWidth={1.75} />
                      <span>{st.durationSec}s</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-[96px_1fr] gap-3 items-center">
                    <div className="w-24 h-20 rounded-[10px] overflow-hidden media-stage flex items-center justify-center shrink-0">
                      <img
                        src={st.gif}
                        alt={st.name[lang]}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                      {st.cue[lang]}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleOpenSummary}
            className="w-full h-12 rounded-[10px] bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-[15px] flex items-center justify-center gap-2"
          >
            <Check size={18} strokeWidth={2} />
            <span>{t('workout.finishAndSave')}</span>
          </button>
        </section>
      ) : (
        (() => {
          const ex = activeItem.exercise;
          const inc = getEquipmentIncrement(ex, gym);
          const lastSummary = getLastSessionSummaryForExercise(ex.id);
          const targetLabel =
            ex.trackingType === 'time'
              ? `${activeItem.slot.timeTargetSec ?? ex.timeTargetSec ?? 35}s`
              : `${activeItem.slot.repRange?.[0] ?? ex.repRange?.[0] ?? 8}–${
                  activeItem.slot.repRange?.[1] ?? ex.repRange?.[1] ?? 12
                } ${t('workout.repsUnit')}`;

          return (
            <section className="surface-card rounded-[16px] p-3.5 sm:p-4 space-y-3.5">
              {/* Active Exercise Header */}
              <div className="flex items-start gap-3">
                <ExerciseThumb exercise={ex} size="md" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono-num text-[11px] px-2 py-0.5 rounded-[6px] surface-raised text-[var(--accent)] font-medium">
                      {activeIndex + 1}/{activeDraft.items.length}
                    </span>
                    <span className="font-mono-num text-[11px] px-2 py-0.5 rounded-[6px] surface-raised text-[var(--text-secondary)]">
                      {activeItem.targetSets} × {targetLabel}
                    </span>
                    {activeItem.recommendation.action === 'increase_weight' &&
                      activeItem.recommendation.deltaKg && (
                        <span className="font-mono-num text-[11px] px-2 py-0.5 rounded-[6px] bg-[var(--positive)]/15 text-[var(--positive)] font-semibold">
                          +{activeItem.recommendation.deltaKg} kg
                        </span>
                      )}
                    {(profile?.phase ?? 'foundation') === 'foundation' && (
                      <span className="font-mono-num text-[11px] px-2 py-0.5 rounded-[6px] bg-[var(--accent)]/12 text-[var(--accent)]">
                        RIR 2–3
                      </span>
                    )}
                  </div>

                  <h1 className="text-[18px] font-semibold leading-snug">
                    {ex.name[lang]}
                  </h1>

                  {ex.machineHint && (
                    <div className="text-[12px] text-[var(--accent)]">
                      {ex.machineHint[lang]}
                    </div>
                  )}

                  {lastSummary && (
                    <div className="text-[12px] text-[var(--text-muted)]">
                      {t('workout.lastTime')}:{' '}
                      <span className="font-mono-num text-[var(--text-secondary)]">
                        <bdi dir="ltr">{lastSummary}</bdi>
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* 2-Button Quick Action Row: Technique GIF & Machine Busy */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTechniqueOpen((o) => !o)}
                  className={`h-10 px-3 rounded-[10px] border text-[13px] font-medium flex items-center justify-center gap-1.5 transition-colors duration-150 ${
                    techniqueOpen
                      ? 'bg-[var(--accent)]/15 border-[var(--accent)] text-[var(--accent)]'
                      : 'surface-raised text-[var(--text-primary)]'
                  }`}
                >
                  <Film size={15} strokeWidth={1.6} />
                  <span>{t('workout.techniqueBtn')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSwapMode('once');
                    setBusyTarget(activeItem);
                  }}
                  className="h-10 px-3 rounded-[10px] surface-raised text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center gap-1.5"
                >
                  <Clock size={15} strokeWidth={1.6} />
                  <span>{t('workout.machineBusyBtn')}</span>
                </button>
              </div>

              {/* Collapsible Animated 3D Technique Drawer */}
              {techniqueOpen && (
                <ExerciseTechniquePanel exercise={ex} compact />
              )}

              {(ex.dayGroup === 'pull' || ex.dayGroup === 'core') && (
                <div className="rounded-[10px] bg-[var(--accent)]/10 border border-[var(--accent)]/25 px-3 py-2 flex items-start gap-2 text-[12px] text-[var(--text-primary)]">
                  <ShieldCheck
                    size={15}
                    strokeWidth={1.75}
                    className="text-[var(--accent)] shrink-0 mt-0.5"
                  />
                  <span>
                    {ex.dayGroup === 'pull'
                      ? t('workout.pullAntiCheatBanner')
                      : t('workout.coreBracingBanner')}
                  </span>
                </div>
              )}

              {ex.trackingType === 'assisted_or_weighted' && (
                <div className="text-[11px] text-[var(--text-muted)]">
                  {t('workout.assistHint')}
                </div>
              )}

              {/* Compact Column Header */}
              <div className="grid grid-cols-[24px_1fr_1fr_42px] items-center gap-1.5 px-2 text-[11px] text-[var(--text-muted)] text-center">
                <span>#</span>
                <span>
                  {ex.trackingType === 'weight_reps'
                    ? t('workout.weightCol')
                    : ex.trackingType === 'assisted_or_weighted'
                      ? t('workout.assistCol')
                      : ex.trackingType === 'time'
                        ? t('workout.holdTimerCol')
                        : t('workout.bwTag')}
                </span>
                <span>
                  {ex.trackingType === 'time'
                    ? t('workout.secondsCol')
                    : t('workout.repsCol')}
                </span>
                <span>{t('workout.doneCol')}</span>
              </div>

              {/* Ultra-Clean 1-Row Set Logger */}
              <div className="space-y-2">
                {activeItem.prefillSets.map((set, idx) => {
                  const holdKey = `${activeItem.slot.id}:${idx}`;
                  const isHolding = holdClock?.key === holdKey;

                  return (
                    <div
                      key={set.setNumber}
                      className={`grid grid-cols-[24px_1fr_1fr_42px] items-center gap-1.5 rounded-[12px] p-2 border transition-colors duration-150 ${
                        set.completed
                          ? 'bg-[var(--bg-raised)] border-[var(--positive)]/50'
                          : 'bg-[var(--bg-deepest)] border-[var(--border-hairline)]'
                      }`}
                    >
                      <span className="font-mono-num text-[13px] font-semibold text-[var(--text-muted)] text-center">
                        {set.setNumber}
                      </span>

                      {/* Primary Column: Weight OR Assist OR BW OR Hold Timer */}
                      <div className="flex items-center justify-center gap-1 min-w-0">
                        {ex.trackingType === 'weight_reps' && (
                          <>
                            <button
                              type="button"
                              aria-label="decrease weight"
                              onClick={() =>
                                updateDraftSet(activeItem.slot.id, idx, {
                                  weightKg: Math.max(
                                    0,
                                    (set.weightKg ?? 0) - inc,
                                  ),
                                })
                              }
                              className="w-7 h-9 rounded-[7px] surface-raised flex items-center justify-center text-[var(--text-secondary)] shrink-0"
                            >
                              <Minus size={13} strokeWidth={1.75} />
                            </button>
                            <NumericSetInput
                              value={set.weightKg ?? 0}
                              step="0.5"
                              min={0}
                              inputMode="decimal"
                              onCommit={(nextVal) =>
                                updateDraftSet(activeItem.slot.id, idx, {
                                  weightKg: nextVal,
                                })
                              }
                              className="w-12 h-9 rounded-[7px] surface-raised font-mono-num text-[16px] sm:text-[15px] text-center outline-none"
                            />
                            <button
                              type="button"
                              aria-label="increase weight"
                              onClick={() =>
                                updateDraftSet(activeItem.slot.id, idx, {
                                  weightKg: (set.weightKg ?? 0) + inc,
                                })
                              }
                              className="w-7 h-9 rounded-[7px] surface-raised flex items-center justify-center text-[var(--text-secondary)] shrink-0"
                            >
                              <Plus size={13} strokeWidth={1.75} />
                            </button>
                          </>
                        )}

                        {ex.trackingType === 'assisted_or_weighted' && (
                          <>
                            <button
                              type="button"
                              aria-label="decrease load"
                              onClick={() =>
                                updateDraftSet(activeItem.slot.id, idx, {
                                  addedOrAssistedKg:
                                    (set.addedOrAssistedKg ?? 0) - 2.5,
                                })
                              }
                              className="w-7 h-9 rounded-[7px] surface-raised flex items-center justify-center text-[var(--text-secondary)] shrink-0"
                            >
                              <Minus size={13} strokeWidth={1.75} />
                            </button>
                            <NumericSetInput
                              value={set.addedOrAssistedKg ?? 0}
                              step="2.5"
                              inputMode="decimal"
                              onCommit={(nextVal) =>
                                updateDraftSet(activeItem.slot.id, idx, {
                                  addedOrAssistedKg: nextVal,
                                })
                              }
                              className="w-12 h-9 rounded-[7px] surface-raised font-mono-num text-[16px] sm:text-[15px] text-center outline-none"
                            />
                            <button
                              type="button"
                              aria-label="increase load"
                              onClick={() =>
                                updateDraftSet(activeItem.slot.id, idx, {
                                  addedOrAssistedKg:
                                    (set.addedOrAssistedKg ?? 0) + 2.5,
                                })
                              }
                              className="w-7 h-9 rounded-[7px] surface-raised flex items-center justify-center text-[var(--text-secondary)] shrink-0"
                            >
                              <Plus size={13} strokeWidth={1.75} />
                            </button>
                          </>
                        )}

                        {ex.trackingType === 'bodyweight_reps' && (
                          <span className="text-[12px] px-2.5 py-1.5 rounded-[7px] surface-raised text-[var(--text-muted)]">
                            {t('workout.bwTag')}
                          </span>
                        )}

                        {ex.trackingType === 'time' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleHoldClock(activeItem, idx)
                            }
                            className={`h-9 px-2.5 rounded-[8px] text-[12px] font-medium inline-flex items-center gap-1 ${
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
                        )}
                      </div>

                      {/* Secondary Column: Reps OR Seconds */}
                      <div className="flex items-center justify-center gap-1 min-w-0">
                        {ex.trackingType === 'time' ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                updateDraftSet(activeItem.slot.id, idx, {
                                  seconds: Math.max(
                                    5,
                                    (set.seconds ?? 35) - 5,
                                  ),
                                })
                              }
                              className="w-7 h-9 rounded-[7px] surface-raised flex items-center justify-center text-[var(--text-secondary)] shrink-0"
                            >
                              <Minus size={13} strokeWidth={1.75} />
                            </button>
                            <NumericSetInput
                              value={isHolding ? holdElapsedSec : (set.seconds ?? 35)}
                              min={1}
                              inputMode="numeric"
                              onCommit={(nextVal) =>
                                updateDraftSet(activeItem.slot.id, idx, {
                                  seconds: nextVal,
                                })
                              }
                              className="w-11 h-9 rounded-[7px] surface-raised font-mono-num text-[16px] sm:text-[15px] text-center outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateDraftSet(activeItem.slot.id, idx, {
                                  seconds: (set.seconds ?? 35) + 5,
                                })
                              }
                              className="w-7 h-9 rounded-[7px] surface-raised flex items-center justify-center text-[var(--text-secondary)] shrink-0"
                            >
                              <Plus size={13} strokeWidth={1.75} />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              aria-label="decrease reps"
                              onClick={() =>
                                updateDraftSet(activeItem.slot.id, idx, {
                                  reps: Math.max(1, (set.reps ?? 8) - 1),
                                })
                              }
                              className="w-7 h-9 rounded-[7px] surface-raised flex items-center justify-center text-[var(--text-secondary)] shrink-0"
                            >
                              <Minus size={13} strokeWidth={1.75} />
                            </button>
                            <NumericSetInput
                              value={set.reps ?? 8}
                              min={0}
                              inputMode="numeric"
                              onCommit={(nextVal) =>
                                updateDraftSet(activeItem.slot.id, idx, {
                                  reps: nextVal,
                                })
                              }
                              className="w-11 h-9 rounded-[7px] surface-raised font-mono-num text-[16px] sm:text-[15px] text-center outline-none"
                            />
                            <button
                              type="button"
                              aria-label="increase reps"
                              onClick={() =>
                                updateDraftSet(activeItem.slot.id, idx, {
                                  reps: (set.reps ?? 8) + 1,
                                })
                              }
                              className="w-7 h-9 rounded-[7px] surface-raised flex items-center justify-center text-[var(--text-secondary)] shrink-0"
                            >
                              <Plus size={13} strokeWidth={1.75} />
                            </button>
                          </>
                        )}
                      </div>

                      {/* Done Button */}
                      <button
                        type="button"
                        aria-label={t('workout.doneCol')}
                        onClick={() =>
                          handleToggleComplete(activeItem, idx, set.completed)
                        }
                        className={`h-9 w-[42px] rounded-[8px] flex items-center justify-center border transition-colors duration-150 ${
                          set.completed
                            ? 'bg-[var(--positive)] border-[var(--positive)] text-[var(--accent-ink)]'
                            : 'surface-raised text-[var(--text-secondary)]'
                        }`}
                      >
                        <Check size={17} strokeWidth={2.25} />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Add / Remove Set Footer */}
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => addDraftSet(activeItem.slot.id)}
                  className="h-8 px-3 rounded-[8px] surface-raised text-[12px] font-medium text-[var(--text-secondary)] inline-flex items-center gap-1.5"
                >
                  <Plus size={14} strokeWidth={1.5} />
                  <span>{t('workout.addSet')}</span>
                </button>

                {activeItem.prefillSets.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      removeDraftSet(
                        activeItem.slot.id,
                        activeItem.prefillSets.length - 1,
                      )
                    }
                    className="h-8 px-2.5 rounded-[8px] surface-raised text-[12px] text-[var(--text-muted)] inline-flex items-center gap-1"
                  >
                    <Minus size={13} strokeWidth={1.5} />
                    <span>{t('workout.removeSet')}</span>
                  </button>
                )}
              </div>
            </section>
          );
        })()
      )}

      {/* Machine Busy Modal: Postpone to End OR Swap */}
      {busyTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md surface-card rounded-t-[20px] sm:rounded-[16px] p-5 space-y-4 max-h-[85dvh] overflow-y-auto pb-safe-modal">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[16px] font-semibold">
                {t('workout.busyModalTitle')}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setBusyTarget(null);
                  setSwapMode('once');
                }}
                className="h-9 w-9 rounded-[8px] surface-raised flex items-center justify-center"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            {/* Postpone Option */}
            <button
              type="button"
              onClick={() => handlePostpone(busyTarget.slot.id)}
              className="w-full p-3.5 rounded-[12px] bg-[var(--accent)]/15 border border-[var(--accent)]/40 text-start flex items-center gap-3"
            >
              <div className="w-9 h-9 rounded-[9px] bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center shrink-0">
                <SkipForward size={18} strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <div className="text-[14px] font-semibold text-[var(--text-primary)]">
                  {t('workout.postponeTitle')}
                </div>
                <div className="text-[12px] text-[var(--text-secondary)]">
                  {t('workout.postponeHint')}
                </div>
              </div>
            </button>

            {/* Swap Options */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-muted)]">
                  <ArrowLeftRight size={13} strokeWidth={1.5} />
                  <span>{t('workout.swapSectionTitle')}</span>
                </div>
                {gym.preferredSlotExercises?.[busyTarget.slot.id] && (
                  <button
                    type="button"
                    onClick={() => {
                      resetSlotPreference(busyTarget.slot.id);
                      setBusyTarget(null);
                      setSwapMode('once');
                    }}
                    className="text-[11px] font-medium text-[var(--accent)] hover:underline"
                  >
                    {t('workout.restoreDefault')}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-[10px] surface-raised">
                <button
                  type="button"
                  onClick={() => setSwapMode('once')}
                  className={`h-8 rounded-[8px] text-[12px] font-medium transition-colors duration-150 ${
                    swapMode === 'once'
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t('workout.swapOnce')}
                </button>
                <button
                  type="button"
                  onClick={() => setSwapMode('permanent')}
                  className={`h-8 rounded-[8px] text-[12px] font-medium transition-colors duration-150 ${
                    swapMode === 'permanent'
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t('workout.swapPermanent')}
                </button>
              </div>

              {(() => {
                const alts = getSwapAlternatives(
                  busyTarget.exercise,
                  gym,
                  EXERCISES,
                  busyTarget.slot.candidateIds,
                );
                if (alts.length === 0) {
                  return (
                    <p className="text-[13px] text-[var(--text-secondary)] py-2">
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
                          swapDraftExercise(
                            busyTarget.slot.id,
                            alt.id,
                            swapMode === 'permanent',
                          );
                          setBusyTarget(null);
                          setSwapMode('once');
                        }}
                        className="w-full p-2.5 rounded-[12px] surface-raised text-start hover:border-[var(--accent)] transition-colors duration-150 flex items-center gap-3"
                      >
                        <ExerciseThumb exercise={alt} size="sm" />
                        <div className="min-w-0">
                          <div className="text-[14px] font-medium truncate">
                            {alt.name[lang]}
                          </div>
                          <div className="text-[12px] text-[var(--text-muted)] truncate">
                            {alt.machineHint?.[lang] ?? alt.primaryMuscles[lang]}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Finish Summary Modal */}
      {showSummary && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md surface-card rounded-t-[20px] sm:rounded-[16px] p-5 space-y-4 pb-safe-modal">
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

            {(() => {
              const ups = previewLevelUps();
              if (ups.length === 0) return null;
              return (
                <div className="rounded-[12px] bg-[var(--positive)]/12 border border-[var(--positive)]/35 p-3 space-y-1.5">
                  <div className="text-[12px] font-semibold text-[var(--positive)]">
                    {t('workout.summaryLevelUps')}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ups.map((up) => (
                      <span
                        key={up.ladderId}
                        className="text-[11px] px-2 py-0.5 rounded-[6px] surface-raised text-[var(--text-primary)] font-medium"
                      >
                        {LADDER_META[up.ladderId]?.name[lang] ?? up.ladderId} ·{' '}
                        {t('workout.levelBadge', { level: up.newLevel })}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void handleShareWorkoutCard()}
                className="h-12 rounded-[10px] surface-raised border border-[var(--border-strong)] text-[var(--text-primary)] font-medium text-[14px] flex items-center justify-center gap-2"
              >
                <Share2 size={17} strokeWidth={1.75} />
                <span>{t('workout.shareCardBtn')}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmFinish()}
                className="h-12 rounded-[10px] btn-accent font-semibold text-[15px]"
              >
                {t('workout.summaryConfirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
