import {
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  Download,
  Eye,
  KeyRound,
  PlusSquare,
  Share,
  Share2,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../app/AppContext';
import { EXERCISES } from '../../data/exercises';
import { ALL_EQUIPMENT_OPTIONS } from '../../data/program';
import { calculateNutritionTargets } from '../../domain/nutrition';
import type {
  ActivityLevel,
  EquipmentId,
  Goal,
  Language,
} from '../../domain/types';
import {
  getStoredGeminiKey,
  setStoredGeminiKey,
} from '../../domain/visionMeal';
import { EquipmentIcon } from '../../ui/EquipmentIcon';

export function SettingsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const lang = (i18n.language === 'en' ? 'en' : 'ar') as Language;
  const {
    isDemoMode,
    profile,
    gym,
    saveProfile,
    saveGym,
    setTrainingPhase,
    enterDemoMode,
    exitDemoMode,
    exportBackup,
    importBackup,
    resetAllData,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState(profile?.name ?? '');
  const [age, setAge] = useState(profile?.age ?? 22);
  const [heightCm, setHeightCm] = useState(profile?.heightCm ?? 176);
  const [weightKg, setWeightKg] = useState(profile?.weightKg ?? 74);
  const [goal, setGoal] = useState<Goal>(profile?.goal ?? 'recomp');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    profile?.activityLevel ?? 'moderate',
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedLinkNotice, setCopiedLinkNotice] = useState(false);
  const [geminiKeyInput, setGeminiKeyInput] = useState(() =>
    typeof window !== 'undefined' ? getStoredGeminiKey() : '',
  );
  const [keySavedNotice, setKeySavedNotice] = useState(false);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [showIosModal, setShowIosModal] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setName(profile.name);
    setAge(profile.age);
    setHeightCm(profile.heightCm);
    setWeightKg(profile.weightKg);
    setGoal(profile.goal);
    setActivityLevel(profile.activityLevel);
  }, [
    isDemoMode,
    profile?.id,
    profile?.name,
    profile?.age,
    profile?.heightCm,
    profile?.weightKg,
    profile?.goal,
    profile?.activityLevel,
  ]);

  const liveTargets = useMemo(() => {
    if (!profile) return null;
    return calculateNutritionTargets({
      sex: profile.sex,
      weightKg: Math.max(40, weightKg),
      heightCm: Math.max(120, heightCm),
      age: Math.max(14, age),
      activityLevel,
      goal,
    });
  }, [profile, weightKg, heightCm, age, activityLevel, goal]);

  if (!profile) return null;

  const handleSaveProfile = async () => {
    await saveProfile({
      ...profile,
      name: name.trim() || profile.name,
      age: Math.max(14, age),
      heightCm: Math.max(120, heightCm),
      weightKg: Math.max(30, weightKg),
      goal,
      activityLevel,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const toggleEquipment = (id: EquipmentId) => {
    const exists = gym.equipment.includes(id);
    const nextEq = exists
      ? gym.equipment.filter((e) => e !== id)
      : [...gym.equipment, id];
    void saveGym({
      ...gym,
      equipment: Array.from(new Set<EquipmentId>(['bodyweight', ...nextEq])),
    });
  };

  const handleExport = async () => {
    const json = await exportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `hybrid-coach-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importBackup(text);
      setBackupMessage(t('settings.importSuccess'));
    } catch {
      setBackupMessage(t('settings.importError'));
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleReset = async () => {
    if (window.confirm(t('settings.resetConfirm'))) {
      await resetAllData();
    }
  };

  const friendInviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname.split('#')[0]}?preset=swimmer`
      : 'https://ahmed-etman00592.github.io/hybrid-coach/?preset=swimmer';

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(friendInviteUrl);
      setCopiedLinkNotice(true);
      window.setTimeout(() => setCopiedLinkNotice(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleShareInvite = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: t('app.name'),
          text: t('settings.shareFriendMessage'),
          url: friendInviteUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopyInvite();
  };

  const handleSaveGeminiKey = () => {
    setStoredGeminiKey(geminiKeyInput);
    setKeySavedNotice(true);
    window.setTimeout(() => setKeySavedNotice(false), 1800);
  };

  return (
    <div className="space-y-5">
      <h1 className="text-[22px] font-semibold">{t('settings.title')}</h1>

      {/* Exercise Library Shortcut */}
      <button
        type="button"
        onClick={() => navigate('/library')}
        className="w-full surface-card rounded-[16px] p-4 flex items-center justify-between gap-3 text-start hover:border-[var(--accent)] transition-colors duration-150"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-[10px] bg-[var(--accent)]/15 text-[var(--accent)] flex items-center justify-center shrink-0">
            <BookOpen size={18} strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <div className="text-[14px] font-semibold">
              {t('settings.libraryBtn', { count: EXERCISES.length })}
            </div>
            <div className="text-[12px] text-[var(--text-secondary)] truncate">
              {t('settings.libraryHint')}
            </div>
          </div>
        </div>
        <ChevronRight
          size={18}
          strokeWidth={1.5}
          className="text-[var(--text-muted)] icon-directional shrink-0"
        />
      </button>

      {/* Profile & Nutrition */}
      <section className="surface-card rounded-[16px] p-4 space-y-4">
        <h2 className="text-[15px] font-medium">
          {t('settings.profileSection')}
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <label className="block space-y-1 col-span-2 sm:col-span-1">
            <span className="text-[12px] text-[var(--text-muted)]">
              {t('onboarding.name')}
            </span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 rounded-[8px] surface-raised text-[16px] sm:text-[14px] outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[12px] text-[var(--text-muted)]">
              {t('onboarding.age')}
            </span>
            <input
              type="number"
              value={age}
              onChange={(e) => setAge(Number(e.target.value) || 0)}
              className="w-full h-10 px-2 rounded-[8px] surface-raised font-mono-num text-[16px] sm:text-[14px] text-center outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[12px] text-[var(--text-muted)]">
              {t('onboarding.heightCm')}
            </span>
            <input
              type="number"
              value={heightCm}
              onChange={(e) => setHeightCm(Number(e.target.value) || 0)}
              className="w-full h-10 px-2 rounded-[8px] surface-raised font-mono-num text-[16px] sm:text-[14px] text-center outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[12px] text-[var(--text-muted)]">
              {t('onboarding.weightKg')}
            </span>
            <input
              type="number"
              step="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value) || 0)}
              className="w-full h-10 px-2 rounded-[8px] surface-raised font-mono-num text-[16px] sm:text-[14px] text-center outline-none"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-[12px] text-[var(--text-muted)]">
              {t('onboarding.goal')}
            </span>
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value as Goal)}
              className="w-full h-10 px-3 rounded-[8px] surface-raised text-[16px] sm:text-[14px] outline-none"
            >
              <option value="recomp">{t('goals.recomp')}</option>
              <option value="lean_cut">{t('goals.lean_cut')}</option>
              <option value="lean_bulk">{t('goals.lean_bulk')}</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-[12px] text-[var(--text-muted)]">
              {t('onboarding.activityLevel')}
            </span>
            <select
              value={activityLevel}
              onChange={(e) =>
                setActivityLevel(e.target.value as ActivityLevel)
              }
              className="w-full h-10 px-3 rounded-[8px] surface-raised text-[16px] sm:text-[14px] outline-none"
            >
              {(
                ['sedentary', 'light', 'moderate', 'active'] as ActivityLevel[]
              ).map((lvl) => (
                <option key={lvl} value={lvl}>
                  {t(`activity.${lvl}`)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {liveTargets && (
          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="surface-raised rounded-[8px] p-2">
              <div className="text-[11px] text-[var(--text-muted)]">
                {t('onboarding.calories')}
              </div>
              <div className="font-mono-num text-[15px] font-semibold text-[var(--accent)]">
                {liveTargets.targetCalories}
              </div>
            </div>
            <div className="surface-raised rounded-[8px] p-2">
              <div className="text-[11px] text-[var(--text-muted)]">
                {t('onboarding.protein')}
              </div>
              <div className="font-mono-num text-[15px] font-semibold">
                {liveTargets.proteinGrams}g
              </div>
            </div>
            <div className="surface-raised rounded-[8px] p-2">
              <div className="text-[11px] text-[var(--text-muted)]">
                {t('onboarding.carbs')}
              </div>
              <div className="font-mono-num text-[15px] font-semibold">
                {liveTargets.carbsGrams}g
              </div>
            </div>
            <div className="surface-raised rounded-[8px] p-2">
              <div className="text-[11px] text-[var(--text-muted)]">
                {t('onboarding.fat')}
              </div>
              <div className="font-mono-num text-[15px] font-semibold">
                {liveTargets.fatGrams}g
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => void handleSaveProfile()}
          className="h-10 px-4 rounded-[10px] bg-[var(--accent)] text-[var(--accent-ink)] text-[14px] font-semibold inline-flex items-center gap-2"
        >
          <Check size={16} strokeWidth={1.75} />
          <span>
            {savedNotice ? t('settings.savedToast') : t('settings.saveProfile')}
          </span>
        </button>
      </section>

      {/* Gym Equipment with visual icons */}
      <section className="surface-card rounded-[16px] p-4 space-y-3">
        <h2 className="text-[15px] font-medium">{t('settings.gymSection')}</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {ALL_EQUIPMENT_OPTIONS.map((item) => {
            const active = gym.equipment.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleEquipment(item.id)}
                className={`h-11 px-3 rounded-[10px] border text-start flex items-center justify-between gap-2 text-[13px] font-medium transition-colors duration-150 ${
                  active
                    ? 'bg-[var(--bg-raised)] border-[var(--accent)] text-[var(--text-primary)]'
                    : 'surface-raised text-[var(--text-secondary)]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <EquipmentIcon
                    id={item.id}
                    className={`w-4 h-4 shrink-0 ${
                      active
                        ? 'text-[var(--accent)]'
                        : 'text-[var(--text-muted)]'
                    }`}
                  />
                  <span className="truncate">{item.label[lang]}</span>
                </div>
                {active && (
                  <Check
                    size={15}
                    strokeWidth={1.75}
                    className="text-[var(--accent)] shrink-0"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
          {(
            [
              ['machine', 'incMachine'],
              ['cable', 'incCable'],
              ['dumbbell', 'incDumbbell'],
              ['barbell', 'incBarbell'],
            ] as const
          ).map(([key, labelKey]) => (
            <label key={key} className="block space-y-1">
              <span className="text-[11px] text-[var(--text-muted)]">
                {t(`onboarding.${labelKey}`)}
              </span>
              <input
                type="number"
                step="0.5"
                value={gym.increments[key]}
                onChange={(e) =>
                  void saveGym({
                    ...gym,
                    increments: {
                      ...gym.increments,
                      [key]: Number(e.target.value) || 2.5,
                    },
                  })
                }
                className="w-full h-10 px-2 rounded-[8px] surface-raised font-mono-num text-[16px] sm:text-[13px] text-center outline-none"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Share Invite Link with Gym Buddy + Phase Toggle */}
      <section className="surface-card rounded-[16px] p-4 space-y-3">
        <div className="space-y-1">
          <h2 className="text-[15px] font-medium">
            {t('settings.shareSection')}
          </h2>
          <p className="text-[12px] text-[var(--text-secondary)]">
            {t('settings.shareHint')}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleShareInvite()}
            className="h-10 px-3.5 rounded-[10px] btn-accent text-[13px] font-semibold inline-flex items-center gap-2"
          >
            <Share2 size={15} strokeWidth={1.75} />
            <span>{t('settings.shareBtn')}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCopyInvite()}
            className="h-10 px-3.5 rounded-[10px] surface-raised text-[13px] font-medium inline-flex items-center gap-2"
          >
            {copiedLinkNotice ? (
              <Check size={15} className="text-[var(--positive)]" />
            ) : (
              <Copy size={15} strokeWidth={1.5} />
            )}
            <span>
              {copiedLinkNotice
                ? t('settings.copiedLink')
                : t('settings.copyLinkBtn')}
            </span>
          </button>
        </div>

        <div className="pt-2 border-t hairline-border space-y-2">
          <div className="text-[13px] font-medium text-[var(--text-secondary)]">
            {t('onboarding.phaseLabel')}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(['foundation', 'build'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => void setTrainingPhase(p)}
                className={`h-10 px-3 rounded-[9px] border text-[12px] font-medium ${
                  (profile.phase ?? 'foundation') === p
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
      </section>

      {/* Optional Local Gemini Vision Key */}
      <section className="surface-card rounded-[16px] p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-[15px] font-medium">
          <KeyRound size={16} className="text-[var(--accent)]" />
          <span>{t('nutrition.visionKeyTitle')}</span>
        </div>
        <p className="text-[12px] text-[var(--text-secondary)]">
          {t('nutrition.visionKeyDesc')}
        </p>
        <div className="flex gap-2">
          <input
            type="password"
            dir="ltr"
            value={geminiKeyInput}
            onChange={(e) => setGeminiKeyInput(e.target.value)}
            placeholder="Gemini API key"
            className="flex-1 min-w-0 h-10 px-3 rounded-[8px] surface-raised text-[16px] sm:text-[13px] outline-none"
          />
          <button
            type="button"
            onClick={handleSaveGeminiKey}
            className="h-10 px-3.5 rounded-[8px] btn-accent text-[13px] font-semibold"
          >
            {keySavedNotice ? t('settings.savedToast') : t('today.saveWeight')}
          </button>
        </div>
      </section>

      {/* Demo Mode */}
      <section className="surface-card rounded-[16px] p-4 space-y-3">
        <h2 className="text-[15px] font-medium">{t('settings.demoSection')}</h2>
        <p className="text-[13px] text-[var(--text-secondary)]">
          {t('settings.demoHint')}
        </p>
        <button
          type="button"
          onClick={() => (isDemoMode ? void exitDemoMode() : enterDemoMode())}
          className="h-10 px-4 rounded-[10px] surface-raised border border-[var(--border-strong)] text-[13px] font-medium inline-flex items-center gap-2"
        >
          <Eye size={16} strokeWidth={1.5} />
          <span>
            {isDemoMode
              ? t('settings.exitDemoBtn')
              : t('settings.enterDemoBtn')}
          </span>
        </button>
      </section>

      {/* JSON Backup & iOS Guide */}
      <section className="surface-card rounded-[16px] p-4 space-y-3">
        <h2 className="text-[15px] font-medium">
          {t('settings.backupSection')}
        </h2>
        <p className="text-[13px] text-[var(--text-secondary)]">
          {t('settings.backupHint')}
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="h-10 px-3.5 rounded-[10px] surface-raised text-[13px] font-medium inline-flex items-center gap-2"
          >
            <Download size={16} strokeWidth={1.5} />
            <span>{t('settings.exportBtn')}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-10 px-3.5 rounded-[10px] surface-raised text-[13px] font-medium inline-flex items-center gap-2"
          >
            <Upload size={16} strokeWidth={1.5} />
            <span>{t('settings.importBtn')}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setShowIosModal(true)}
            className="h-10 px-3.5 rounded-[10px] surface-raised text-[13px] font-medium inline-flex items-center gap-2"
          >
            <Smartphone size={16} strokeWidth={1.5} />
            <span>{t('settings.iosGuideBtn')}</span>
          </button>
        </div>

        {backupMessage && (
          <p className="text-[13px] text-[var(--accent)]">{backupMessage}</p>
        )}
      </section>

      {/* Danger Zone */}
      <section className="surface-card rounded-[16px] p-4 space-y-3">
        <h2 className="text-[15px] font-medium text-[var(--negative)]">
          {t('settings.dangerSection')}
        </h2>
        <button
          type="button"
          onClick={() => void handleReset()}
          className="h-10 px-4 rounded-[10px] border border-[var(--negative)]/40 text-[var(--negative)] text-[13px] font-medium inline-flex items-center gap-2"
        >
          <Trash2 size={16} strokeWidth={1.5} />
          <span>{t('settings.resetBtn')}</span>
        </button>
      </section>

      {showIosModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md surface-card rounded-t-[20px] sm:rounded-[16px] p-5 space-y-3 pb-safe-modal">
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-semibold">
                {t('onboarding.title3')}
              </h3>
              <button
                type="button"
                onClick={() => setShowIosModal(false)}
                className="h-9 w-9 rounded-[8px] surface-raised flex items-center justify-center"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>
            <div className="space-y-2.5 text-[14px]">
              <div className="surface-raised rounded-[10px] p-3 flex items-center gap-2.5">
                <Smartphone
                  size={18}
                  strokeWidth={1.5}
                  className="text-[var(--accent)] shrink-0"
                />
                <span>{t('onboarding.iosStep1')}</span>
              </div>
              <div className="surface-raised rounded-[10px] p-3 flex items-center gap-2.5">
                <Share
                  size={18}
                  strokeWidth={1.5}
                  className="text-[var(--accent)] shrink-0"
                />
                <span>{t('onboarding.iosStep2')}</span>
              </div>
              <div className="surface-raised rounded-[10px] p-3 flex items-center gap-2.5">
                <PlusSquare
                  size={18}
                  strokeWidth={1.5}
                  className="text-[var(--accent)] shrink-0"
                />
                <span>{t('onboarding.iosStep3')}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
