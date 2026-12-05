import { useTranslation } from 'react-i18next';
import type { MuscleRegion } from '../domain/types';

export function MuscleDiagram({ regions }: { regions: MuscleRegion[] }) {
  const { t } = useTranslation();
  const active = new Set<MuscleRegion>(regions);

  const fillFor = (region: MuscleRegion) =>
    active.has(region) ? '#e59326' : '#2a2a2e';

  const strokeFor = (region: MuscleRegion) =>
    active.has(region) ? '#f4b359' : '#3d3d43';

  return (
    <div className="surface-raised rounded-[12px] p-3 flex items-center justify-between gap-4">
      <div className="space-y-1.5 min-w-0 flex-1">
        <div className="text-[12px] font-medium text-[var(--text-secondary)]">
          {t('visuals.targetMap')}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {regions.map((r) => (
            <span
              key={r}
              className="text-[11px] px-2 py-0.5 rounded-[6px] bg-[var(--accent)]/15 text-[var(--accent)] font-medium"
            >
              {t(`muscles.${r}`)}
            </span>
          ))}
        </div>
      </div>

      {/* Front + Back mini silhouette SVG */}
      <div className="flex items-center gap-3 shrink-0" aria-hidden="true">
        {/* FRONT VIEW */}
        <svg viewBox="0 0 80 120" className="w-16 h-24">
          {/* Head & Neck */}
          <circle cx="40" cy="12" r="7" fill="#2a2a2e" stroke="#3d3d43" strokeWidth="1" />
          <rect x="37" y="19" width="6" height="5" fill="#2a2a2e" />
          {/* Shoulders */}
          <ellipse cx="22" cy="30" rx="6" ry="5" fill={fillFor('shoulders')} stroke={strokeFor('shoulders')} strokeWidth="1" />
          <ellipse cx="58" cy="30" rx="6" ry="5" fill={fillFor('shoulders')} stroke={strokeFor('shoulders')} strokeWidth="1" />
          {/* Chest */}
          <path d="M27 26 H53 L51 39 H29 Z" fill={fillFor('chest')} stroke={strokeFor('chest')} strokeWidth="1" />
          {/* Biceps */}
          <rect x="15" y="35" width="7" height="16" rx="3" fill={fillFor('biceps')} stroke={strokeFor('biceps')} strokeWidth="1" />
          <rect x="58" y="35" width="7" height="16" rx="3" fill={fillFor('biceps')} stroke={strokeFor('biceps')} strokeWidth="1" />
          {/* Forearms */}
          <rect x="13" y="52" width="6" height="17" rx="3" fill={fillFor('forearms')} stroke={strokeFor('forearms')} strokeWidth="1" />
          <rect x="61" y="52" width="6" height="17" rx="3" fill={fillFor('forearms')} stroke={strokeFor('forearms')} strokeWidth="1" />
          {/* Abs */}
          <rect x="33" y="40" width="14" height="24" rx="2" fill={fillFor('abs')} stroke={strokeFor('abs')} strokeWidth="1" />
          {/* Obliques */}
          <path d="M27 40 H32 V63 H28 Z" fill={fillFor('obliques')} stroke={strokeFor('obliques')} strokeWidth="1" />
          <path d="M48 40 H53 V63 H48 Z" fill={fillFor('obliques')} stroke={strokeFor('obliques')} strokeWidth="1" />
          {/* Quads */}
          <path d="M28 66 H39 L38 94 H29 Z" fill={fillFor('quads')} stroke={strokeFor('quads')} strokeWidth="1" />
          <path d="M41 66 H52 L51 94 H42 Z" fill={fillFor('quads')} stroke={strokeFor('quads')} strokeWidth="1" />
          {/* Lower legs front */}
          <rect x="30" y="96" width="7" height="20" rx="3" fill="#2a2a2e" stroke="#3d3d43" strokeWidth="1" />
          <rect x="43" y="96" width="7" height="20" rx="3" fill="#2a2a2e" stroke="#3d3d43" strokeWidth="1" />
        </svg>

        {/* BACK VIEW */}
        <svg viewBox="0 0 80 120" className="w-16 h-24">
          {/* Head */}
          <circle cx="40" cy="12" r="7" fill="#2a2a2e" stroke="#3d3d43" strokeWidth="1" />
          {/* Upper Back / Traps */}
          <path d="M29 24 H51 L47 38 H33 Z" fill={fillFor('upper_back')} stroke={strokeFor('upper_back')} strokeWidth="1" />
          {/* Rear Shoulders */}
          <ellipse cx="22" cy="30" rx="6" ry="5" fill={fillFor('shoulders')} stroke={strokeFor('shoulders')} strokeWidth="1" />
          <ellipse cx="58" cy="30" rx="6" ry="5" fill={fillFor('shoulders')} stroke={strokeFor('shoulders')} strokeWidth="1" />
          {/* Lats */}
          <path d="M26 32 L33 38 V52 L28 49 Z" fill={fillFor('lats')} stroke={strokeFor('lats')} strokeWidth="1" />
          <path d="M54 32 L47 38 V52 L52 49 Z" fill={fillFor('lats')} stroke={strokeFor('lats')} strokeWidth="1" />
          {/* Triceps */}
          <rect x="15" y="35" width="7" height="16" rx="3" fill={fillFor('triceps')} stroke={strokeFor('triceps')} strokeWidth="1" />
          <rect x="58" y="35" width="7" height="16" rx="3" fill={fillFor('triceps')} stroke={strokeFor('triceps')} strokeWidth="1" />
          {/* Lower Back */}
          <rect x="34" y="42" width="12" height="14" rx="2" fill={fillFor('lower_back')} stroke={strokeFor('lower_back')} strokeWidth="1" />
          {/* Glutes */}
          <path d="M28 57 H52 L50 70 H30 Z" fill={fillFor('glutes')} stroke={strokeFor('glutes')} strokeWidth="1" />
          {/* Hamstrings */}
          <path d="M29 72 H39 L38 94 H30 Z" fill={fillFor('hamstrings')} stroke={strokeFor('hamstrings')} strokeWidth="1" />
          <path d="M41 72 H51 L50 94 H42 Z" fill={fillFor('hamstrings')} stroke={strokeFor('hamstrings')} strokeWidth="1" />
          {/* Calves */}
          <ellipse cx="33.5" cy="105" rx="4.5" ry="9" fill={fillFor('calves')} stroke={strokeFor('calves')} strokeWidth="1" />
          <ellipse cx="46.5" cy="105" rx="4.5" ry="9" fill={fillFor('calves')} stroke={strokeFor('calves')} strokeWidth="1" />
        </svg>
      </div>
    </div>
  );
}
