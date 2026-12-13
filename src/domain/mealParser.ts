import { EGYPTIAN_FOODS, type EgyptianFoodItem } from '../data/egyptianFoods';
import type { Language } from './types';

export interface ParsedMealItem {
  foodId: string;
  label: string;
  unitLabel: string;
  quantity: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface ParsedMealResult {
  items: ParsedMealItem[];
  unmatchedSegments: string[];
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
}

export function normalizeArabicText(raw: string): string {
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  let out = raw.replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d)));
  out = out
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  return out;
}

const DUAL_PREFIX_FORMS: { regex: RegExp; qty: number; replaceWord: string }[] = [
  { regex: /(?:^|\s)(بيضتين|بيضان)(?=\s|$)/g, qty: 2, replaceWord: ' بيض ' },
  { regex: /(?:^|\s)(رغيفين|رغفين)(?=\s|$)/g, qty: 2, replaceWord: ' رغيف ' },
  { regex: /(?:^|\s)(سندوتشين|ساندوتشين|ساندويتشين)(?=\s|$)/g, qty: 2, replaceWord: ' سندوتش ' },
  { regex: /(?:^|\s)(قطعتين)(?=\s|$)/g, qty: 2, replaceWord: ' قطعه ' },
  { regex: /(?:^|\s)(معلقتين|ملعقتين)(?=\s|$)/g, qty: 2, replaceWord: ' معلقه ' },
  { regex: /(?:^|\s)(كوبايتين|كوبين)(?=\s|$)/g, qty: 2, replaceWord: ' كوبايه ' },
  { regex: /(?:^|\s)(علبتين)(?=\s|$)/g, qty: 2, replaceWord: ' علبه ' },
  { regex: /(?:^|\s)(صباعين|صوابع)(?=\s|$)/g, qty: 2, replaceWord: ' صباع ' },
  { regex: /(?:^|\s)(قرصين)(?=\s|$)/g, qty: 2, replaceWord: ' قرص ' },
  { regex: /(?:^|\s)(سمكتين)(?=\s|$)/g, qty: 2, replaceWord: ' سمك ' },
  { regex: /(?:^|\s)(موزتين)(?=\s|$)/g, qty: 2, replaceWord: ' موز ' },
  { regex: /(?:^|\s)(بطاطستين)(?=\s|$)/g, qty: 2, replaceWord: ' بطاطس ' },
  { regex: /(?:^|\s)(سكوبين)(?=\s|$)/g, qty: 2, replaceWord: ' سكوب ' },
];

const NUMBER_WORDS: Record<string, number> = {
  نص: 0.5,
  نصف: 0.5,
  واحد: 1,
  واحده: 1,
  اتنين: 2,
  اثنين: 2,
  تلات: 3,
  تلاته: 3,
  ثلاث: 3,
  ثلاثه: 3,
  اربع: 4,
  اربعه: 4,
  خمس: 5,
  خمسه: 5,
  ست: 6,
  سته: 6,
  سبع: 7,
  سبعه: 7,
  تمن: 8,
  تمنيه: 8,
  ثماني: 8,
  تسع: 9,
  تسعه: 9,
  عشر: 10,
  عشره: 10,
  اتناشر: 12,
};

function splitSegmentsSafely(normalized: string): string[] {
  // Protect multi-word phrases starting with 'و' or containing 'ونص' before conjunction split
  let prepared = normalized
    .replace(/ورق\s+عنب/g, '__WARAQ_ENAB__')
    .replace(/ورك\s+فرخه/g, '__WERK_FARKHA__')
    .replace(/\s+ونص\b/g, ' __PLUS_HALF__')
    .replace(/\s+ونصف\b/g, ' __PLUS_HALF__')
    .replace(/\s+وربع\b/g, ' __PLUS_QUARTER__');

  // Also split 'وب...' / 'وم...' only when preceded by whitespace and NOT known 'و' nouns
  prepared = prepared.replace(
    /\s+و(?!رق\b|رك\b|سط\b|ايه\b|جبه\b)/g,
    '|',
  );
  prepared = prepared
    .replace(/\s+مع\s+/g, '|')
    .replace(/[،,+\n/]+/g, '|');

  return prepared
    .split('|')
    .map((s) =>
      s
        .replace(/__WARAQ_ENAB__/g, 'ورق عنب')
        .replace(/__WERK_FARKHA__/g, 'ورك فرخه')
        .replace(/__PLUS_HALF__/g, 'ونص')
        .replace(/__PLUS_QUARTER__/g, 'وربع')
        .trim(),
    )
    .filter(Boolean);
}

function findBestFoodMatch(segment: string): EgyptianFoodItem | null {
  let bestFood: EgyptianFoodItem | null = null;
  let bestLen = 0;

  for (const food of EGYPTIAN_FOODS) {
    for (const kw of food.keywords) {
      const normKw = normalizeArabicText(kw);
      if (segment.includes(normKw) && normKw.length > bestLen) {
        bestFood = food;
        bestLen = normKw.length;
      }
    }
  }
  return bestFood;
}

function extractQuantity(segment: string, food: EgyptianFoodItem): number {
  let qty: number | null = null;
  let working = ` ${segment} `;

  for (const dual of DUAL_PREFIX_FORMS) {
    if (dual.regex.test(working)) {
      qty = dual.qty;
      working = working.replace(dual.regex, dual.replaceWord);
    }
  }

  // Handle "ونص" (e.g. "رغيف ونص")
  const hasPlusHalf = /\bونص\b/.test(working);
  const hasPlusQuarter = /\bوربع\b/.test(working);

  // Numeric literal (exclude calories/weight noise if any, pick standalone numbers)
  const numMatch = working.match(/\b(\d+(?:\.\d+)?)\b/);
  if (numMatch) {
    qty = Number(numMatch[1]);
  } else if (qty === null) {
    for (const [word, val] of Object.entries(NUMBER_WORDS)) {
      const re = new RegExp(`(?:^|\\s)${word}(?=\\s|$)`);
      if (re.test(working)) {
        qty = val;
        break;
      }
    }
  }

  // Handle "ربع" ONLY if not referring to "ربع فرخة"
  if (qty === null && /\bربع\b/.test(working) && food.id !== 'grilled_chicken_quarter') {
    qty = 0.25;
  }

  let finalQty = qty ?? (hasPlusHalf || hasPlusQuarter ? 1 : food.defaultQty);
  if (hasPlusHalf) finalQty += 0.5;
  if (hasPlusQuarter) finalQty += 0.25;

  // Size modifiers when no spoon unit
  if (!food.isSpoonUnit) {
    if (/\bكبير(ه)?\b/.test(working)) finalQty *= 1.35;
    else if (/\bصغير(ه)?\b/.test(working)) finalQty *= 0.75;
  }

  // Special case: "فول وطعمية" in single phrase -> split? Handled before via split
  return Math.max(0.25, Math.round(finalQty * 4) / 4);
}

export function parseEgyptianMealText(
  rawText: string,
  lang: Language = 'ar',
): ParsedMealResult {
  const normalized = normalizeArabicText(rawText);
  if (!normalized) {
    return {
      items: [],
      unmatchedSegments: [],
      totalCalories: 0,
      totalProteinG: 0,
      totalCarbsG: 0,
      totalFatG: 0,
    };
  }

  const segments = splitSegmentsSafely(normalized);
  const items: ParsedMealItem[] = [];
  const unmatchedSegments: string[] = [];

  for (const seg of segments) {
    const food = findBestFoodMatch(seg);
    if (!food) {
      unmatchedSegments.push(seg);
      continue;
    }

    const quantity = extractQuantity(seg, food);
    const calories = Math.round(food.calories * quantity);
    const proteinG = Math.round(food.proteinG * quantity * 10) / 10;
    const carbsG = Math.round(food.carbsG * quantity * 10) / 10;
    const fatG = Math.round(food.fatG * quantity * 10) / 10;

    items.push({
      foodId: food.id,
      label: food.name[lang],
      unitLabel: food.unit[lang],
      quantity,
      calories,
      proteinG,
      carbsG,
      fatG,
    });
  }

  return {
    items,
    unmatchedSegments,
    totalCalories: Math.round(items.reduce((a, b) => a + b.calories, 0)),
    totalProteinG: Math.round(items.reduce((a, b) => a + b.proteinG, 0) * 10) / 10,
    totalCarbsG: Math.round(items.reduce((a, b) => a + b.carbsG, 0) * 10) / 10,
    totalFatG: Math.round(items.reduce((a, b) => a + b.fatG, 0) * 10) / 10,
  };
}

export function estimateVisualMeal(params: {
  proteinLevel: 0 | 1 | 2 | 3;
  carbLevel: 0 | 1 | 2 | 3;
  fatStyle: 'lean' | 'home' | 'fried';
  customName?: string;
  lang?: Language;
}): {
  label: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
} {
  const proteinByLevel = [4, 16, 30, 46];
  const carbsByLevel = [6, 28, 52, 84];
  const fatByStyle: Record<'lean' | 'home' | 'fried', number> = {
    lean: 6,
    home: 14,
    fried: 26,
  };

  const proteinG = proteinByLevel[params.proteinLevel];
  const carbsG = carbsByLevel[params.carbLevel];
  const fatG = fatByStyle[params.fatStyle] + (params.proteinLevel >= 2 ? 3 : 0);
  const calories = Math.round(proteinG * 4 + carbsG * 4 + fatG * 9);

  const fallbackLabel =
    params.lang === 'en' ? 'Estimated custom meal' : 'وجبة مقدّرة بالعين';

  return {
    label: params.customName?.trim() || fallbackLabel,
    calories,
    proteinG,
    carbsG,
    fatG,
  };
}
