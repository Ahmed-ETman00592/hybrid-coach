import { ExternalLink, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../app/AppContext';
import { buildExerciseVideoUrl, EXERCISES } from '../../data/exercises';
import { ALL_EQUIPMENT_OPTIONS } from '../../data/program';
import { isExerciseAvailable } from '../../domain/coach';
import type { DayType, Exercise, Language } from '../../domain/types';
import { EquipmentIcon } from '../../ui/EquipmentIcon';
import {
  ExerciseMovementViewer,
  ExerciseThumb,
} from '../../ui/ExerciseVisual';
import { MuscleDiagram } from '../../ui/MuscleDiagram';

type FilterTab = 'all' | DayType | 'core';

export function LibraryPage() {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language === 'en' ? 'en' : 'ar') as Language;
  const { gym } = useApp();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterTab>('all');
  const [inMyGymOnly, setInMyGymOnly] = useState(false);
  const [selected, setSelected] = useState<Exercise | null>(null);

  const equipmentLabels = useMemo(() => {
    const map = new Map<string, string>();
    map.set('bodyweight', lang === 'ar' ? 'وزن الجسم' : 'Bodyweight');
    for (const opt of ALL_EQUIPMENT_OPTIONS) {
      map.set(opt.id, opt.label[lang]);
    }
    return map;
  }, [lang]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EXERCISES.filter((ex) => {
      if (filter !== 'all' && ex.dayGroup !== filter) return false;
      if (inMyGymOnly && !isExerciseAvailable(ex, gym.equipment)) return false;
      if (!q) return true;
      return (
        ex.name.ar.toLowerCase().includes(q) ||
        ex.name.en.toLowerCase().includes(q) ||
        ex.primaryMuscles.ar.toLowerCase().includes(q) ||
        ex.primaryMuscles.en.toLowerCase().includes(q)
      );
    });
  }, [filter, inMyGymOnly, gym.equipment, query]);

  const tabs: { id: FilterTab; label: string }[] = [
    { id: 'all', label: t('library.all') },
    { id: 'push', label: t('days.push') },
    { id: 'pull', label: t('days.pull') },
    { id: 'legs', label: t('days.legs') },
    { id: 'core', label: t('days.core') },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-[22px] font-semibold">{t('library.title')}</h1>

      <div className="space-y-3">
        <div className="relative">
          <Search
            size={18}
            strokeWidth={1.5}
            className="text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('library.search')}
            className="w-full h-11 ps-10 pe-3 rounded-[10px] surface-raised text-[14px] outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`h-9 px-3 rounded-[8px] text-[13px] font-medium shrink-0 transition-colors duration-150 ${
                filter === tab.id
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'surface-raised text-[var(--text-secondary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-[13px] text-[var(--text-secondary)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={inMyGymOnly}
            onChange={(e) => setInMyGymOnly(e.target.checked)}
            className="w-4 h-4 accent-[var(--accent)]"
          />
          <span>{t('library.inMyGymOnly')}</span>
        </label>
      </div>

      <div className="space-y-2">
        {filtered.map((ex) => {
          const available = isExerciseAvailable(ex, gym.equipment);
          return (
            <button
              key={ex.id}
              type="button"
              onClick={() => setSelected(ex)}
              className="w-full surface-card rounded-[14px] p-3 text-start flex items-center justify-between gap-3 hover:border-[var(--border-strong)] transition-colors duration-150"
            >
              <div className="flex items-center gap-3 min-w-0">
                <ExerciseThumb exercise={ex} size="md" />
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[15px] font-medium text-[var(--text-primary)]">
                      {ex.name[lang]}
                    </span>
                    {ex.ladderLevel !== undefined && (
                      <span className="font-mono-num text-[11px] px-2 py-0.5 rounded-[6px] surface-raised text-[var(--accent)]">
                        {t('library.levelTag', { level: ex.ladderLevel })}
                      </span>
                    )}
                  </div>
                  <div className="text-[12px] text-[var(--text-secondary)] truncate">
                    {ex.primaryMuscles[lang]}
                  </div>
                </div>
              </div>

              <span
                className={`text-[11px] px-2 py-0.5 rounded-[6px] shrink-0 ${
                  available
                    ? 'bg-[var(--positive)]/15 text-[var(--positive)]'
                    : 'surface-raised text-[var(--text-muted)]'
                }`}
              >
                {available
                  ? t('library.availableTag')
                  : t('library.unavailableTag')}
              </span>
            </button>
          );
        })}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-lg surface-card rounded-t-[20px] sm:rounded-[16px] p-5 space-y-4 max-h-[90vh] overflow-y-auto pb-safe">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[18px] font-semibold">
                  {selected.name[lang]}
                </h2>
                <p className="text-[13px] text-[var(--text-secondary)]">
                  {selected.primaryMuscles[lang]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="h-9 w-9 rounded-[8px] surface-raised flex items-center justify-center shrink-0"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            <ExerciseMovementViewer exercise={selected} />
            <MuscleDiagram regions={selected.muscleRegions} />

            <div className="flex flex-wrap gap-2">
              {selected.equipment.map((eq) => (
                <span
                  key={eq}
                  className="text-[12px] px-2.5 py-1 rounded-[8px] surface-raised text-[var(--text-secondary)] inline-flex items-center gap-1.5"
                >
                  <EquipmentIcon id={eq} className="w-4 h-4" />
                  <span>{equipmentLabels.get(eq) ?? eq}</span>
                </span>
              ))}
            </div>

            <div className="space-y-2">
              <h3 className="text-[13px] font-medium text-[var(--positive)]">
                {t('workout.infoCues')}
              </h3>
              <ul className="space-y-1.5 text-[14px] list-disc ps-5">
                {selected.cues[lang].map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="text-[13px] font-medium text-[var(--negative)]">
                {t('workout.infoMistakes')}
              </h3>
              <ul className="space-y-1.5 text-[14px] text-[var(--text-secondary)] list-disc ps-5">
                {selected.mistakes[lang].map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>

            <a
              href={buildExerciseVideoUrl(selected)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-10 rounded-[10px] surface-raised text-[var(--text-secondary)] font-medium text-[13px] flex items-center justify-center gap-2"
            >
              <span>{t('workout.watchVideo')}</span>
              <ExternalLink size={15} strokeWidth={1.5} />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
