import { Clock, Play, RotateCcw, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

function playCompletionBeep(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Ignore audio context blocks on iOS without gesture
  }
}

export function RestTimerBar({
  endsAtMs,
  onStartTimer,
  onAddSeconds,
  onStopTimer,
  wakeLockActive,
}: {
  endsAtMs: number | null;
  onStartTimer: (seconds: number) => void;
  onAddSeconds: (delta: number) => void;
  onStopTimer: () => void;
  wakeLockActive: boolean;
}) {
  const { t } = useTranslation();
  const [remainingSec, setRemainingSec] = useState<number>(0);
  const beepedForRef = useRef<number | null>(null);

  useEffect(() => {
    const syncRemaining = () => {
      if (!endsAtMs) {
        setRemainingSec(0);
        return;
      }
      const diff = Math.max(0, Math.ceil((endsAtMs - Date.now()) / 1000));
      setRemainingSec(diff);
      if (diff === 0 && beepedForRef.current !== endsAtMs) {
        beepedForRef.current = endsAtMs;
        playCompletionBeep();
      }
    };

    syncRemaining();
    const id = window.setInterval(syncRemaining, 250);
    document.addEventListener('visibilitychange', syncRemaining);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', syncRemaining);
    };
  }, [endsAtMs]);

  const formatted = `${Math.floor(remainingSec / 60)}:${String(
    remainingSec % 60,
  ).padStart(2, '0')}`;

  return (
    <div className="surface-card rounded-[14px] p-3 space-y-2.5 sticky top-16 md:top-4 z-20">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock
            size={18}
            strokeWidth={1.5}
            className={
              endsAtMs && remainingSec > 0
                ? 'text-[var(--accent)]'
                : 'text-[var(--text-muted)]'
            }
          />
          <span className="text-[13px] font-medium text-[var(--text-secondary)]">
            {endsAtMs && remainingSec === 0
              ? t('workout.restDone')
              : t('workout.restTimer')}
          </span>
          {wakeLockActive && (
            <span className="text-[11px] px-2 py-0.5 rounded-[6px] surface-raised text-[var(--text-muted)]">
              {t('workout.wakeLockOn')}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`font-mono-num text-[22px] font-semibold leading-none ${
              endsAtMs && remainingSec > 0
                ? 'text-[var(--accent)]'
                : 'text-[var(--text-primary)]'
            }`}
          >
            {formatted}
          </span>

          {endsAtMs !== null && (
            <>
              <button
                type="button"
                onClick={() => onAddSeconds(15)}
                className="h-8 px-2.5 rounded-[8px] surface-raised font-mono-num text-[12px] font-medium text-[var(--text-primary)]"
              >
                {t('workout.add15s')}
              </button>
              <button
                type="button"
                onClick={onStopTimer}
                aria-label={t('workout.skip')}
                className="h-8 w-8 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)]"
              >
                <X size={16} strokeWidth={1.5} />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {[60, 90, 120, 180].map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => onStartTimer(sec)}
            className="h-8 rounded-[8px] surface-raised font-mono-num text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center gap-1"
          >
            {sec === 60 ? (
              <Play size={12} strokeWidth={1.5} />
            ) : (
              <RotateCcw size={12} strokeWidth={1.5} />
            )}
            <span>{sec}s</span>
          </button>
        ))}
      </div>
    </div>
  );
}
