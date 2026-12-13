import { Check, Pause, Play, RotateCcw, Wind, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DESK_POSTURE_RESET } from '../../data/mobility';
import type { Language } from '../../domain/types';

const POSTURE_STREAK_KEY = 'hc_posture_logs_v1';

interface PostureStreakState {
  dates: string[];
}

export function getPostureStreakCount(): number {
  try {
    const raw = window.localStorage.getItem(POSTURE_STREAK_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as PostureStreakState;
    return Array.isArray(parsed.dates) ? parsed.dates.length : 0;
  } catch {
    return 0;
  }
}

export function isPostureDoneToday(todayIso: string): boolean {
  try {
    const raw = window.localStorage.getItem(POSTURE_STREAK_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as PostureStreakState;
    return Array.isArray(parsed.dates) && parsed.dates.includes(todayIso);
  } catch {
    return false;
  }
}

function recordPostureToday(todayIso: string): void {
  try {
    const raw = window.localStorage.getItem(POSTURE_STREAK_KEY);
    const parsed = raw ? (JSON.parse(raw) as PostureStreakState) : { dates: [] };
    const dates = Array.isArray(parsed.dates) ? parsed.dates : [];
    if (!dates.includes(todayIso)) {
      window.localStorage.setItem(
        POSTURE_STREAK_KEY,
        JSON.stringify({ dates: [...dates, todayIso] }),
      );
    }
  } catch {
    // Ignore storage issues
  }
}

export function PostureResetModal({
  todayIso,
  onClose,
  onCompleted,
}: {
  todayIso: string;
  onClose: () => void;
  onCompleted: () => void;
}) {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language === 'en' ? 'en' : 'ar') as Language;

  const [stepIdx, setStepIdx] = useState(0);
  const [running, setRunning] = useState(true);
  const [remainingSec, setRemainingSec] = useState(
    DESK_POSTURE_RESET[0].durationSec,
  );
  const [frozen, setFrozen] = useState(false);

  const currentDrill = DESK_POSTURE_RESET[stepIdx];

  useEffect(() => {
    setRemainingSec(currentDrill.durationSec);
  }, [currentDrill.durationSec]);

  useEffect(() => {
    if (!running || remainingSec <= 0) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev: number) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, remainingSec]);

  useEffect(() => {
    if (!running || remainingSec > 0) return;
    if (stepIdx < DESK_POSTURE_RESET.length - 1) {
      setStepIdx((i) => i + 1);
    } else {
      setRunning(false);
      recordPostureToday(todayIso);
      onCompleted();
    }
  }, [running, remainingSec, stepIdx, todayIso, onCompleted]);

  const progressRatio =
    1 - remainingSec / Math.max(1, currentDrill.durationSec);

  const handleFinishNow = () => {
    recordPostureToday(todayIso);
    onCompleted();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-lg surface-card rounded-t-[20px] sm:rounded-[16px] p-4 sm:p-5 space-y-4 max-h-[92dvh] overflow-y-auto pb-safe-modal">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Wind size={18} strokeWidth={1.75} className="text-[var(--accent)] shrink-0" />
            <h3 className="text-[17px] font-semibold truncate">
              {t('posture.modalTitle')}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-[8px] surface-raised flex items-center justify-center shrink-0"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        {/* Step pills */}
        <div className="grid grid-cols-4 gap-1.5">
          {DESK_POSTURE_RESET.map((drill, idx) => (
            <button
              key={drill.id}
              type="button"
              onClick={() => setStepIdx(idx)}
              className={`h-8 rounded-[8px] font-mono-num text-[12px] font-medium border ${
                idx === stepIdx
                  ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-ink)] font-semibold'
                  : idx < stepIdx
                    ? 'bg-[var(--positive)]/15 border-[var(--positive)]/40 text-[var(--positive)]'
                    : 'surface-raised text-[var(--text-secondary)]'
              }`}
            >
              {idx + 1}/{DESK_POSTURE_RESET.length}
            </button>
          ))}
        </div>

        {/* 3D Animated Drill Stage */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[15px] font-semibold">
                {currentDrill.name[lang]}
              </div>
              <div className="text-[12px] text-[var(--accent)] font-mono-num">
                {currentDrill.prescription[lang]}
              </div>
            </div>

            <div className="font-mono-num text-[26px] font-semibold text-[var(--accent)]">
              {remainingSec}s
            </div>
          </div>

          <div className="h-1.5 rounded-full bg-[var(--bg-raised)] overflow-hidden">
            <div
              className="gauge-fill bg-[var(--accent)]"
              style={{ transform: `scaleX(${progressRatio})` }}
            />
          </div>

          <button
            type="button"
            onClick={() => setFrozen((f) => !f)}
            className="w-full rounded-[12px] overflow-hidden media-stage flex items-center justify-center relative"
          >
            <img
              src={frozen ? currentDrill.thumb : currentDrill.gif}
              alt={currentDrill.name[lang]}
              className="w-full max-h-56 object-contain"
            />
            <span className="absolute bottom-2 end-2 h-7 px-2.5 rounded-[7px] bg-black/70 text-white text-[11px] inline-flex items-center gap-1">
              {frozen ? <Play size={11} /> : <Pause size={11} />}
              <span>{frozen ? t('visuals.playMotion') : t('visuals.freeze')}</span>
            </span>
          </button>

          <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed surface-raised rounded-[10px] p-3">
            {currentDrill.cue[lang]}
          </p>
        </div>

        {/* Player Controls */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="h-11 rounded-[10px] surface-raised text-[13px] font-medium flex items-center justify-center gap-1.5"
          >
            {running ? <Pause size={15} /> : <Play size={15} />}
            <span>{running ? t('posture.pause') : t('posture.resume')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRemainingSec(currentDrill.durationSec);
              setRunning(true);
            }}
            className="h-11 rounded-[10px] surface-raised text-[13px] font-medium flex items-center justify-center gap-1.5"
          >
            <RotateCcw size={15} />
            <span>{t('posture.restartStep')}</span>
          </button>

          {stepIdx < DESK_POSTURE_RESET.length - 1 ? (
            <button
              type="button"
              onClick={() => setStepIdx((i) => i + 1)}
              className="h-11 rounded-[10px] btn-accent text-[13px] font-semibold"
            >
              {t('onboarding.next')}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinishNow}
              className="h-11 rounded-[10px] bg-[var(--positive)] text-[var(--accent-ink)] text-[13px] font-semibold flex items-center justify-center gap-1.5"
            >
              <Check size={16} strokeWidth={2} />
              <span>{t('posture.completeBtn')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
