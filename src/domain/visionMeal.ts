import type { Language } from './types';

const GEMINI_KEY_STORAGE = 'hc_gemini_api_key_v1';

export interface VisionMealItem {
  name: string;
  portion: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface VisionMealAnalysis {
  mealTitle: string;
  items: VisionMealItem[];
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  tip: string;
  previewDataUrl: string;
}

export function getStoredGeminiKey(): string {
  try {
    return window.localStorage.getItem(GEMINI_KEY_STORAGE) ?? '';
  } catch {
    return '';
  }
}

export function setStoredGeminiKey(key: string): void {
  try {
    const clean = key.trim();
    if (!clean) {
      window.localStorage.removeItem(GEMINI_KEY_STORAGE);
    } else {
      window.localStorage.setItem(GEMINI_KEY_STORAGE, clean);
    }
  } catch {
    // Ignore storage errors
  }
}

export async function fileToResizedImage(
  file: File,
): Promise<{ base64: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('READ_ERROR'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('IMAGE_DECODE_ERROR'));
      img.onload = () => {
        const maxSide = 768;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('CANVAS_UNSUPPORTED'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        const base64 = dataUrl.split(',')[1];
        if (!base64) {
          reject(new Error('ENCODE_ERROR'));
          return;
        }
        resolve({ base64, dataUrl });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

async function callGeminiVisionModel(
  model: string,
  apiKey: string,
  prompt: string,
  base64Data: string,
): Promise<Response> {
  const controller = new AbortController();
  const timerId = window.setTimeout(() => controller.abort(), 25_000);
  try {
    return await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: 'image/jpeg',
                    data: base64Data,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
          },
        }),
      },
    );
  } finally {
    window.clearTimeout(timerId);
  }
}

export async function analyzeMealImageWithGemini(
  file: File,
  apiKey: string,
  lang: Language,
  userNote?: string,
): Promise<VisionMealAnalysis> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('NO_API_KEY');
  }

  const { base64: base64Data, dataUrl: previewDataUrl } =
    await fileToResizedImage(file);
  const languageLabel = lang === 'ar' ? 'Egyptian Arabic' : 'English';
  const noteLine = userNote?.trim()
    ? `\nUser context about this meal: ${userNote.trim()}`
    : '';
  const prompt = `Analyze this meal photo carefully. Respond strictly in JSON matching this schema:
{
  "mealTitle": "short ${languageLabel} title of the dish",
  "items": [
    {
      "name": "item name in ${languageLabel}",
      "portion": "household visual portion size (e.g. 6 tbsp, 1 palm piece, 1/2 loaf)",
      "calories": 250,
      "proteinG": 18,
      "carbsG": 24,
      "fatG": 9
    }
  ],
  "tip": "one practical short nutrition tip in ${languageLabel}"
}
Estimate realistic calories and macros based on visible portions, cooking oil, and Egyptian/Middle Eastern food norms when applicable.${noteLine}`;

  let res = await callGeminiVisionModel(
    'gemini-2.5-flash',
    cleanKey,
    prompt,
    base64Data,
  );
  if (res.status === 404) {
    res = await callGeminiVisionModel(
      'gemini-2.0-flash',
      cleanKey,
      prompt,
      base64Data,
    );
  }

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new Error('INVALID_API_KEY');
    }
    if (res.status === 400) {
      const errBody = await res.text().catch(() => '');
      if (
        errBody.includes('API_KEY_INVALID') ||
        errBody.includes('API key not valid')
      ) {
        throw new Error('INVALID_API_KEY');
      }
    }
    throw new Error(`API_ERROR_${res.status}`);
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('EMPTY_AI_RESPONSE');
  }

  const cleanJson = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const parsed = JSON.parse(cleanJson) as {
    mealTitle?: string;
    items?: Partial<VisionMealItem>[];
    tip?: string;
  };

  const items: VisionMealItem[] = (parsed.items ?? []).map((it) => ({
    name: String(it.name ?? 'Meal item'),
    portion: String(it.portion ?? '1 serving'),
    calories: Math.max(0, Math.round(Number(it.calories) || 0)),
    proteinG: Math.max(0, Math.round((Number(it.proteinG) || 0) * 10) / 10),
    carbsG: Math.max(0, Math.round((Number(it.carbsG) || 0) * 10) / 10),
    fatG: Math.max(0, Math.round((Number(it.fatG) || 0) * 10) / 10),
  }));

  if (items.length === 0) {
    throw new Error('NO_FOOD_DETECTED');
  }

  return {
    mealTitle: String(parsed.mealTitle ?? items[0].name),
    items,
    totalCalories: items.reduce((a, b) => a + b.calories, 0),
    totalProteinG:
      Math.round(items.reduce((a, b) => a + b.proteinG, 0) * 10) / 10,
    totalCarbsG:
      Math.round(items.reduce((a, b) => a + b.carbsG, 0) * 10) / 10,
    totalFatG: Math.round(items.reduce((a, b) => a + b.fatG, 0) * 10) / 10,
    tip: String(parsed.tip ?? ''),
    previewDataUrl,
  };
}
