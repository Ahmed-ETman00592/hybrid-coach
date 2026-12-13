import type { Language } from './types';

const GEMINI_KEY_STORAGE = 'hc_gemini_api_key_v1';
const MAX_IMAGE_SIDE = 680;
const JPEG_QUALITY = 0.72;
const REQUEST_TIMEOUT_MS = 20_000;
const DISCOVERY_TIMEOUT_MS = 6_000;
const MODEL_CACHE_TTL_MS = 10 * 60 * 1000;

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

export interface ResizedMealImage {
  base64: string;
  dataUrl: string;
  mimeType: string;
}

const STATIC_FALLBACK_MODELS = [
  'gemini-2.5-flash',
  'gemini-flash-latest',
  'gemini-2.0-flash',
];

const lastWorkingModelByKey = new Map<string, string>();
const discoveredModelsCache = new Map<
  string,
  { models: string[]; cachedAt: number }
>();

export function clearVisionModelCache(): void {
  lastWorkingModelByKey.clear();
  discoveredModelsCache.clear();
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

function isResizedMealImage(
  input: File | ResizedMealImage,
): input is ResizedMealImage {
  return (
    typeof input === 'object' &&
    input !== null &&
    'base64' in input &&
    'dataUrl' in input &&
    typeof input.base64 === 'string' &&
    typeof input.dataUrl === 'string'
  );
}

function extractMimeType(dataUrl: string, fallback = 'image/jpeg'): string {
  const match = /^data:([^;]+);base64,/i.exec(dataUrl);
  return match?.[1] || fallback;
}

function computeTargetDimensions(
  width: number,
  height: number,
  maxSide = MAX_IMAGE_SIDE,
): { w: number; h: number } {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const scale = Math.min(1, maxSide / Math.max(safeW, safeH));
  return {
    w: Math.max(1, Math.round(safeW * scale)),
    h: Math.max(1, Math.round(safeH * scale)),
  };
}

function blobToResizedImage(blob: Blob): Promise<ResizedMealImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ENCODE_ERROR'));
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const base64 = dataUrl.split(',')[1];
      if (!base64) {
        reject(new Error('ENCODE_ERROR'));
        return;
      }
      resolve({
        base64,
        dataUrl,
        mimeType: extractMimeType(dataUrl, blob.type || 'image/jpeg'),
      });
    };
    reader.readAsDataURL(blob);
  });
}

function canvasToResizedImage(
  canvas: HTMLCanvasElement,
): Promise<ResizedMealImage> {
  if (typeof canvas.toBlob === 'function') {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          canvas.width = 0;
          canvas.height = 0;
          if (!blob) {
            reject(new Error('ENCODE_ERROR'));
            return;
          }
          blobToResizedImage(blob).then(resolve, reject);
        },
        'image/jpeg',
        JPEG_QUALITY,
      );
    });
  }
  const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
  canvas.width = 0;
  canvas.height = 0;
  const base64 = dataUrl.split(',')[1];
  if (!base64) {
    return Promise.reject(new Error('ENCODE_ERROR'));
  }
  return Promise.resolve({
    base64,
    dataUrl,
    mimeType: extractMimeType(dataUrl),
  });
}

const WORKER_SCRIPT = `
self.onmessage = async (ev) => {
  const { file, maxSide, quality } = ev.data;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(1, bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      self.postMessage({ ok: false, error: 'CANVAS_UNSUPPORTED' });
      return;
    }
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality });
    let dataUrl = '';
    if (typeof FileReaderSync !== 'undefined') {
      dataUrl = new FileReaderSync().readAsDataURL(blob);
    } else {
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let bin = '';
      for (let i = 0; i < bytes.length; i += 0x8000) {
        bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      }
      dataUrl = 'data:image/jpeg;base64,' + btoa(bin);
    }
    const base64 = dataUrl.split(',')[1] || '';
    if (!base64) {
      self.postMessage({ ok: false, error: 'ENCODE_ERROR' });
      return;
    }
    self.postMessage({ ok: true, base64, dataUrl });
  } catch (err) {
    self.postMessage({ ok: false, error: err && err.message ? err.message : 'WORKER_ERROR' });
  }
};
`;

async function resizeViaWorker(file: File): Promise<ResizedMealImage | null> {
  if (
    typeof Worker === 'undefined' ||
    typeof OffscreenCanvas === 'undefined' ||
    typeof createImageBitmap === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return null;
  }
  let workerUrl = '';
  let worker: Worker | null = null;
  try {
    workerUrl = URL.createObjectURL(
      new Blob([WORKER_SCRIPT], { type: 'application/javascript' }),
    );
    worker = new Worker(workerUrl);
    return await new Promise<ResizedMealImage | null>((resolve) => {
      if (!worker) {
        resolve(null);
        return;
      }
      worker.onmessage = (ev: MessageEvent<{ ok?: boolean; base64?: string; dataUrl?: string }>) => {
        if (ev.data?.ok && ev.data.base64 && ev.data.dataUrl) {
          resolve({
            base64: ev.data.base64,
            dataUrl: ev.data.dataUrl,
            mimeType: extractMimeType(ev.data.dataUrl),
          });
        } else {
          resolve(null);
        }
      };
      worker.onerror = () => resolve(null);
      worker.postMessage({
        file,
        maxSide: MAX_IMAGE_SIDE,
        quality: JPEG_QUALITY,
      });
    });
  } catch {
    return null;
  } finally {
    worker?.terminate();
    if (workerUrl) URL.revokeObjectURL(workerUrl);
  }
}

async function resizeViaImageBitmap(file: File): Promise<ResizedMealImage | null> {
  if (typeof createImageBitmap === 'undefined') return null;
  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file);
    const { w, h } = computeTargetDimensions(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return null;
    }
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    bitmap = null;
    return await canvasToResizedImage(canvas);
  } catch {
    return null;
  } finally {
    bitmap?.close();
  }
}

function resizeViaHtmlImage(file: File): Promise<ResizedMealImage> {
  return new Promise((resolve, reject) => {
    const canObjectUrl =
      typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function';
    const img = new Image();
    let objectUrl = '';

    const cleanup = () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
        objectUrl = '';
      }
      img.onload = null;
      img.onerror = null;
      img.src = '';
    };

    img.onerror = () => {
      cleanup();
      reject(new Error('IMAGE_DECODE_ERROR'));
    };

    img.onload = () => {
      const { w, h } = computeTargetDimensions(img.width, img.height);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      cleanup();
      if (!ctx) {
        reject(new Error('CANVAS_UNSUPPORTED'));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      canvasToResizedImage(canvas).then(resolve, reject);
    };

    if (canObjectUrl) {
      objectUrl = URL.createObjectURL(file);
      img.src = objectUrl;
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('READ_ERROR'));
    reader.onload = () => {
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function fileToResizedImage(
  file: File,
): Promise<ResizedMealImage> {
  const workerRes = await resizeViaWorker(file);
  if (workerRes) return workerRes;

  const bitmapRes = await resizeViaImageBitmap(file);
  if (bitmapRes) return bitmapRes;

  return resizeViaHtmlImage(file);
}

export function buildVisionRequestBody(
  model: string,
  prompt: string,
  base64Data: string,
  useSpeedOptions = true,
  mimeType = 'image/jpeg',
): Record<string, unknown> {
  const generationConfig: Record<string, unknown> = {
    responseMimeType: 'application/json',
    temperature: 0.2,
    maxOutputTokens: 700,
  };

  if (useSpeedOptions) {
    generationConfig.mediaResolution = 'MEDIA_RESOLUTION_MEDIUM';
    if (/gemini-2\.5|flash-latest/.test(model)) {
      generationConfig.thinkingConfig = { thinkingBudget: 0 };
    } else if (/gemini-3/.test(model)) {
      generationConfig.thinkingConfig = { thinkingLevel: 'minimal' };
    }
  }

  return {
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType,
              data: base64Data,
            },
          },
        ],
      },
    ],
    generationConfig,
  };
}

function createLinkedController(
  timeoutMs: number,
  externalSignal?: AbortSignal,
): { controller: AbortController; cleanup: () => void; wasTimedOut: () => boolean } {
  const controller = new AbortController();
  let timedOut = false;
  const timerId = globalThis.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  return {
    controller,
    wasTimedOut: () => timedOut,
    cleanup: () => {
      globalThis.clearTimeout(timerId);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    },
  };
}

async function callGeminiVisionModel(
  model: string,
  apiKey: string,
  prompt: string,
  base64Data: string,
  mimeType: string,
  externalSignal?: AbortSignal,
  useSpeedOptions = true,
): Promise<Response> {
  if (externalSignal?.aborted) {
    throw new Error('ABORTED');
  }
  const { controller, cleanup, wasTimedOut } = createLinkedController(
    REQUEST_TIMEOUT_MS,
    externalSignal,
  );
  try {
    return await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify(
          buildVisionRequestBody(
            model,
            prompt,
            base64Data,
            useSpeedOptions,
            mimeType,
          ),
        ),
      },
    );
  } catch (err) {
    if (externalSignal?.aborted) {
      throw new Error('ABORTED');
    }
    if (
      wasTimedOut() ||
      (err instanceof DOMException && err.name === 'AbortError')
    ) {
      throw new Error('TIMEOUT');
    }
    throw new Error('NETWORK');
  } finally {
    cleanup();
  }
}

function modelRank(name: string): number {
  const ver = Number(/gemini-(\d+(?:\.\d+)?)/.exec(name)?.[1] ?? 0);
  let score = name.includes('latest') ? 1000 : ver * 10;
  if (/preview|exp/.test(name)) score -= 5;
  if (/lite/.test(name)) score -= 3;
  return score;
}

async function discoverVisionModels(
  apiKey: string,
  externalSignal?: AbortSignal,
): Promise<string[]> {
  const cached = discoveredModelsCache.get(apiKey);
  if (cached && Date.now() - cached.cachedAt < MODEL_CACHE_TTL_MS) {
    return cached.models;
  }
  const { controller, cleanup } = createLinkedController(
    DISCOVERY_TIMEOUT_MS,
    externalSignal,
  );
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=${encodeURIComponent(apiKey)}`,
      { signal: controller.signal },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      models?: { name?: string; supportedGenerationMethods?: string[] }[];
    };
    const models = (data.models ?? [])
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
    discoveredModelsCache.set(apiKey, { models, cachedAt: Date.now() });
    return models;
  } catch {
    return [];
  } finally {
    cleanup();
  }
}

export function parseVisionResponseJson(
  rawText: string,
  previewDataUrl: string,
): VisionMealAnalysis {
  const cleanJson = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: {
    mealTitle?: string;
    items?: Partial<VisionMealItem>[];
    tip?: string;
  };
  try {
    parsed = JSON.parse(cleanJson) as typeof parsed;
  } catch {
    const start = cleanJson.indexOf('{');
    const end = cleanJson.lastIndexOf('}');
    if (start === -1 || end <= start) {
      throw new Error('EMPTY_AI_RESPONSE');
    }
    try {
      parsed = JSON.parse(cleanJson.slice(start, end + 1)) as typeof parsed;
    } catch {
      throw new Error('EMPTY_AI_RESPONSE');
    }
  }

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

export async function analyzeMealImageWithGemini(
  input: File | ResizedMealImage,
  apiKey: string,
  lang: Language,
  userNote?: string,
  options?: { signal?: AbortSignal },
): Promise<VisionMealAnalysis> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('NO_API_KEY');
  }
  if (options?.signal?.aborted) {
    throw new Error('ABORTED');
  }

  const resized = isResizedMealImage(input)
    ? input
    : await fileToResizedImage(input);
  const { base64: base64Data, dataUrl: previewDataUrl } = resized;
  const imageMimeType = resized.mimeType || extractMimeType(previewDataUrl);

  if (options?.signal?.aborted) {
    throw new Error('ABORTED');
  }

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

  const cachedModel = lastWorkingModelByKey.get(cleanKey);
  const cachedDiscovered = discoveredModelsCache.get(cleanKey)?.models ?? [];
  const queue = Array.from(
    new Set([
      ...(cachedModel ? [cachedModel] : []),
      ...cachedDiscovered,
      ...STATIC_FALLBACK_MODELS,
    ]),
  );

  const tried = new Set<string>();
  let discoveryAttempted = false;
  let res: Response | null = null;
  let lastNetworkError: Error | null = null;
  let lastStatus = 0;
  let lastMessage = '';
  let attemptsCount = 0;
  const maxAttempts = 3;

  while (queue.length > 0 && attemptsCount < maxAttempts) {
    if (options?.signal?.aborted) {
      throw new Error('ABORTED');
    }
    const model = queue.shift()!;
    if (tried.has(model)) continue;
    tried.add(model);
    attemptsCount++;

    let attempt: Response;
    try {
      attempt = await callGeminiVisionModel(
        model,
        cleanKey,
        prompt,
        base64Data,
        imageMimeType,
        options?.signal,
        true,
      );
      lastNetworkError = null;
    } catch (err) {
      if (err instanceof Error && err.message === 'ABORTED') {
        throw err;
      }
      lastNetworkError = err instanceof Error ? err : new Error('NETWORK');
      continue;
    }

    if (attempt.ok) {
      lastWorkingModelByKey.set(cleanKey, model);
      res = attempt;
      break;
    }

    let errBody = await attempt.text().catch(() => '');
    if (
      attempt.status === 400 &&
      /thinking|media_?resolution|Unknown name/i.test(errBody)
    ) {
      try {
        const plainAttempt = await callGeminiVisionModel(
          model,
          cleanKey,
          prompt,
          base64Data,
          imageMimeType,
          options?.signal,
          false,
        );
        if (plainAttempt.ok) {
          lastWorkingModelByKey.set(cleanKey, model);
          res = plainAttempt;
          break;
        }
        attempt = plainAttempt;
        errBody = await plainAttempt.text().catch(() => '');
      } catch (err) {
        if (err instanceof Error && err.message === 'ABORTED') {
          throw err;
        }
        lastNetworkError = err instanceof Error ? err : new Error('NETWORK');
        continue;
      }
    }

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

    if (attempt.status === 404 && !discoveryAttempted) {
      discoveryAttempted = true;
      const discovered = await discoverVisionModels(cleanKey, options?.signal);
      for (const d of discovered) {
        if (!tried.has(d)) queue.unshift(d);
      }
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
    candidates?: {
      finishReason?: string;
      content?: { parts?: { text?: string }[] };
    }[];
  };
  const candidate = data.candidates?.[0];
  if (candidate?.finishReason === 'SAFETY') {
    throw new Error('NO_FOOD_DETECTED');
  }
  const rawText = candidate?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('EMPTY_AI_RESPONSE');
  }

  return parseVisionResponseJson(rawText, previewDataUrl);
}
