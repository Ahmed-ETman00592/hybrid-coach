import { Check, Droplets, Flame, Scale, TrendingDown, TrendingUp } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getTodayIso, useApp } from '../../app/AppContext';
import type { BodyWeightLog } from '../../domain/types';
import { SmartNutritionCard } from './SmartNutritionCard';

function WeightSparkline({ points }: { points: BodyWeightLog[] }) {
  if (points.length < 2) return null;
  const values = points.map((p) => p.weightKg);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(0.5, max - min);

  const w = 240;
  const h = 58;
  const padX = 6;
  const padY = 8;

  const coords = values.map((v, i) => {
    const x = padX + (i / Math.max(1, values.length - 1)) * (w - padX * 2);
    const y = h - padY - ((v - min) / span) * (h - padY * 2);
    return { x, y };
  });

  const pathD = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-1.5">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-16 overflow-visible"
        aria-hidden="true"
      >
        <path
          d={pathD}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {coords.map((c, idx) => (
          <circle
            key={points[idx].id}
            cx={c.x}
            cy={c.y}
            r={idx === coords.length - 1 ? 3.5 : 2}
            fill={idx === coords.length - 1 ? 'var(--positive)' : 'var(--accent)'}
          />
        ))}
      </svg>
      <div className="flex items-center justify-between font-mono-num text-[11px] text-[var(--text-muted)]">
        <span>
          <bdi dir="ltr">min {min.toFixed(1)} kg</bdi>
        </span>
        <span>
          <bdi dir="ltr">max {max.toFixed(1)} kg</bdi>
        </span>
      </div>
    </div>
  );
}

export function NutritionPage() {
  const { t } = useTranslation();
  const {
    profile,
    proteinLogs,
    bodyWeights,
    sevenDayAvg,
    nutritionTargets,
    logBodyWeight,
  } = useApp();

  const todayIso = getTodayIso();
  const [weightInput, setWeightInput] = useState<string>(() =>
    profile ? String(profile.weightKg) : '74',
  );
  const [weightSavedFlag, setWeightSavedFlag] = useState(false);

  useEffect(() => {
    if (profile) {
      setWeightInput(String(profile.weightKg));
    }
  }, [profile?.id, profile?.weightKg]);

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

  const recent14Chrono = useMemo(() => {
    const sortedAsc = [...bodyWeights].sort((a, b) =>
      a.dateIso.localeCompare(b.dateIso),
    );
    return sortedAsc.slice(-14);
  }, [bodyWeights]);

  const recent5Desc = useMemo(
    () =>
      [...bodyWeights]
        .sort((a, b) => b.dateIso.localeCompare(a.dateIso))
        .slice(0, 5),
    [bodyWeights],
  );

  const periodDeltaKg = useMemo(() => {
    if (recent14Chrono.length < 2) return null;
    const first = recent14Chrono[0].weightKg;
    const last = recent14Chrono[recent14Chrono.length - 1].weightKg;
    return Math.round((last - first) * 10) / 10;
  }, [recent14Chrono]);

  const handleSaveWeight = async () => {
    const val = Number(weightInput);
    if (!Number.isFinite(val) || val < 30 || val > 250) return;
    await logBodyWeight(val, todayIso);
    setWeightSavedFlag(true);
    window.setTimeout(() => setWeightSavedFlag(false), 1800);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* SCADA Fuel Header Strip */}
      <header className="scada-panel scada-grid-bg rounded-[14px] p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[20px] font-semibold leading-snug">
              {t('nutrition.pageTitle')}
            </h1>
            <p className="text-[12px] text-[var(--text-secondary)]">
              {t('nutrition.pageSubtitle')}
            </p>
          </div>
          {nutritionTargets && (
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-[7px] surface-raised font-mono-num text-[11px] text-[var(--accent)]">
                <Flame size={12} strokeWidth={1.75} />
                <bdi dir="ltr">{nutritionTargets.targetCalories}</bdi>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-[7px] surface-raised font-mono-num text-[11px] text-[var(--positive)]">
                <bdi dir="ltr">{nutritionTargets.proteinGrams}g P</bdi>
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-[7px] surface-raised font-mono-num text-[11px] text-[var(--text-secondary)]">
                <Droplets size={12} strokeWidth={1.75} />
                <bdi dir="ltr">{nutritionTargets.waterLiters}L</bdi>
              </span>
            </div>
          )}
        </div>
      </header>

      {/* AI Camera + Remaining Macros + NLP/Voice/Visual Studio */}
      <SmartNutritionCard todayIso={todayIso} todayLog={todayProtein} />

      {/* Bodyweight & 14-Point Trend Console */}
      <section className="scada-panel rounded-[16px] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[14px] font-semibold">
            <Scale
              size={17}
              strokeWidth={1.75}
              className="text-[var(--accent)]"
            />
            <span>{t('today.weightCard')}</span>
          </div>
          <span className="text-[12px] text-[var(--text-muted)] font-mono-num">
            {sevenDayAvg.sampleCount > 0
              ? t('today.samplesCount', { count: sevenDayAvg.sampleCount })
              : ''}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-[10px] bg-[var(--bg-deepest)] border hairline-border p-3">
            <div className="text-[11px] text-[var(--text-muted)]">
              {t('today.avg7Days')}
            </div>
            {sevenDayAvg.averageKg !== null ? (
              <div className="font-mono-num text-[24px] font-semibold leading-tight mt-0.5">
                {sevenDayAvg.averageKg}{' '}
                <span className="text-[13px] text-[var(--text-secondary)]">
                  kg
                </span>
              </div>
            ) : (
              <div className="text-[12px] text-[var(--text-secondary)] pt-1">
                {t('today.noAvgYet')}
              </div>
            )}
          </div>

          <div className="rounded-[10px] bg-[var(--bg-deepest)] border hairline-border p-3">
            <div className="text-[11px] text-[var(--text-muted)]">
              {t('nutrition.weightDeltaLabel')}
            </div>
            {periodDeltaKg !== null ? (
              <div
                className={`font-mono-num text-[20px] font-semibold leading-tight mt-0.5 inline-flex items-center gap-1 ${
                  periodDeltaKg <= 0
                    ? 'text-[var(--positive)]'
                    : 'text-[var(--accent)]'
                }`}
              >
                {periodDeltaKg <= 0 ? (
                  <TrendingDown size={16} strokeWidth={1.75} />
                ) : (
                  <TrendingUp size={16} strokeWidth={1.75} />
                )}
                <bdi dir="ltr">
                  {periodDeltaKg > 0 ? `+${periodDeltaKg}` : periodDeltaKg} kg
                </bdi>
              </div>
            ) : (
              <div className="font-mono-num text-[20px] font-semibold leading-tight mt-0.5 text-[var(--text-muted)]">
                —
              </div>
            )}
          </div>
        </div>

        {/* 14-Entry Trend Chart */}
        <div className="rounded-[10px] bg-[var(--bg-deepest)] border hairline-border p-3 space-y-2">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">
            {t('nutrition.weightTrendTitle')}
          </div>
          {recent14Chrono.length >= 2 ? (
            <WeightSparkline points={recent14Chrono} />
          ) : (
            <div className="text-[12px] text-[var(--text-muted)]">
              {t('nutrition.noWeightHistory')}
            </div>
          )}
        </div>

        {/* Morning Weigh-In Input */}
        <div className="flex gap-2 items-end">
          <label className="flex-1 space-y-1">
            <span className="text-[12px] text-[var(--text-muted)] block">
              {t('today.todayWeight')}
            </span>
            <input
              type="number"
              step="0.1"
              inputMode="decimal"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              className="w-full h-10 px-3 rounded-[8px] surface-raised font-mono-num text-[16px] sm:text-[15px] outline-none focus:border-[var(--accent)]"
            />
          </label>
          <button
            type="button"
            onClick={() => void handleSaveWeight()}
            className="h-10 px-4 rounded-[8px] btn-accent text-[13px] font-semibold"
          >
            {weightSavedFlag ? (
              <Check size={16} strokeWidth={2} />
            ) : (
              t('today.saveWeight')
            )}
          </button>
        </div>

        {/* Recent 5 Weigh-Ins Pills */}
        {recent5Desc.length > 0 && (
          <div className="pt-1 space-y-1.5">
            <div className="text-[11px] text-[var(--text-muted)]">
              {t('nutrition.recentWeights')}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {recent5Desc.map((entry) => (
                <span
                  key={entry.id}
                  className="px-2.5 py-1 rounded-[7px] surface-raised font-mono-num text-[11px] text-[var(--text-secondary)]"
                >
                  <bdi dir="ltr">
                    {entry.dateIso.slice(5)} · {entry.weightKg}kg
                  </bdi>
                </span>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
