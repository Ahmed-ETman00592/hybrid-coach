import {
  Camera,
  Check,
  ExternalLink,
  KeyRound,
  Mic,
  MicOff,
  Plus,
  Search,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../app/AppContext';
import { EGYPTIAN_FOODS, type EgyptianFoodItem } from '../../data/egyptianFoods';
import {
  estimateVisualMeal,
  normalizeArabicText,
  parseEgyptianMealText,
} from '../../domain/mealParser';
import {
  computeMetabolicCalibration,
  suggestGapCloserMeals,
} from '../../domain/nutrition';
import type { Language, ProteinLog } from '../../domain/types';
import {
  analyzeMealImageWithGemini,
  fileToResizedImage,
  getStoredGeminiKey,
  setStoredGeminiKey,
  type VisionMealAnalysis,
} from '../../domain/visionMeal';

type InputMode = 'nlp' | 'visual' | 'camera';

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export function SmartNutritionCard({
  todayIso,
  todayLog,
}: {
  todayIso: string;
  todayLog: ProteinLog;
}) {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language === 'en' ? 'en' : 'ar') as Language;
  const {
    profile,
    proteinLogs,
    bodyWeights,
    nutritionTargets,
    addMealEntry,
    removeMealEntry,
    toggleCaloriesOnTrack,
  } = useApp();

  const [showStudio, setShowStudio] = useState(false);
  const [showAllFoods, setShowAllFoods] = useState(false);
  const [mode, setMode] = useState<InputMode>('nlp');
  const [sentence, setSentence] = useState('');
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // Visual 3-tap estimator state
  const [proteinLvl, setProteinLvl] = useState<0 | 1 | 2 | 3>(2);
  const [carbLvl, setCarbLvl] = useState<0 | 1 | 2 | 3>(2);
  const [fatStyle, setFatStyle] = useState<'lean' | 'home' | 'fried'>('home');
  const [visualName, setVisualName] = useState('');

  // Gemini Vision state
  const [geminiKey, setGeminiKey] = useState(() =>
    typeof window !== 'undefined' ? getStoredGeminiKey() : '',
  );
  const [keyDraft, setKeyDraft] = useState(() =>
    typeof window !== 'undefined' ? getStoredGeminiKey() : '',
  );
  const [visionLoading, setVisionLoading] = useState(false);
  const [visionError, setVisionError] = useState<string | null>(null);
  const [visionPreviewUrl, setVisionPreviewUrl] = useState<string | null>(null);
  const [visionPortion, setVisionPortion] = useState<0.5 | 0.75 | 1 | 1.25>(1);
  const [visionNote, setVisionNote] = useState('');
  const [editingKey, setEditingKey] = useState(false);
  const [visionResult, setVisionResult] = useState<VisionMealAnalysis | null>(
    null,
  );
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const quickCameraInputRef = useRef<HTMLInputElement | null>(null);
  const visionAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      visionAbortRef.current?.abort();
    };
  }, []);

  const calTarget = nutritionTargets?.targetCalories ?? 2200;
  const proteinTarget = nutritionTargets?.proteinGrams ?? 140;
  const currentCalories = todayLog.caloriesEstimated ?? 0;
  const currentProtein = todayLog.proteinGrams ?? 0;
  const currentCarbs = todayLog.carbsGrams ?? 0;
  const currentFat = todayLog.fatGrams ?? 0;

  const calPct = Math.min(100, Math.round((currentCalories / Math.max(1, calTarget)) * 100));
  const proteinPct = Math.min(100, Math.round((currentProtein / Math.max(1, proteinTarget)) * 100));

  const remainingCalories = calTarget - currentCalories;
  const remainingProtein = Math.max(0, proteinTarget - currentProtein);

  const parsedResult = useMemo(
    () => parseEgyptianMealText(sentence, lang),
    [sentence, lang],
  );

  const catalogMatches = useMemo(() => {
    const q = normalizeArabicText(sentence);
    if (!q) {
      return showAllFoods ? EGYPTIAN_FOODS : EGYPTIAN_FOODS.slice(0, 8);
    }
    const matches = EGYPTIAN_FOODS.filter(
      (f) =>
        normalizeArabicText(f.name.ar).includes(q) ||
        normalizeArabicText(f.name.en).includes(q) ||
        f.keywords.some((kw) => normalizeArabicText(kw).includes(q)),
    );
    if (matches.length > 0) return matches.slice(0, 12);
    // Fallback: match any individual word from a multi-word meal sentence
    const tokens = q.split(' ').filter((w) => w.length >= 2);
    if (tokens.length > 1) {
      const tokenMatches = EGYPTIAN_FOODS.filter((f) =>
        tokens.some(
          (tok) =>
            normalizeArabicText(f.name.ar).includes(tok) ||
            normalizeArabicText(f.name.en).includes(tok) ||
            f.keywords.some((kw) => normalizeArabicText(kw).includes(tok)),
        ),
      );
      if (tokenMatches.length > 0) return tokenMatches.slice(0, 12);
    }
    return EGYPTIAN_FOODS.slice(0, 8);
  }, [sentence, showAllFoods]);

  const visualPreview = useMemo(
    () =>
      estimateVisualMeal({
        proteinLevel: proteinLvl,
        carbLevel: carbLvl,
        fatStyle,
        customName: visualName,
        lang,
      }),
    [proteinLvl, carbLvl, fatStyle, visualName, lang],
  );

  const gapClosers = useMemo(
    () =>
      remainingProtein >= 15 || remainingCalories >= 200
        ? suggestGapCloserMeals(remainingCalories, remainingProtein, lang)
        : [],
    [remainingCalories, remainingProtein, lang],
  );

  const calibration = useMemo(
    () =>
      computeMetabolicCalibration({
        proteinLogs,
        bodyWeights,
        targetCalories: calTarget,
        goal: profile?.goal ?? 'recomp',
        asOfDateIso: todayIso,
      }),
    [proteinLogs, bodyWeights, calTarget, profile?.goal, todayIso],
  );

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: unknown })
          .webkitSpeechRecognition,
    );

  const handleToggleVoice = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const Ctor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike })
        .SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = lang === 'ar' ? 'ar-EG' : 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript ?? '';
      if (transcript) {
        setSentence((prev) => (prev ? `${prev} و${transcript}` : transcript));
      }
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleAddParsedMeal = async () => {
    if (parsedResult.items.length === 0) return;
    const label = parsedResult.items
      .map((i) => `${i.quantity > 1 || i.quantity < 1 ? `${i.quantity} ` : ''}${i.label}`)
      .join(' + ');
    await addMealEntry(
      {
        label,
        calories: parsedResult.totalCalories,
        proteinG: parsedResult.totalProteinG,
        carbsG: parsedResult.totalCarbsG,
        fatG: parsedResult.totalFatG,
        source: 'nlp',
      },
      todayIso,
    );
    setSentence('');
  };

  const handleAddFoodItem = async (food: EgyptianFoodItem, qty = food.defaultQty) => {
    await addMealEntry(
      {
        label: `${qty} × ${food.name[lang]}`,
        calories: Math.round(food.calories * qty),
        proteinG: Math.round(food.proteinG * qty * 10) / 10,
        carbsG: Math.round(food.carbsG * qty * 10) / 10,
        fatG: Math.round(food.fatG * qty * 10) / 10,
        source: 'quick',
      },
      todayIso,
    );
  };

  const handleAddVisualMeal = async () => {
    await addMealEntry(
      {
        label: visualPreview.label,
        calories: visualPreview.calories,
        proteinG: visualPreview.proteinG,
        carbsG: visualPreview.carbsG,
        fatG: visualPreview.fatG,
        source: 'visual',
      },
      todayIso,
    );
    setVisualName('');
    setShowStudio(false);
  };

  const handleSaveApiKey = () => {
    const trimmed = keyDraft.trim();
    setStoredGeminiKey(trimmed);
    setGeminiKey(trimmed);
    setEditingKey(false);
    setVisionError(null);
  };

  const handleCancelVision = () => {
    visionAbortRef.current?.abort();
    visionAbortRef.current = null;
    setVisionLoading(false);
  };

  const handleCloseStudio = () => {
    handleCancelVision();
    setShowStudio(false);
  };

  const handlePhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    visionAbortRef.current?.abort();
    const controller = new AbortController();
    visionAbortRef.current = controller;

    setMode('camera');
    setShowStudio(true);
    setVisionError(null);
    setVisionResult(null);
    setVisionPreviewUrl(null);
    setVisionPortion(1);
    setVisionLoading(true);
    try {
      const resized = await fileToResizedImage(file);
      if (controller.signal.aborted) return;
      setVisionPreviewUrl(resized.dataUrl);
      const res = await analyzeMealImageWithGemini(
        resized,
        geminiKey,
        lang,
        visionNote,
        { signal: controller.signal },
      );
      if (controller.signal.aborted) return;
      setVisionResult(res);
      setVisionPreviewUrl(res.previewDataUrl);
    } catch (err) {
      if (controller.signal.aborted) return;
      const code = err instanceof Error ? err.message : 'UNKNOWN';
      if (code === 'ABORTED') return;
      const known: Record<string, string> = {
        INVALID_API_KEY: 'nutrition.visionInvalidKey',
        QUOTA: 'nutrition.visionQuota',
        TIMEOUT: 'nutrition.visionTimeout',
        NETWORK: 'nutrition.visionNetwork',
        NO_FOOD_DETECTED: 'nutrition.visionNoFood',
      };
      const base = t(known[code] ?? 'nutrition.visionError');
      setVisionError(
        known[code] ? base : `${base} (${code.slice(0, 130)})`,
      );
    } finally {
      if (visionAbortRef.current === controller) {
        visionAbortRef.current = null;
        setVisionLoading(false);
      }
    }
  };

  const handleQuickCameraTap = () => {
    setMode('camera');
    if (geminiKey) {
      quickCameraInputRef.current?.click();
    } else {
      setShowStudio(true);
    }
  };

  const scaledVisionCal = visionResult
    ? Math.round(visionResult.totalCalories * visionPortion)
    : 0;
  const scaledVisionProt = visionResult
    ? Math.round(visionResult.totalProteinG * visionPortion * 10) / 10
    : 0;
  const scaledVisionCarbs = visionResult
    ? Math.round(visionResult.totalCarbsG * visionPortion * 10) / 10
    : 0;
  const scaledVisionFat = visionResult
    ? Math.round(visionResult.totalFatG * visionPortion * 10) / 10
    : 0;

  const afterVisionRemainingCal = remainingCalories - scaledVisionCal;
  const afterVisionRemainingProt = Math.max(0, remainingProtein - scaledVisionProt);

  const handleConfirmVisionResult = async () => {
    if (!visionResult) return;
    const portionNote =
      visionPortion !== 1 ? ` (${visionPortion}x)` : '';
    await addMealEntry(
      {
        label: `${visionResult.mealTitle}${portionNote}`,
        calories: scaledVisionCal,
        proteinG: scaledVisionProt,
        carbsG: scaledVisionCarbs,
        fatG: scaledVisionFat,
        source: 'vision',
      },
      todayIso,
    );
    setVisionResult(null);
    setVisionPreviewUrl(null);
    setVisionNote('');
    setShowStudio(false);
  };

  return (
    <>
      <input
        ref={quickCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => void handlePhotoSelected(e)}
        className="hidden"
      />
      <section className="surface-card rounded-[16px] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[14px] font-medium">
            <Utensils
              size={18}
              strokeWidth={1.5}
              className="text-[var(--text-secondary)]"
            />
            <span>{t('today.nutritionCard')}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setMode('nlp');
              setShowStudio(true);
            }}
            className="h-8 px-2.5 rounded-[8px] surface-raised text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-[12px] font-medium inline-flex items-center gap-1"
          >
            <Plus size={14} strokeWidth={1.75} />
            <span>{t('nutrition.logMealBtn')}</span>
          </button>
        </div>

        {/* Hero Remaining Budget Readout */}
        <div className="rounded-[12px] bg-[var(--bg-deepest)] border hairline-border p-3 space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <div className="text-[11px] text-[var(--text-muted)]">
                {t('nutrition.remainingTodayTitle')}
              </div>
              {remainingCalories >= 0 ? (
                <div className="flex items-baseline gap-1.5 font-mono-num">
                  <span className="text-[26px] font-semibold leading-none text-[var(--accent)]">
                    {remainingCalories}
                  </span>
                  <span className="text-[12px] text-[var(--text-secondary)]">
                    kcal
                  </span>
                </div>
              ) : (
                <div className="font-mono-num text-[14px] font-semibold text-[var(--negative)]">
                  {t('nutrition.overCaloriesBy', {
                    kcal: Math.abs(remainingCalories),
                  })}
                </div>
              )}
            </div>

            <div className="text-end">
              <div className="text-[11px] text-[var(--text-muted)]">
                {t('onboarding.protein')}
              </div>
              <div className="font-mono-num text-[18px] font-semibold text-[var(--positive)]">
                {Math.round(remainingProtein)}g
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono-num text-[var(--text-muted)]">
                <span>{t('onboarding.calories')}</span>
                <span>
                  {currentCalories}/{calTarget}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--bg-raised)] overflow-hidden">
                <div
                  className="gauge-fill bg-[var(--accent)]"
                  style={{ transform: `scaleX(${calPct / 100})` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono-num text-[var(--text-muted)]">
                <span>{t('onboarding.protein')}</span>
                <span>
                  {currentProtein}/{proteinTarget}g
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--bg-raised)] overflow-hidden">
                <div
                  className="gauge-fill bg-[var(--positive)]"
                  style={{ transform: `scaleX(${proteinPct / 100})` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Primary 1-Tap AI Camera Plate Button */}
        <button
          type="button"
          onClick={handleQuickCameraTap}
          className="w-full h-11 rounded-[10px] btn-accent text-[13px] font-semibold flex items-center justify-center gap-2"
        >
          <Camera size={17} strokeWidth={1.85} />
          <span>{t('nutrition.snapHeroBtn')}</span>
        </button>

        {/* Carbs / Fat quiet strip */}
        {(currentCarbs > 0 || currentFat > 0) && (
          <div className="flex items-center gap-3 text-[11px] font-mono-num text-[var(--text-muted)]">
            <span>
              {t('onboarding.carbs')}: {currentCarbs}g
            </span>
            <span>·</span>
            <span>
              {t('onboarding.fat')}: {currentFat}g
            </span>
          </div>
        )}

        {/* Quick Sentence + Mic Bar right inside Today card */}
        <div className="flex items-center gap-1.5">
          <div className="flex-1 relative">
            <Search
              size={14}
              strokeWidth={1.5}
              className="absolute top-1/2 -translate-y-1/2 start-2.5 text-[var(--text-muted)]"
            />
            <input
              type="text"
              value={sentence}
              onChange={(e) => setSentence(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && parsedResult.items.length > 0) {
                  void handleAddParsedMeal();
                }
              }}
              placeholder={t('nutrition.sentencePlaceholder')}
              className="w-full h-9 ps-8 pe-2.5 rounded-[8px] bg-[var(--bg-deepest)] border hairline-border text-[16px] sm:text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--accent)]"
            />
          </div>

          {speechSupported && (
            <button
              type="button"
              onClick={handleToggleVoice}
              aria-label={t('nutrition.micLabel')}
              className={`h-9 w-9 rounded-[8px] border flex items-center justify-center shrink-0 ${
                listening
                  ? 'bg-[var(--negative)]/15 border-[var(--negative)] text-[var(--negative)]'
                  : 'surface-raised text-[var(--text-secondary)]'
              }`}
            >
              {listening ? (
                <MicOff size={15} strokeWidth={1.5} />
              ) : (
                <Mic size={15} strokeWidth={1.5} />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setMode('camera');
              setShowStudio(true);
            }}
            aria-label={t('nutrition.cameraMode')}
            className="h-9 w-9 rounded-[8px] surface-raised text-[var(--text-secondary)] hover:text-[var(--accent)] flex items-center justify-center shrink-0"
          >
            <Camera size={15} strokeWidth={1.5} />
          </button>
        </div>

        {/* Live NLP Parse Preview Pill */}
        {parsedResult.items.length > 0 && (
          <div className="rounded-[10px] bg-[var(--bg-deepest)] border border-[var(--accent)]/40 p-2.5 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {parsedResult.items.map((it) => (
                <span
                  key={`${it.foodId}_${it.quantity}`}
                  className="text-[11px] px-2 py-1 rounded-[6px] surface-raised text-[var(--text-primary)]"
                >
                  {it.quantity} {it.label} ({it.calories} kcal · {it.proteinG}g P)
                </span>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-num text-[12px] text-[var(--accent)] font-medium">
                {parsedResult.totalCalories} kcal · {parsedResult.totalProteinG}g P
              </span>
              <button
                type="button"
                onClick={() => void handleAddParsedMeal()}
                className="h-8 px-3 rounded-[8px] btn-accent text-[12px] font-semibold inline-flex items-center gap-1"
              >
                <Plus size={13} strokeWidth={2} />
                <span>{t('nutrition.addParsed')}</span>
              </button>
            </div>
          </div>
        )}

        {/* Self-Calibrating Metabolism Banner */}
        <div className="rounded-[10px] bg-[var(--bg-deepest)] border hairline-border px-3 py-2 text-[11px] text-[var(--text-secondary)]">
          {calibration.status === 'collecting_data' ? (
            <span>
              {t('nutrition.calibCollecting', {
                meals: calibration.loggedDaysCount,
                weights: calibration.weightSamplesCount,
              })}
            </span>
          ) : calibration.status === 'on_track' ? (
            <span className="text-[var(--positive)]">
              {t('nutrition.calibOnTrack', {
                tdee: calibration.estimatedTdee ?? calTarget,
              })}
            </span>
          ) : (
            <span className="text-[var(--accent)]">
              {calibration.status === 'reduce_slightly'
                ? t('nutrition.calibReduce', {
                    kcal: Math.abs(calibration.suggestedAdjustmentKcal),
                  })
                : t('nutrition.calibIncrease', {
                    kcal: calibration.suggestedAdjustmentKcal,
                  })}
            </span>
          )}
        </div>

        {/* Today's Logged Meals List (compact) */}
        {todayLog.meals && todayLog.meals.length > 0 && (
          <div className="space-y-1.5 max-h-32 overflow-y-auto">
            {todayLog.meals.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-2 rounded-[8px] surface-raised px-2.5 py-1.5 text-[12px]"
              >
                <span className="truncate text-[var(--text-primary)]">
                  {m.label}
                </span>
                <div className="flex items-center gap-2 shrink-0 font-mono-num text-[11px] text-[var(--text-secondary)]">
                  <span>{m.calories} kcal</span>
                  <span className="text-[var(--positive)]">{m.proteinG}g</span>
                  <button
                    type="button"
                    onClick={() => void removeMealEntry(m.id, todayIso)}
                    aria-label={t('workout.cancel')}
                    className="text-[var(--text-muted)] hover:text-[var(--negative)]"
                  >
                    <Trash2 size={12} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Gap-Closer 1-Tap Suggestions when remaining protein/kcal needed */}
        {gapClosers.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="text-[11px] text-[var(--text-muted)] flex items-center justify-between">
              <span>{t('nutrition.gapCloserTitle')}</span>
              <span className="font-mono-num">
                {t('nutrition.remainingSummary', {
                  kcal: Math.max(0, remainingCalories),
                  protein: Math.round(remainingProtein),
                })}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {gapClosers.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() =>
                    void addMealEntry(
                      {
                        label: g.label,
                        calories: g.calories,
                        proteinG: g.proteinG,
                        carbsG: g.carbsG,
                        fatG: g.fatG,
                        source: 'quick',
                      },
                      todayIso,
                    )
                  }
                  className="text-[11px] px-2.5 py-1.5 rounded-[8px] surface-raised hover:border-[var(--accent)] text-[var(--text-primary)] text-start"
                >
                  + {g.label} ({g.proteinG}g P)
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => void toggleCaloriesOnTrack(todayIso)}
          className={`w-full h-9 px-3 rounded-[8px] border text-[13px] font-medium flex items-center justify-between transition-colors duration-150 ${
            todayLog.caloriesOnTrack
              ? 'bg-[var(--bg-raised)] border-[var(--positive)] text-[var(--positive)]'
              : 'surface-raised text-[var(--text-secondary)]'
          }`}
        >
          <span>{t('today.caloriesOnTrack')}</span>
          <Check size={16} strokeWidth={1.75} />
        </button>
      </section>

      {/* Full Nutrition Studio Modal (Catalog + Visual 3-Tap + AI Camera) */}
      {showStudio && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-lg surface-card rounded-t-[20px] sm:rounded-[16px] p-4 sm:p-5 space-y-4 max-h-[90dvh] overflow-y-auto pb-safe-modal">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[17px] font-semibold">
                {t('nutrition.studioTitle')}
              </h3>
              <button
                type="button"
                onClick={handleCloseStudio}
                className="h-9 w-9 rounded-[8px] surface-raised flex items-center justify-center"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            {/* 3-Tab Mode Selector */}
            <div className="grid grid-cols-3 gap-1.5 bg-[var(--bg-deepest)] p-1 rounded-[10px] border hairline-border">
              {(
                [
                  { id: 'nlp', label: t('nutrition.tabEgyptian') },
                  { id: 'visual', label: t('nutrition.tabVisual') },
                  { id: 'camera', label: t('nutrition.tabCamera') },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMode(tab.id)}
                  className={`h-8 px-2 rounded-[7px] text-[12px] font-medium truncate transition-colors duration-150 ${
                    mode === tab.id
                      ? 'bg-[var(--bg-raised)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* MODE 1: Egyptian NLP + Quick Food Catalog */}
            {mode === 'nlp' && (
              <div className="space-y-3">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={sentence}
                    onChange={(e) => setSentence(e.target.value)}
                    placeholder={t('nutrition.sentencePlaceholder')}
                    className="flex-1 min-w-0 h-10 px-3 rounded-[9px] bg-[var(--bg-deepest)] border hairline-border text-[16px] sm:text-[13px] outline-none focus:border-[var(--accent)]"
                  />
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={handleToggleVoice}
                      className={`h-10 w-10 rounded-[9px] border flex items-center justify-center shrink-0 ${
                        listening
                          ? 'bg-[var(--negative)]/15 border-[var(--negative)] text-[var(--negative)]'
                          : 'surface-raised text-[var(--text-secondary)]'
                      }`}
                    >
                      {listening ? <MicOff size={16} /> : <Mic size={16} />}
                    </button>
                  )}
                </div>

                {parsedResult.items.length > 0 && (
                  <div className="rounded-[12px] bg-[var(--bg-deepest)] border border-[var(--accent)]/40 p-3 space-y-2">
                    <div className="space-y-1">
                      {parsedResult.items.map((it) => (
                        <div
                          key={`${it.foodId}_${it.quantity}`}
                          className="flex items-center justify-between text-[12px]"
                        >
                          <span>
                            {it.quantity} {it.label}
                          </span>
                          <span className="font-mono-num text-[var(--text-secondary)]">
                            {it.calories} kcal · {it.proteinG}g P
                          </span>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleAddParsedMeal()}
                      className="w-full h-10 rounded-[9px] btn-accent text-[13px] font-semibold"
                    >
                      {t('nutrition.addParsed')} ({parsedResult.totalCalories} kcal ·{' '}
                      {parsedResult.totalProteinG}g P)
                    </button>
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[12px] text-[var(--text-muted)]">
                    <span>{t('nutrition.quickFoodsTitle')}</span>
                    {!normalizeArabicText(sentence) && (
                      <button
                        type="button"
                        onClick={() => setShowAllFoods((v) => !v)}
                        className="text-[11px] font-medium text-[var(--accent)] hover:underline shrink-0"
                      >
                        {showAllFoods
                          ? t('scada.showLess')
                          : t('scada.showAll', { count: EGYPTIAN_FOODS.length })}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 max-h-60 overflow-y-auto">
                    {catalogMatches.map((food) => (
                      <button
                        key={food.id}
                        type="button"
                        onClick={() => void handleAddFoodItem(food)}
                        className="w-full rounded-[10px] surface-raised px-3 py-2 flex items-center justify-between gap-2 text-start hover:border-[var(--accent)]"
                      >
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium truncate">
                            {food.name[lang]}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)]">
                            {food.defaultQty} {food.unit[lang]}
                          </div>
                        </div>
                        <div className="font-mono-num text-[11px] text-[var(--accent)] shrink-0">
                          +{Math.round(food.calories * food.defaultQty)} kcal ·{' '}
                          {Math.round(food.proteinG * food.defaultQty)}g P
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* MODE 2: 3-Tap Visual Estimator */}
            {mode === 'visual' && (
              <div className="space-y-3.5">
                <label className="block space-y-1">
                  <span className="text-[12px] text-[var(--text-muted)]">
                    {t('nutrition.visualNameLabel')}
                  </span>
                  <input
                    type="text"
                    value={visualName}
                    onChange={(e) => setVisualName(e.target.value)}
                    placeholder={t('nutrition.visualNamePlaceholder')}
                    className="w-full h-10 px-3 rounded-[9px] bg-[var(--bg-deepest)] border hairline-border text-[16px] sm:text-[13px] outline-none"
                  />
                </label>

                <div className="space-y-1.5">
                  <span className="text-[12px] text-[var(--text-secondary)] block">
                    {t('nutrition.visualProteinLabel')}
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {([0, 1, 2, 3] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setProteinLvl(lvl)}
                        className={`h-9 rounded-[8px] text-[11px] font-medium border ${
                          proteinLvl === lvl
                            ? 'bg-[var(--bg-raised)] border-[var(--accent)] text-[var(--accent)]'
                            : 'surface-raised text-[var(--text-secondary)]'
                        }`}
                      >
                        {t(`nutrition.protLvl${lvl}`)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[12px] text-[var(--text-secondary)] block">
                    {t('nutrition.visualCarbLabel')}
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {([0, 1, 2, 3] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setCarbLvl(lvl)}
                        className={`h-9 rounded-[8px] text-[11px] font-medium border ${
                          carbLvl === lvl
                            ? 'bg-[var(--bg-raised)] border-[var(--accent)] text-[var(--accent)]'
                            : 'surface-raised text-[var(--text-secondary)]'
                        }`}
                      >
                        {t(`nutrition.carbLvl${lvl}`)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[12px] text-[var(--text-secondary)] block">
                    {t('nutrition.visualFatLabel')}
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['lean', 'home', 'fried'] as const).map((style) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => setFatStyle(style)}
                        className={`h-9 rounded-[8px] text-[11px] font-medium border ${
                          fatStyle === style
                            ? 'bg-[var(--bg-raised)] border-[var(--accent)] text-[var(--accent)]'
                            : 'surface-raised text-[var(--text-secondary)]'
                        }`}
                      >
                        {t(`nutrition.fatStyle_${style}`)}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleAddVisualMeal()}
                  className="w-full h-11 rounded-[10px] btn-accent text-[14px] font-semibold"
                >
                  {t('nutrition.addParsed')} ({visualPreview.calories} kcal ·{' '}
                  {visualPreview.proteinG}g P)
                </button>
              </div>
            )}

            {/* MODE 3: AI Plate Camera + Portion + Remaining Calculator */}
            {mode === 'camera' && (
              <div className="space-y-3">
                {!geminiKey || editingKey ? (
                  <div className="rounded-[12px] bg-[var(--bg-deepest)] border hairline-border p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[14px] font-semibold">
                        <KeyRound size={16} className="text-[var(--accent)] shrink-0" />
                        <span>{t('nutrition.visionKeyTitle')}</span>
                      </div>
                      {geminiKey && (
                        <button
                          type="button"
                          onClick={() => setEditingKey(false)}
                          className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          {t('workout.cancel')}
                        </button>
                      )}
                    </div>
                    <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                      {t('nutrition.visionKeyDesc')}
                    </p>
                    <a
                      href="https://aistudio.google.com/app/apikey"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-9 px-3 rounded-[8px] surface-raised border border-[var(--accent)]/40 text-[var(--accent)] text-[12px] font-medium flex items-center justify-center gap-1.5"
                    >
                      <span>{t('nutrition.getFreeKeyBtn')}</span>
                      <ExternalLink size={13} strokeWidth={1.75} />
                    </a>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        dir="ltr"
                        value={keyDraft}
                        onChange={(e) => setKeyDraft(e.target.value)}
                        placeholder="Gemini API key"
                        className="flex-1 min-w-0 h-10 px-3 rounded-[8px] surface-raised text-[16px] sm:text-[13px] outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleSaveApiKey}
                        className="h-10 px-4 rounded-[8px] btn-accent text-[12px] font-semibold"
                      >
                        {t('today.saveWeight')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handlePhotoSelected(e)}
                      className="hidden"
                    />

                    {!visionResult && (
                      <>
                        <input
                          type="text"
                          value={visionNote}
                          onChange={(e) => setVisionNote(e.target.value)}
                          placeholder={t('nutrition.visionNotePlaceholder')}
                          className="w-full h-9 px-3 rounded-[8px] bg-[var(--bg-deepest)] border hairline-border text-[16px] sm:text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--accent)]"
                        />
                        <button
                          type="button"
                          disabled={visionLoading}
                          onClick={() => photoInputRef.current?.click()}
                          className="w-full h-12 rounded-[10px] btn-accent text-[14px] font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
                        >
                          <Camera size={18} strokeWidth={1.75} />
                          <span>
                            {visionLoading
                              ? t('nutrition.visionAnalyzing')
                              : t('nutrition.visionPickPhoto')}
                          </span>
                        </button>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              setKeyDraft(geminiKey);
                              setEditingKey(true);
                            }}
                            className="text-[11px] text-[var(--text-muted)] hover:text-[var(--accent)]"
                          >
                            {t('nutrition.visionChangeKey')}
                          </button>
                        </div>
                      </>
                    )}

                    {visionLoading && (
                      <div className="rounded-[12px] overflow-hidden border hairline-border bg-[var(--bg-deepest)] p-2.5 space-y-2">
                        {visionPreviewUrl && (
                          <img
                            src={visionPreviewUrl}
                            alt={t('nutrition.visionAnalyzing')}
                            className="w-full max-h-48 object-cover rounded-[8px] opacity-75"
                          />
                        )}
                        <div className="flex items-center justify-between gap-2 px-1">
                          <span className="text-[12px] text-[var(--accent)]">
                            {t('nutrition.visionAnalyzing')}
                          </span>
                          <button
                            type="button"
                            onClick={handleCancelVision}
                            className="h-7 px-2.5 rounded-[7px] surface-raised text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--negative)]"
                          >
                            {t('nutrition.visionCancel')}
                          </button>
                        </div>
                      </div>
                    )}

                    {visionError && (
                      <div className="rounded-[10px] bg-[var(--negative)]/10 border border-[var(--negative)]/30 p-3 text-[12px] text-[var(--negative)]">
                        {visionError}
                      </div>
                    )}

                    {visionResult && (
                      <div className="rounded-[12px] bg-[var(--bg-deepest)] border border-[var(--accent)]/40 p-3 space-y-3">
                        {visionResult.previewDataUrl && (
                          <img
                            src={visionResult.previewDataUrl}
                            alt={visionResult.mealTitle}
                            className="w-full max-h-44 object-cover rounded-[8px]"
                          />
                        )}

                        <div className="flex items-center justify-between gap-2">
                          <div className="text-[15px] font-semibold truncate">
                            {visionResult.mealTitle}
                          </div>
                          <button
                            type="button"
                            onClick={() => photoInputRef.current?.click()}
                            className="text-[11px] font-medium text-[var(--accent)] hover:underline shrink-0"
                          >
                            {t('nutrition.retakePhotoBtn')}
                          </button>
                        </div>

                        <div className="space-y-1">
                          {visionResult.items.map((it, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between text-[12px] text-[var(--text-secondary)]"
                            >
                              <span>
                                {it.name} ({it.portion})
                              </span>
                              <span className="font-mono-num">
                                {Math.round(it.calories * visionPortion)} kcal ·{' '}
                                {Math.round(it.proteinG * visionPortion * 10) / 10}g P
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Portion Eaten Selector */}
                        <div className="space-y-1.5">
                          <div className="text-[11px] text-[var(--text-muted)]">
                            {t('nutrition.portionEatenLabel')}
                          </div>
                          <div className="grid grid-cols-4 gap-1.5">
                            {(
                              [
                                { val: 0.5, key: 'portionHalf' },
                                { val: 0.75, key: 'portionThreeQuarter' },
                                { val: 1, key: 'portionFull' },
                                { val: 1.25, key: 'portionLarge' },
                              ] as const
                            ).map((opt) => (
                              <button
                                key={opt.val}
                                type="button"
                                onClick={() => setVisionPortion(opt.val)}
                                className={`h-8 px-1 rounded-[7px] text-[11px] font-medium border truncate ${
                                  visionPortion === opt.val
                                    ? 'bg-[var(--bg-raised)] border-[var(--accent)] text-[var(--accent)]'
                                    : 'surface-raised text-[var(--text-secondary)]'
                                }`}
                              >
                                {t(`nutrition.${opt.key}`)}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Remaining Today After This Plate Box */}
                        <div className="rounded-[10px] surface-raised p-2.5 flex items-center justify-between gap-2">
                          <div className="text-[11px] text-[var(--text-secondary)]">
                            {t('nutrition.afterMealRemaining')}
                          </div>
                          <div className="font-mono-num text-[12px] font-semibold">
                            <span
                              className={
                                afterVisionRemainingCal < 0
                                  ? 'text-[var(--negative)]'
                                  : 'text-[var(--accent)]'
                              }
                            >
                              {afterVisionRemainingCal} kcal
                            </span>
                            {' · '}
                            <span className="text-[var(--positive)]">
                              {Math.round(afterVisionRemainingProt)}g P
                            </span>
                          </div>
                        </div>

                        {visionResult.tip && (
                          <div className="text-[11px] text-[var(--positive)]">
                            {visionResult.tip}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => void handleConfirmVisionResult()}
                          className="w-full h-11 rounded-[9px] btn-accent text-[13px] font-semibold"
                        >
                          {t('nutrition.confirmDeductBtn')} ({scaledVisionCal} kcal ·{' '}
                          {scaledVisionProt}g P)
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
