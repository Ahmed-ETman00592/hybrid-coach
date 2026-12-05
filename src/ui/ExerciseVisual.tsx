import {
  AlertCircle,
  CheckCircle2,
  Columns2,
  Dumbbell,
  ExternalLink,
  Pause,
  Play,
  Timer,
  Wind,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { buildExerciseVideoUrl } from '../data/exercises';
import type { Exercise, Language } from '../domain/types';
import { MuscleDiagram } from './MuscleDiagram';

export function ExerciseThumb({
  exercise,
  size = 'md',
}: {
  exercise: Exercise;
  size?: 'sm' | 'md';
}) {
  const { i18n } = useTranslation();
  const lang = (i18n.language === 'en' ? 'en' : 'ar') as Language;
  const [errored, setErrored] = useState(false);

  const imgSrc = exercise.images?.[0];
  useEffect(() => {
    setErrored(false);
  }, [exercise.id, imgSrc]);

  const dims =
    size === 'sm' ? 'w-14 h-11 rounded-[8px]' : 'w-20 h-14 rounded-[10px]';

  if (errored || !imgSrc) {
    return (
      <div
        className={`${dims} surface-raised flex items-center justify-center text-[var(--text-muted)] shrink-0`}
      >
        <Dumbbell size={18} strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <div
      className={`${dims} overflow-hidden bg-[#101012] border hairline-border shrink-0 relative`}
    >
      <img
        src={imgSrc}
        alt={exercise.name[lang]}
        loading="lazy"
        onError={() => setErrored(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

export function ExerciseMovementViewer({
  exercise,
  compact = false,
}: {
  exercise: Exercise;
  compact?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language === 'en' ? 'en' : 'ar') as Language;
  const [mode, setMode] = useState<'side' | 'animate'>('side');
  const [playing, setPlaying] = useState(true);
  const [frameIndex, setFrameIndex] = useState<0 | 1>(0);

  useEffect(() => {
    if (mode !== 'animate' || !playing) return;
    const id = window.setInterval(() => {
      setFrameIndex((prev) => (prev === 0 ? 1 : 0));
    }, 1100);
    return () => window.clearInterval(id);
  }, [mode, playing]);

  const frameLabels = [t('visuals.startFrame'), t('visuals.endFrame')];

  return (
    <div className="space-y-2.5">
      {/* Mode switcher */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-[var(--text-secondary)]">
          {t('visuals.movementDemo')}
        </span>
        <div className="flex items-center gap-1 bg-[var(--bg-deepest)] p-1 rounded-[8px] border hairline-border">
          <button
            type="button"
            onClick={() => setMode('side')}
            className={`h-7 px-2.5 rounded-[6px] text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors duration-150 ${
              mode === 'side'
                ? 'bg-[var(--bg-raised)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <Columns2 size={13} strokeWidth={1.5} />
            <span>{t('visuals.twoFrames')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('animate');
              setPlaying(true);
            }}
            className={`h-7 px-2.5 rounded-[6px] text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors duration-150 ${
              mode === 'animate'
                ? 'bg-[var(--bg-raised)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <Play size={13} strokeWidth={1.5} />
            <span>{t('visuals.animate')}</span>
          </button>
        </div>
      </div>

      {/* Frames display */}
      {mode === 'side' ? (
        <div className="grid grid-cols-2 gap-2.5">
          {([0, 1] as const).map((idx) => (
            <div
              key={idx}
              className="rounded-[12px] overflow-hidden bg-[#101012] border hairline-border relative"
            >
              <div
                className={
                  compact ? 'aspect-[4/3] max-h-40 w-full' : 'aspect-[4/3]'
                }
              >
                <img
                  src={exercise.images[idx]}
                  alt={`${exercise.name[lang]} - ${frameLabels[idx]}`}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="px-2.5 py-1.5 bg-[var(--bg-deepest)] border-t hairline-border flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-[var(--text-primary)]">
                  {frameLabels[idx]}
                </span>
                <span className="font-mono-num text-[11px] w-5 h-5 rounded-[5px] surface-raised text-[var(--accent)] flex items-center justify-center">
                  {idx + 1}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-[12px] overflow-hidden bg-[#101012] border hairline-border relative">
          <div className="aspect-[16/10] max-h-56 w-full mx-auto">
            <img
              src={exercise.images[frameIndex]}
              alt={`${exercise.name[lang]} - ${frameLabels[frameIndex]}`}
              className="w-full h-full object-contain bg-[#101012]"
            />
          </div>
          <div className="px-3 py-2 bg-[var(--bg-deepest)] border-t hairline-border flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-mono-num text-[11px] px-1.5 py-0.5 rounded-[5px] bg-[var(--accent)] text-[var(--accent-ink)] font-semibold">
                {frameIndex + 1}/2
              </span>
              <span className="text-[13px] font-medium">
                {frameLabels[frameIndex]}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="h-8 px-2.5 rounded-[7px] surface-raised text-[12px] font-medium inline-flex items-center gap-1.5"
            >
              {playing ? (
                <Pause size={13} strokeWidth={1.5} />
              ) : (
                <Play size={13} strokeWidth={1.5} />
              )}
              <span>{playing ? t('visuals.pause') : t('visuals.play')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Tempo & Breathing */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="surface-raised rounded-[10px] px-3 py-2 flex items-center gap-2.5">
          <Timer
            size={16}
            strokeWidth={1.5}
            className="text-[var(--accent)] shrink-0"
          />
          <div className="min-w-0">
            <div className="text-[11px] text-[var(--text-muted)]">
              {t('visuals.tempo')}
            </div>
            <div className="text-[12px] font-medium text-[var(--text-primary)] truncate">
              {exercise.tempo[lang]}
            </div>
          </div>
        </div>
        <div className="surface-raised rounded-[10px] px-3 py-2 flex items-center gap-2.5">
          <Wind
            size={16}
            strokeWidth={1.5}
            className="text-[var(--positive)] shrink-0"
          />
          <div className="min-w-0">
            <div className="text-[11px] text-[var(--text-muted)]">
              {t('visuals.breathing')}
            </div>
            <div className="text-[12px] font-medium text-[var(--text-primary)] truncate">
              {exercise.breathing[lang]}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ExerciseInlineStrip({ exercise }: { exercise: Exercise }) {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language === 'en' ? 'en' : 'ar') as Language;
  const [showDetails, setShowDetails] = useState(false);

  return (
    <div className="rounded-[12px] bg-[var(--bg-deepest)] border hairline-border p-3 space-y-3">
      <ExerciseMovementViewer exercise={exercise} compact />

      {/* Top 2 form cues + #1 common mistake */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12px]">
        <div className="surface-card rounded-[10px] p-2.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[var(--positive)] font-medium">
            <CheckCircle2 size={14} strokeWidth={1.75} />
            <span>{t('workout.doThis')}</span>
          </div>
          <ul className="space-y-1 text-[var(--text-primary)] list-disc ps-4">
            {exercise.cues[lang].slice(0, 2).map((cue) => (
              <li key={cue}>{cue}</li>
            ))}
          </ul>
        </div>

        <div className="surface-card rounded-[10px] p-2.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[var(--negative)] font-medium">
            <AlertCircle size={14} strokeWidth={1.75} />
            <span>{t('workout.avoidThis')}</span>
          </div>
          <ul className="space-y-1 text-[var(--text-secondary)] list-disc ps-4">
            {exercise.mistakes[lang].slice(0, 2).map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Expand Muscle Map & YouTube backup */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => setShowDetails((s) => !s)}
          className="h-8 px-2.5 rounded-[7px] surface-raised text-[12px] font-medium text-[var(--text-secondary)]"
        >
          {showDetails
            ? t('workout.hideMuscleMap')
            : t('workout.showMuscleMap')}
        </button>
        <a
          href={buildExerciseVideoUrl(exercise)}
          target="_blank"
          rel="noopener noreferrer"
          className="h-8 px-2.5 rounded-[7px] surface-raised text-[12px] text-[var(--text-secondary)] inline-flex items-center gap-1.5"
        >
          <span>{t('workout.watchVideo')}</span>
          <ExternalLink size={13} strokeWidth={1.5} />
        </a>
      </div>

      {showDetails && (
        <div className="space-y-2.5">
          <MuscleDiagram regions={exercise.muscleRegions} />
          {exercise.cues[lang].length > 2 && (
            <div className="text-[12px] text-[var(--text-secondary)] px-1">
              • {exercise.cues[lang].slice(2).join(' · ')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
