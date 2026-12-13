import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  PlusSquare,
  Share,
  Smartphone,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../app/AppContext';
import {
  ALL_EQUIPMENT_OPTIONS,
  DEFAULT_GYM_PROFILE,
} from '../../data/program';
import { calculateNutritionTargets } from '../../domain/nutrition';
import type {
  ActivityLevel,
  EquipmentId,
  EquipmentIncrements,
  Goal,
  Language,
  Sex,
} from '../../domain/types';
import { EquipmentIcon } from '../../ui/EquipmentIcon';
import { PatternGlyph } from '../../ui/PatternGlyph';

export function OnboardingFlow() {
  const { t, i18n } = useTranslation();
  const { saveProfile, saveGym, setLanguage, enterDemoMode } = useApp();
  const lang = (i18n.language === 'en' ? 'en' : 'ar') as Language;

  const isFriendPreset =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preset') === 'swimmer';

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('');
  const [sex, setSex] = useState<Sex>('male');
  const [age, setAge] = useState(22);
  const [heightCm, setHeightCm] = useState(176);
  const [weightKg, setWeightKg] = useState(74);
  const [goal, setGoal] = useState<Goal>('recomp');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate');
  const [daysPerWeek, setDaysPerWeek] = useState<3 | 4 | 5>(4);
  const [phase, setPhase] = useState<'foundation' | 'build'>('foundation');

  const [equipment, setEquipment] = useState<EquipmentId[]>(
    DEFAULT_GYM_PROFILE.equipment,
  );
  const [increments, setIncrements] = useState<EquipmentIncrements>(
    DEFAULT_GYM_PROFILE.increments,
  );
  const [saving, setSaving] = useState(false);

  const targets = useMemo(
    () =>
      calculateNutritionTargets({
        sex,
        weightKg: Math.max(40, weightKg),
        heightCm: Math.max(120, heightCm),
        age: Math.max(14, age),
        activityLevel,
        goal,
      }),
    [sex, weightKg, heightCm, age, activityLevel, goal],
  );

  const toggleEquipment = (id: EquipmentId) => {
    setEquipment((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const applyPreset = (kind: 'standard' | 'home') => {
    if (kind === 'standard') {
      setEquipment(DEFAULT_GYM_PROFILE.equipment);
    } else {
      setEquipment(['bodyweight']);
    }
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      const now = new Date().toISOString();
      await saveGym({
        id: 'default',
        equipment: Array.from(new Set<EquipmentId>(['bodyweight', ...equipment])),
        increments,
        gymProfileVersion: DEFAULT_GYM_PROFILE.gymProfileVersion ?? 2,
        updatedAt: now,
      });
      await saveProfile({
        id: 'primary',
        name: name.trim() || (lang === 'ar' ? 'بطل' : 'Athlete'),
        language: lang,
        sex,
        age: Math.max(14, age),
        heightCm: Math.max(120, heightCm),
        weightKg: Math.max(40, weightKg),
        goal,
        activityLevel,
        daysPerWeek,
        nextDayType: 'upper_a',
        phase,
        createdAt: now,
        updatedAt: now,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--bg-page)] text-[var(--text-primary)] px-4 py-6 pb-safe-modal">
      <div className="max-w-xl mx-auto">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <PatternGlyph kind="brand" className="w-6 h-6" />
            <div>
              <div className="text-[16px] font-semibold leading-tight">
                <bdi dir="ltr">{t('app.name')}</bdi>
              </div>
              <div className="text-[12px] text-[var(--text-muted)]">
                {t('onboarding.stepOf', { step })}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void setLanguage(lang === 'ar' ? 'en' : 'ar')}
            className="h-9 px-3 rounded-[8px] surface-raised text-[13px] font-medium font-mono-num text-[var(--text-secondary)]"
          >
            {lang === 'ar' ? 'EN' : 'AR'}
          </button>
        </div>

        {/* Step progress bars */}
        <div className="grid grid-cols-3 gap-2 mb-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`h-1.5 rounded-full transition-colors duration-150 ${
                n <= step ? 'bg-[var(--accent)]' : 'bg-[var(--bg-raised)]'
              }`}
            />
          ))}
        </div>

        {/* Step 1: Profile & Macros */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="space-y-1">
                <h1 className="text-[22px] font-semibold">
                  {t('onboarding.title1')}
                </h1>
                {isFriendPreset && (
                  <div className="text-[12px] text-[var(--accent)] font-medium">
                    {t('onboarding.friendPresetNotice')}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={enterDemoMode}
                className="h-8 px-3 rounded-[8px] surface-raised text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5"
              >
                <Eye size={14} strokeWidth={1.5} />
                <span>{t('onboarding.previewDemo')}</span>
              </button>
            </div>

            <div className="surface-card rounded-[16px] p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1.5">
                  <span className="text-[13px] text-[var(--text-secondary)]">
                    {t('onboarding.name')}
                  </span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('onboarding.namePlaceholder')}
                    className="w-full h-11 px-3 rounded-[10px] surface-raised text-[16px] sm:text-[14px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </label>

                <div className="space-y-1.5">
                  <span className="text-[13px] text-[var(--text-secondary)] block">
                    {t('onboarding.sex')}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(['male', 'female'] as Sex[]).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSex(s)}
                        className={`h-11 rounded-[10px] text-[14px] font-medium border transition-colors duration-150 ${
                          sex === s
                            ? 'bg-[var(--bg-raised)] border-[var(--accent)] text-[var(--text-primary)]'
                            : 'surface-raised text-[var(--text-secondary)]'
                        }`}
                      >
                        {t(`onboarding.${s}`)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <label className="block space-y-1.5">
                  <span className="text-[13px] text-[var(--text-secondary)]">
                    {t('onboarding.age')}
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value) || 0)}
                    className="w-full h-11 px-3 rounded-[10px] surface-raised font-mono-num text-[16px] sm:text-[14px] text-center outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-[13px] text-[var(--text-secondary)]">
                    {t('onboarding.heightCm')}
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={heightCm}
                    onChange={(e) => setHeightCm(Number(e.target.value) || 0)}
                    className="w-full h-11 px-3 rounded-[10px] surface-raised font-mono-num text-[16px] sm:text-[14px] text-center outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-[13px] text-[var(--text-secondary)]">
                    {t('onboarding.weightKg')}
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value) || 0)}
                    className="w-full h-11 px-3 rounded-[10px] surface-raised font-mono-num text-[16px] sm:text-[14px] text-center outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <div className="space-y-1.5">
                <span className="text-[13px] text-[var(--text-secondary)] block">
                  {t('onboarding.goal')}
                </span>
                <div className="grid grid-cols-1 gap-2">
                  {(['recomp', 'lean_cut', 'lean_bulk'] as Goal[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGoal(g)}
                      className={`h-11 px-3.5 rounded-[10px] text-[14px] font-medium border text-start flex items-center justify-between transition-colors duration-150 ${
                        goal === g
                          ? 'bg-[var(--bg-raised)] border-[var(--accent)] text-[var(--text-primary)]'
                          : 'surface-raised text-[var(--text-secondary)]'
                      }`}
                    >
                      <span>{t(`goals.${g}`)}</span>
                      {goal === g && (
                        <Check
                          size={16}
                          strokeWidth={1.5}
                          className="text-[var(--accent)]"
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1.5">
                  <span className="text-[13px] text-[var(--text-secondary)]">
                    {t('onboarding.activityLevel')}
                  </span>
                  <select
                    value={activityLevel}
                    onChange={(e) =>
                      setActivityLevel(e.target.value as ActivityLevel)
                    }
                    className="w-full h-11 px-3 rounded-[10px] surface-raised text-[16px] sm:text-[14px] text-[var(--text-primary)] outline-none"
                  >
                    {(
                      [
                        'sedentary',
                        'light',
                        'moderate',
                        'active',
                      ] as ActivityLevel[]
                    ).map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {t(`activity.${lvl}`)}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="space-y-1.5">
                  <span className="text-[13px] text-[var(--text-secondary)] block">
                    {t('onboarding.daysPerWeek')}
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {([3, 4, 5] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDaysPerWeek(d)}
                        className={`h-11 rounded-[10px] text-[13px] font-medium border transition-colors duration-150 ${
                          daysPerWeek === d
                            ? 'bg-[var(--bg-raised)] border-[var(--accent)] text-[var(--text-primary)]'
                            : 'surface-raised text-[var(--text-secondary)]'
                        }`}
                      >
                        {t('onboarding.daysUnit', { count: d })}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <span className="text-[13px] text-[var(--text-secondary)] block">
                    {t('onboarding.phaseLabel')}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(['foundation', 'build'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPhase(p)}
                        className={`h-11 px-2 rounded-[10px] text-[12px] font-medium border transition-colors duration-150 ${
                          phase === p
                            ? 'bg-[var(--bg-raised)] border-[var(--accent)] text-[var(--accent)]'
                            : 'surface-raised text-[var(--text-secondary)]'
                        }`}
                      >
                        {p === 'foundation'
                          ? t('today.phaseFoundationShort')
                          : t('today.phaseBuildShort')}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Live targets preview */}
            <div className="surface-card rounded-[16px] p-4">
              <div className="text-[13px] text-[var(--text-secondary)] mb-3">
                {t('onboarding.targetsPreview')}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div className="surface-raised rounded-[10px] p-2.5">
                  <div className="text-[12px] text-[var(--text-muted)]">
                    {t('onboarding.calories')}
                  </div>
                  <div className="font-mono-num text-[18px] font-semibold text-[var(--accent)]">
                    {targets.targetCalories}
                  </div>
                </div>
                <div className="surface-raised rounded-[10px] p-2.5">
                  <div className="text-[12px] text-[var(--text-muted)]">
                    {t('onboarding.protein')}
                  </div>
                  <div className="font-mono-num text-[18px] font-semibold">
                    {targets.proteinGrams}g
                  </div>
                </div>
                <div className="surface-raised rounded-[10px] p-2.5">
                  <div className="text-[12px] text-[var(--text-muted)]">
                    {t('onboarding.carbs')}
                  </div>
                  <div className="font-mono-num text-[18px] font-semibold">
                    {targets.carbsGrams}g
                  </div>
                </div>
                <div className="surface-raised rounded-[10px] p-2.5">
                  <div className="text-[12px] text-[var(--text-muted)]">
                    {t('onboarding.fat')}
                  </div>
                  <div className="font-mono-num text-[18px] font-semibold">
                    {targets.fatGrams}g
                  </div>
                </div>
                <div className="surface-raised rounded-[10px] p-2.5 col-span-2 sm:col-span-1">
                  <div className="text-[12px] text-[var(--text-muted)]">
                    {t('onboarding.water')}
                  </div>
                  <div className="font-mono-num text-[18px] font-semibold">
                    {targets.waterLiters}L
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStep(2)}
              className="w-full h-12 rounded-[10px] bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-[15px] flex items-center justify-center gap-2 transition-opacity duration-150"
            >
              <span>{t('onboarding.next')}</span>
              <ArrowRight
                size={18}
                strokeWidth={1.5}
                className="icon-directional"
              />
            </button>
          </div>
        )}

        {/* Step 2: Gym Equipment */}
        {step === 2 && (
          <div className="space-y-4">
            <h1 className="text-[22px] font-semibold">
              {t('onboarding.title2')}
            </h1>
            <p className="text-[14px] text-[var(--text-secondary)]">
              {t('onboarding.equipmentHint')}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => applyPreset('standard')}
                className="h-9 px-3 rounded-[8px] surface-raised text-[13px] font-medium text-[var(--text-primary)]"
              >
                {t('onboarding.presetStandard')}
              </button>
              <button
                type="button"
                onClick={() => applyPreset('home')}
                className="h-9 px-3 rounded-[8px] surface-raised text-[13px] font-medium text-[var(--text-secondary)]"
              >
                {t('onboarding.presetHome')}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ALL_EQUIPMENT_OPTIONS.map((item) => {
                const active = equipment.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleEquipment(item.id)}
                    className={`h-14 px-3.5 rounded-[12px] border text-start flex items-center justify-between gap-2.5 transition-colors duration-150 ${
                      active
                        ? 'bg-[var(--bg-raised)] border-[var(--accent)] text-[var(--text-primary)]'
                        : 'surface-card text-[var(--text-secondary)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <EquipmentIcon
                        id={item.id}
                        className={`w-5 h-5 shrink-0 ${
                          active
                            ? 'text-[var(--accent)]'
                            : 'text-[var(--text-muted)]'
                        }`}
                      />
                      <span className="text-[14px] font-medium truncate">
                        {item.label[lang]}
                      </span>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-[6px] flex items-center justify-center border shrink-0 ${
                        active
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-ink)]'
                          : 'border-[var(--border-strong)]'
                      }`}
                    >
                      {active && <Check size={14} strokeWidth={2} />}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="surface-card rounded-[16px] p-4 space-y-3">
              <div className="text-[13px] font-medium text-[var(--text-secondary)]">
                {t('onboarding.incrementsTitle')}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(
                  [
                    ['machine', 'incMachine'],
                    ['cable', 'incCable'],
                    ['dumbbell', 'incDumbbell'],
                    ['barbell', 'incBarbell'],
                  ] as const
                ).map(([key, labelKey]) => (
                  <label key={key} className="block space-y-1">
                    <span className="text-[12px] text-[var(--text-muted)]">
                      {t(`onboarding.${labelKey}`)}
                    </span>
                    <input
                      type="number"
                      step="0.5"
                      inputMode="decimal"
                      value={increments[key]}
                      onChange={(e) =>
                        setIncrements((prev) => ({
                          ...prev,
                          [key]: Number(e.target.value) || 2.5,
                        }))
                      }
                      className="w-full h-10 px-2 rounded-[8px] surface-raised font-mono-num text-[16px] sm:text-[14px] text-center outline-none"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="h-12 rounded-[10px] surface-raised text-[var(--text-primary)] font-medium text-[15px] flex items-center justify-center gap-2"
              >
                <ArrowLeft
                  size={18}
                  strokeWidth={1.5}
                  className="icon-directional"
                />
                <span>{t('onboarding.back')}</span>
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="h-12 rounded-[10px] bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-[15px] flex items-center justify-center gap-2"
              >
                <span>{t('onboarding.next')}</span>
                <ArrowRight
                  size={18}
                  strokeWidth={1.5}
                  className="icon-directional"
                />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: iPhone Home Screen Guide */}
        {step === 3 && (
          <div className="space-y-4">
            <h1 className="text-[22px] font-semibold">
              {t('onboarding.title3')}
            </h1>

            <div className="surface-card rounded-[16px] p-4 space-y-4">
              <div className="text-[15px] font-medium text-[var(--text-primary)]">
                {t('onboarding.iosGuideTitle')}
              </div>

              <div className="space-y-3">
                <div className="surface-raised rounded-[12px] p-3 flex items-center gap-3">
                  <Smartphone
                    size={18}
                    strokeWidth={1.5}
                    className="text-[var(--accent)] shrink-0"
                  />
                  <span className="text-[14px]">
                    {t('onboarding.iosStep1')}
                  </span>
                </div>
                <div className="surface-raised rounded-[12px] p-3 flex items-center gap-3">
                  <Share
                    size={18}
                    strokeWidth={1.5}
                    className="text-[var(--accent)] shrink-0"
                  />
                  <span className="text-[14px]">
                    {t('onboarding.iosStep2')}
                  </span>
                </div>
                <div className="surface-raised rounded-[12px] p-3 flex items-center gap-3">
                  <PlusSquare
                    size={18}
                    strokeWidth={1.5}
                    className="text-[var(--accent)] shrink-0"
                  />
                  <span className="text-[14px]">
                    {t('onboarding.iosStep3')}
                  </span>
                </div>
              </div>

              <p className="text-[13px] text-[var(--text-secondary)]">
                {t('onboarding.iosNote')}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="h-12 rounded-[10px] surface-raised text-[var(--text-primary)] font-medium text-[15px] flex items-center justify-center gap-2"
              >
                <ArrowLeft
                  size={18}
                  strokeWidth={1.5}
                  className="icon-directional"
                />
                <span>{t('onboarding.back')}</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleFinish()}
                className="h-12 rounded-[10px] bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-[15px] flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Check size={18} strokeWidth={1.75} />
                <span>{t('onboarding.finish')}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
