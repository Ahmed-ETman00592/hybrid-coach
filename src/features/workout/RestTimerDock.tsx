import { Clock, MoreHorizontal, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../app/AppContext';

function playCompletionSignal(): void {
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([150, 80, 150]);
    }
  } catch {
    // Ignore vibration errors
  }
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
    osc.frequency.setValueAtTime(740, ctx.currentTime);
    gain.gain.setValueAtTime(0.09, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Ignore audio context blocks on iOS without gesture
  }
}

export function RestTimerDock() {
  const { t } = useTranslation();
  const {
    activeDraft,
    restEndsAtMs,
    restTotalSec,
    restDockVisible,
    startRestTimer,
    adjustRestTimer,
    stopRestTimer,
    closeRestDock,
  } = useApp();

  const [remainingSec, setRemainingSec] = useState(0);
  const [trayOpen, setTrayOpen] = useState(false);
  const beepedForRef = useRef<number | null>(null);

  useEffect(() => {
    const syncRemaining = () => {
      if (!restEndsAtMs) {
        setRemainingSec(0);
        return;
      }
      const diff = Math.max(0, Math.ceil((restEndsAtMs - Date.now()) / 1000));
      setRemainingSec(diff);
      if (diff === 0 && beepedForRef.current !== restEndsAtMs) {
        beepedForRef.current = restEndsAtMs;
        playCompletionSignal();
      }
    };

    syncRemaining();
    const id = window.setInterval(syncRemaining, 250);
    document.addEventListener('visibilitychange', syncRemaining);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', syncRemaining);
    };
  }, [restEndsAtMs]);

  if (!restDockVisible) return null;

  const isRunning = restEndsAtMs !== null && remainingSec > 0;
  const isDone = restEndsAtMs !== null && remainingSec === 0;
  const progressPct = isRunning
    ? Math.min(100, Math.round((remainingSec / Math.max(1, restTotalSec)) * 100))
    : isDone
      ? 100
      : 0;

  const formatted = `${Math.floor(remainingSec / 60)}:${String(
    remainingSec % 60,
  ).padStart(2, '0')}`;

  return (
    <div className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] inset-x-0 z-30 md:bottom-4 md:start-64 md:end-4 md:max-w-xl md:mx-auto px-2.5 pb-1.5 pointer-events-none">
      <div className="relative pointer-events-auto rounded-[14px] bg-[var(--bg-deepest)]/95 backdrop-blur-md border border-[var(--border-strong)] shadow-lg overflow-hidden">
        {/* Progress strip */}
        <div className="h-[2px] w-full bg-[var(--bg-raised)]">
          <div
            className={`h-full transition-[width] duration-200 ${
              isDone ? 'bg-[var(--positive)]' : 'bg-[var(--accent)]'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Upward Preset Tray */}
        {trayOpen && (
          <div className="px-3 py-2 border-b hairline-border flex items-center justify-between gap-1.5 bg-[var(--bg-card)]">
            {[30, 45, 60, 90, 120, 180].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  startRestTimer(sec);
                  setTrayOpen(false);
                }}
                className="flex-1 h-8 rounded-[7px] surface-raised font-mono-num text-[12px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                {sec}s
              </button>
            ))}
          </div>
        )}

        {/* Slim 1-Row Dock */}
        <div className="h-[52px] px-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Clock
              size={16}
              strokeWidth={1.75}
              className={
                isRunning
                  ? 'text-[var(--accent)] shrink-0'
                  : isDone
                    ? 'text-[var(--positive)] shrink-0'
                    : 'text-[var(--text-muted)] shrink-0'
              }
            />
            <span
              className={`font-mono-num text-[20px] font-semibold leading-none shrink-0 ${
                isRunning
                  ? 'text-[var(--accent)]'
                  : isDone
                    ? 'text-[var(--positive)]'
                    : 'text-[var(--text-primary)]'
              }`}
            >
              {formatted}
            </span>
            <span className="text-[12px] font-medium truncate text-[var(--text-secondary)]">
              {isRunning
                ? t('workout.restLabel')
                : isDone
                  ? t('workout.restDone')
                  : t('workout.restTimer')}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isRunning ? (
              <>
                <button
                  type="button"
                  onClick={() => adjustRestTimer(-15)}
                  className="h-8 px-2.5 rounded-[8px] surface-raised font-mono-num text-[12px] font-medium text-[var(--text-secondary)]"
                >
                  -15s
                </button>
                <button
                  type="button"
                  onClick={() => adjustRestTimer(15)}
                  className="h-8 px-2.5 rounded-[8px] surface-raised font-mono-num text-[12px] font-medium text-[var(--text-primary)]"
                >
                  +15s
                </button>
                <button
                  type="button"
                  onClick={stopRestTimer}
                  aria-label={t('workout.skip')}
                  className="h-8 w-8 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-secondary)]"
                >
                  <X size={15} strokeWidth={1.75} />
                </button>
              </>
            ) : (
              <>
                {[60, 90, 120].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => {
                      startRestTimer(sec);
                      setTrayOpen(false);
                    }}
                    className="h-8 px-2.5 rounded-[8px] surface-raised font-mono-num text-[12px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
                  >
                    {sec}s
                  </button>
                ))}
                <button
                  type="button"
                  aria-label={t('workout.moreRestPresets')}
                  onClick={() => setTrayOpen((o) => !o)}
                  className={`h-8 w-8 rounded-[8px] flex items-center justify-center border ${
                    trayOpen
                      ? 'bg-[var(--bg-raised)] border-[var(--accent)] text-[var(--accent)]'
                      : 'surface-raised text-[var(--text-secondary)]'
                  }`}
                >
                  <MoreHorizontal size={15} strokeWidth={1.75} />
                </button>
                {!activeDraft && (
                  <button
                    type="button"
                    aria-label={t('workout.closeTimer')}
                    onClick={closeRestDock}
                    className="h-8 w-8 rounded-[8px] surface-raised flex items-center justify-center text-[var(--text-muted)]"
                  >
                    <X size={15} strokeWidth={1.75} />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
