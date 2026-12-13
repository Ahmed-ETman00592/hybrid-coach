import { ArrowUpRight, ChevronDown, ChevronUp, Dumbbell, History, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getTodayIso, useApp } from '../../app/AppContext';
import { EXERCISES } from '../../data/exercises';
import { computeExerciseProgress } from '../../domain/coach';
import type {
  ExerciseGroup,
  ExerciseProgressPoint,
  Language,
} from '../../domain/types';
import { ExerciseThumb } from '../../ui/ExerciseVisual';

function MiniSparkline({ points }: { points: ExerciseProgressPoint[] }) {
  if (points.length < 2) return null;
  const values = points.map((p) => p.topWeightKg);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);

  const w = 112;
  const h = 34;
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

export function ProgressPage() {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language === 'en' ? 'en' : 'ar') as Language;
  const { sessions, sevenDayAvg } = useApp();

  const [dayFilter, setDayFilter] = useState<'all' | ExerciseGroup>('all');
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);

  const exerciseById = useMemo(
    () => new Map(EXERCISES.map((ex) => [ex.id, ex])),
    [],
  );

  const progressSeries = useMemo(
    () => computeExerciseProgress(sessions, EXERCISES),
    [sessions],
  );

  const filteredSeries = useMemo(() => {
    if (dayFilter === 'all') return progressSeries;
    return progressSeries.filter((s) => s.exercise.dayGroup === dayFilter);
  }, [progressSeries, dayFilter]);

  const thisWeekCount = useMemo(() => {
    const today = getTodayIso();
    const todayMs = Date.parse(today);
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    return sessions.filter((s) => {
      const ms = Date.parse(s.dateIso);
      return Number.isFinite(ms) && todayMs - ms <= sevenDaysMs;
    }).length;
  }, [sessions]);

  const sortedSessions = useMemo(
    () =>
      [...sessions].sort((a, b) => b.completedAt.localeCompare(a.completedAt)),
    [sessions],
  );

  return (
    <div className="space-y-5">
      <h1 className="text-[22px] font-semibold">{t('progress.title')}</h1>

      {/* Summary KPIs */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="surface-card rounded-[14px] p-3">
          <div className="text-[11px] text-[var(--text-muted)]">
            {t('progress.totalSessions')}
          </div>
          <div className="font-mono-num text-[22px] font-semibold mt-0.5">
            {sessions.length}
          </div>
        </div>
        <div className="surface-card rounded-[14px] p-3">
          <div className="text-[11px] text-[var(--text-muted)]">
            {t('progress.thisWeek')}
          </div>
          <div className="font-mono-num text-[22px] font-semibold text-[var(--accent)] mt-0.5">
            {thisWeekCount}
          </div>
        </div>
        <div className="surface-card rounded-[14px] p-3">
          <div className="text-[11px] text-[var(--text-muted)]">
            {t('today.avg7Days')}
          </div>
          <div className="font-mono-num text-[22px] font-semibold mt-0.5">
            {sevenDayAvg.averageKg !== null ? `${sevenDayAvg.averageKg}` : '—'}
            {sevenDayAvg.averageKg !== null && (
              <span className="text-[12px] text-[var(--text-muted)] ms-1">
                kg
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Exercise Weight Progression */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-[15px] font-semibold">
            <TrendingUp size={17} strokeWidth={1.75} className="text-[var(--accent)]" />
            <span>{t('progress.weightProgression')}</span>
          </div>

          <div className="flex gap-1.5">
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
                onClick={() => setDayFilter(tab.id)}
                className={`h-8 px-2.5 rounded-[8px] text-[12px] font-medium transition-colors duration-150 ${
                  dayFilter === tab.id
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'surface-raised text-[var(--text-secondary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredSeries.length === 0 ? (
          <div className="surface-card rounded-[14px] p-4 text-[13px] text-[var(--text-secondary)]">
            {t('progress.noWeightData')}
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredSeries.map((item) => (
              <div
                key={item.exercise.id}
                className="surface-card rounded-[14px] p-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ExerciseThumb exercise={item.exercise} size="sm" />
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-[14px] font-medium truncate">
                      {item.exercise.name[lang]}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap font-mono-num text-[12px]">
                      <span className="text-[var(--text-primary)] font-semibold">
                        <bdi dir="ltr">
                          {item.latestWeightKg > 0
                            ? `${item.latestWeightKg} kg × ${item.latestReps}`
                            : `${item.latestReps} ${
                                item.exercise.trackingType === 'time' ? 's' : 'reps'
                              }`}
                        </bdi>
                      </span>
                      {item.deltaKg !== 0 && (
                        <span
                          className={`inline-flex items-center text-[11px] px-1.5 py-0.5 rounded-[5px] ${
                            item.deltaKg > 0
                              ? 'bg-[var(--positive)]/15 text-[var(--positive)]'
                              : 'bg-[var(--negative)]/15 text-[var(--negative)]'
                          }`}
                        >
                          <ArrowUpRight size={12} strokeWidth={2} />
                          <bdi dir="ltr">
                            {item.deltaKg > 0
                              ? `+${item.deltaKg}`
                              : item.deltaKg}{' '}
                            kg
                          </bdi>
                        </span>
                      )}
                      {item.est1RM > 0 && (
                        <span className="text-[11px] text-[var(--text-muted)]">
                          1RM ~{item.est1RM}kg
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <MiniSparkline points={item.points} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Expandable Session History */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-[15px] font-semibold">
          <History size={17} strokeWidth={1.75} className="text-[var(--text-secondary)]" />
          <span>{t('today.recentSessions')}</span>
        </div>

        {sortedSessions.length === 0 ? (
          <div className="surface-card rounded-[14px] p-4 text-[13px] text-[var(--text-secondary)]">
            {t('today.noSessions')}
          </div>
        ) : (
          <div className="space-y-2.5">
            {sortedSessions.map((s) => {
              const expanded = expandedSessionId === s.id;
              const setsCount = s.exercises.reduce(
                (acc, ex) => acc + ex.sets.length,
                0,
              );
              return (
                <div
                  key={s.id}
                  className="surface-card rounded-[14px] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedSessionId(expanded ? null : s.id)
                    }
                    className="w-full p-3.5 flex items-center justify-between gap-3 text-start"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-[9px] surface-raised flex items-center justify-center text-[var(--accent)] shrink-0">
                        <Dumbbell size={16} strokeWidth={1.6} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold">
                          {t(`days.${s.dayType}`)}
                        </div>
                        <div className="font-mono-num text-[12px] text-[var(--text-muted)]">
                          {s.dateIso} ·{' '}
                          {t('today.setsCompleted', { count: setsCount })}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-num text-[13px] text-[var(--text-secondary)]">
                        {s.totalVolumeKg} kg
                      </span>
                      {expanded ? (
                        <ChevronUp size={16} strokeWidth={1.5} />
                      ) : (
                        <ChevronDown size={16} strokeWidth={1.5} />
                      )}
                    </div>
                  </button>

                  {expanded && (
                    <div className="px-3.5 pb-3.5 pt-2 border-t hairline-border space-y-2 bg-[var(--bg-deepest)]">
                      {s.exercises.map((exLog) => {
                        const ex = exerciseById.get(exLog.exerciseId);
                        const summary = exLog.sets
                          .map((st) =>
                            exLog.trackingType === 'time'
                              ? `${st.seconds ?? 0}s`
                              : exLog.trackingType === 'weight_reps'
                                ? `${st.weightKg ?? 0}×${st.reps ?? 0}`
                                : `${st.reps ?? 0}`,
                          )
                          .join(' · ');

                        return (
                          <div
                            key={`${s.id}_${exLog.slotId}_${exLog.exerciseId}`}
                            className="flex items-center justify-between gap-2 text-[12px]"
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
          </div>
        )}
      </section>
    </div>
  );
}
