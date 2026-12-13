import {
  AlertCircle,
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

  const imgSrc = exercise.thumb || exercise.gif;
  useEffect(() => {
    setErrored(false);
  }, [exercise.id, imgSrc]);

  const dims =
    size === 'sm' ? 'w-12 h-12 rounded-[10px]' : 'w-16 h-16 rounded-[12px]';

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
      className={`${dims} overflow-hidden bg-[#f4f4f5] border hairline-border shrink-0 relative`}
    >
      <img
        src={imgSrc}
        alt={exercise.name[lang]}
        loading="lazy"
        onError={() => setErrored(true)}
        className="w-full h-full object-contain p-0.5"
      />
    </div>
  );
}

export function ExerciseTechniquePanel({
  exercise,
  compact = false,
}: {
  exercise: Exercise;
  compact?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language === 'en' ? 'en' : 'ar') as Language;
  const [animate, setAnimate] = useState(true);
  const [showMuscles, setShowMuscles] = useState(false);

  useEffect(() => {
    setAnimate(true);
  }, [exercise.id]);

  return (
    <div className="rounded-[14px] bg-[var(--bg-deepest)] border hairline-border p-3 space-y-3">
      {/* Machine Hint Badge + Animate/Freeze Control */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        {exercise.machineHint ? (
          <span className="text-[12px] px-2.5 py-1 rounded-[7px] bg-[var(--accent)]/15 text-[var(--accent)] font-medium">
            {exercise.machineHint[lang]}
          </span>
        ) : (
          <span className="text-[12px] font-medium text-[var(--text-secondary)]">
            {t('visuals.movementDemo')}
          </span>
        )}

        <button
          type="button"
          onClick={() => setAnimate((a) => !a)}
          className="h-8 px-2.5 rounded-[8px] surface-raised text-[12px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 shrink-0"
        >
          {animate ? (
            <>
              <Pause size={13} strokeWidth={1.75} />
              <span>{t('visuals.freeze')}</span>
            </>
          ) : (
            <>
              <Play size={13} strokeWidth={1.75} />
              <span>{t('visuals.playMotion')}</span>
            </>
          )}
        </button>
      </div>

      {/* Neutral Clean Stage for 3D Anatomical GIF */}
      <div className="rounded-[12px] overflow-hidden bg-[#f4f4f5] border hairline-border flex items-center justify-center">
        <img
          src={animate ? exercise.gif : exercise.thumb}
          alt={exercise.name[lang]}
          className={`w-full object-contain ${
            compact ? 'max-h-56' : 'max-h-72'
          }`}
        />
      </div>

      {/* Tempo & Breathing */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="surface-raised rounded-[10px] px-3 py-2 flex items-center gap-2.5">
          <Timer
            size={15}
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
            size={15}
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

      {/* Numbered 3-Step Execution Cues */}
      <div className="surface-card rounded-[12px] p-3 space-y-2">
        <div className="text-[12px] font-semibold text-[var(--positive)]">
          {t('workout.infoCues')}
        </div>
        <ol className="space-y-1.5 text-[13px] text-[var(--text-primary)]">
          {exercise.cues[lang].map((cue, idx) => (
            <li key={cue} className="flex items-start gap-2">
              <span className="font-mono-num text-[11px] w-5 h-5 rounded-full bg-[var(--positive)]/15 text-[var(--positive)] flex items-center justify-center shrink-0 mt-0.5 font-semibold">
                {idx + 1}
              </span>
              <span>{cue}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Common Mistakes */}
      <div className="rounded-[12px] bg-[var(--negative)]/10 border border-[var(--negative)]/25 p-3 space-y-1.5">
        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--negative)]">
          <AlertCircle size={14} strokeWidth={1.75} />
          <span>{t('workout.avoidThis')}</span>
        </div>
        <ul className="space-y-1 text-[12px] text-[var(--text-secondary)] list-disc ps-4">
          {exercise.mistakes[lang].map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </div>

      {/* Muscle Map Toggle + YouTube Shorts Link */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => setShowMuscles((s) => !s)}
          className="h-9 px-3 rounded-[8px] surface-raised text-[12px] font-medium text-[var(--text-secondary)]"
        >
          {showMuscles ? t('workout.hideMuscleMap') : t('workout.showMuscleMap')}
        </button>
        <a
          href={buildExerciseVideoUrl(exercise)}
          target="_blank"
          rel="noopener noreferrer"
          className="h-9 px-3.5 rounded-[8px] bg-[var(--accent)]/15 border border-[var(--accent)]/35 text-[var(--accent)] text-[12px] font-semibold inline-flex items-center gap-1.5"
        >
          <span>{t('workout.watchVideo')}</span>
          <ExternalLink size={13} strokeWidth={1.75} />
        </a>
      </div>

      {showMuscles && <MuscleDiagram regions={exercise.muscleRegions} />}
    </div>
  );
}
