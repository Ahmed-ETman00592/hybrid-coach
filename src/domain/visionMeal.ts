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
  const timerId = window.setTimeout(() => controller.abort(), 45_000);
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
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('TIMEOUT');
    }
    throw new Error('NETWORK');
  } finally {
    window.clearTimeout(timerId);
  }
}

const STATIC_FALLBACK_MODELS = [
  'gemini-flash-latest',
  'gemini-2.5-flash',
  'gemini-2.0-flash',
];

function modelRank(name: string): number {
  const ver = Number(/gemini-(\d+(?:\.\d+)?)/.exec(name)?.[1] ?? 0);
  let score = name.includes('latest') ? 1000 : ver * 10;
  if (/preview|exp/.test(name)) score -= 5;
  if (/lite/.test(name)) score -= 3;
  return score;
}

async function discoverVisionModels(apiKey: string): Promise<string[]> {
  const controller = new AbortController();
  const timerId = window.setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=${encodeURIComponent(apiKey)}`,
      { signal: controller.signal },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      models?: { name?: string; supportedGenerationMethods?: string[] }[];
    };
    return (data.models ?? [])
      .filter(
        (m) =>
          m.supportedGenerationMethods?.includes('generateContent') &&
          /gemini-.*flash/.test(m.name ?? '') &&
          !/image|tts|audio|live|embed|robotics|computer|learnlm|thinking/.test(
            m.name ?? '',
          ),
      )
      .map((m) => (m.name ?? '').replace(/^models\//, ''))
      .sort((a, b) => modelRank(b) - modelRank(a))
      .slice(0, 4);
  } catch {
    return [];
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

  const discovered = await discoverVisionModels(cleanKey);
  const models = Array.from(
    new Set([...discovered, ...STATIC_FALLBACK_MODELS]),
  ).slice(0, 6);
  let res: Response | null = null;
  let lastNetworkError: Error | null = null;
  let lastStatus = 0;
  let lastMessage = '';
  for (const model of models) {
    let attempt: Response;
    try {
      attempt = await callGeminiVisionModel(
        model,
        cleanKey,
        prompt,
        base64Data,
      );
      lastNetworkError = null;
    } catch (err) {
      lastNetworkError = err instanceof Error ? err : new Error('NETWORK');
      continue;
    }
    if (attempt.ok) {
      res = attempt;
      break;
    }
    const errBody = await attempt.text().catch(() => '');
    if (
      attempt.status === 401 ||
      attempt.status === 403 ||
      errBody.includes('API_KEY_INVALID') ||
      errBody.includes('API key not valid')
    ) {
      throw new Error('INVALID_API_KEY');
    }
    lastStatus = attempt.status;
    try {
      lastMessage = String(
        (JSON.parse(errBody) as { error?: { message?: string } }).error
          ?.message ?? '',
      );
    } catch {
      lastMessage = errBody;
    }
  }
  if (!res) {
    if (lastStatus === 0) {
      throw lastNetworkError ?? new Error('NETWORK');
    }
    if (lastStatus === 429) {
      throw new Error('QUOTA');
    }
    throw new Error(
      `API_ERROR_${lastStatus}: ${lastMessage.replace(/\s+/g, ' ').slice(0, 90)}`,
    );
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
