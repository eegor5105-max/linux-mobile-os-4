import { AiProvider, Lang } from '../types/os';

export const DEFAULT_OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
export const DEFAULT_OPENROUTER_MODEL = 'openrouter/free';
export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

export interface LunaHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface LunaApiConfig {
  provider: AiProvider;
  apiKey: string;
  baseUrl?: string;
  model: string;
}

export interface LunaApiRequestParams {
  config: LunaApiConfig;
  prompt: string;
  history?: LunaHistoryMessage[];
  systemPrompt?: string;
  lang: Lang;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface LunaApiSuccess {
  ok: true;
  text: string;
  latencyMs: number;
  provider: AiProvider;
  model: string;
}

export interface LunaApiFailure {
  ok: false;
  errorMessage: string;
  latencyMs: number;
  provider: AiProvider;
  model: string;
  status?: number;
  abortedByUser?: boolean;
}

export type LunaApiResult = LunaApiSuccess | LunaApiFailure;

export function getProviderLabel(provider: AiProvider): string {
  return provider === 'gemini' ? 'Gemini API' : 'OpenRouter';
}

export function normalizeConfig(config: LunaApiConfig): {
  provider: AiProvider;
  apiKey: string;
  baseUrl: string;
  model: string;
} {
  const provider: AiProvider = config.provider === 'gemini' ? 'gemini' : 'openrouter';
  const apiKey = (config.apiKey ?? '').trim();
  const baseUrl = (config.baseUrl ?? '').trim() || DEFAULT_OPENROUTER_URL;
  const model =
    (config.model ?? '').trim() ||
    (provider === 'gemini' ? DEFAULT_GEMINI_MODEL : DEFAULT_OPENROUTER_MODEL);
  return { provider, apiKey, baseUrl, model };
}

function extractApiErrorDetail(rawText: string): string {
  if (!rawText) return '';
  try {
    const parsed = JSON.parse(rawText) as {
      error?: { message?: string; status?: string } | string;
      message?: string;
    };
    if (typeof parsed.error === 'string') return parsed.error;
    if (parsed.error?.message) return parsed.error.message;
    if (parsed.message) return parsed.message;
  } catch {
    // Plain text fallback
  }
  return rawText.slice(0, 140).trim();
}

export function formatHttpError(
  status: number,
  detail: string,
  provider: AiProvider,
  lang: Lang,
): string {
  const isEn = lang === 'en';
  const shortDetail = detail ? ` (${detail.slice(0, 90)})` : '';

  if (status === 401) {
    return isEn
      ? `HTTP 401: Invalid API key for ${getProviderLabel(provider)}.`
      : `HTTP 401: неверный API-ключ для ${getProviderLabel(provider)}.`;
  }
  if (status === 403) {
    return isEn
      ? `HTTP 403: Access denied or region blocked (check key/VPN).`
      : `HTTP 403: доступ запрещён или регион ограничен (проверьте ключ/VPN).`;
  }
  if (status === 404) {
    return isEn
      ? `HTTP 404: Model or endpoint not found.${shortDetail}`
      : `HTTP 404: модель или адрес API не найдены.${shortDetail}`;
  }
  if (status === 429) {
    return isEn
      ? `HTTP 429: Rate limit or quota exceeded.`
      : `HTTP 429: превышен лимит запросов или квота.`;
  }
  if (status >= 500) {
    return isEn
      ? `HTTP ${status}: Provider server error.`
      : `HTTP ${status}: ошибка на сервере провайдера.`;
  }
  return isEn
    ? `HTTP ${status}: Request failed.${shortDetail}`
    : `HTTP ${status}: ошибка запроса.${shortDetail}`;
}

function buildGeminiContents(history: LunaHistoryMessage[], prompt: string) {
  const merged: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

  for (const msg of history) {
    const text = msg.content.trim();
    if (!text) continue;
    const role: 'user' | 'model' = msg.role === 'assistant' ? 'model' : 'user';
    const last = merged[merged.length - 1];
    if (last && last.role === role) {
      last.parts[0].text += `\n\n${text}`;
    } else {
      merged.push({ role, parts: [{ text }] });
    }
  }

  // Ensure the final turn is the current user prompt
  const trimmedPrompt = prompt.trim();
  const last = merged[merged.length - 1];
  if (last && last.role === 'user') {
    last.parts[0].text += `\n\n${trimmedPrompt}`;
  } else {
    merged.push({ role: 'user', parts: [{ text: trimmedPrompt }] });
  }

  return merged;
}

export async function requestLunaApi(params: LunaApiRequestParams): Promise<LunaApiResult> {
  const { prompt, history = [], systemPrompt, lang, signal: externalSignal, timeoutMs = 25_000 } = params;
  const { provider, apiKey, baseUrl, model } = normalizeConfig(params.config);
  const isEn = lang === 'en';
  const startedAt = performance.now();

  if (!apiKey) {
    return {
      ok: false,
      provider,
      model,
      latencyMs: 0,
      errorMessage: isEn ? 'API key is empty.' : 'Не указан API-ключ.',
    };
  }

  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort('user');
  if (externalSignal) {
    if (externalSignal.aborted) {
      return {
        ok: false,
        provider,
        model,
        latencyMs: 0,
        abortedByUser: true,
        errorMessage: isEn ? 'Request cancelled.' : 'Запрос отменён.',
      };
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort('timeout');
  }, timeoutMs);

  try {
    let res: Response;

    if (provider === 'gemini') {
      const encodedModel = encodeURIComponent(model);
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodedModel}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const body: Record<string, unknown> = {
        contents: buildGeminiContents(history, prompt),
      };
      if (systemPrompt?.trim()) {
        body.systemInstruction = { parts: [{ text: systemPrompt.trim() }] };
      }

      res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } else {
      const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [];
      if (systemPrompt?.trim()) {
        messages.push({ role: 'system', content: systemPrompt.trim() });
      }
      for (const h of history) {
        if (h.content.trim()) {
          messages.push({ role: h.role, content: h.content });
        }
      }
      messages.push({ role: 'user', content: prompt.trim() });

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      };
      if (baseUrl.includes('openrouter.ai')) {
        headers['HTTP-Referer'] =
          typeof window !== 'undefined' && window.location.origin && window.location.origin !== 'null'
            ? window.location.origin
            : 'https://linux-mobile-os.local';
        headers['X-Title'] = 'Linux Mobile OS 4.0';
      }

      res = await fetch(baseUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({ model, messages, stream: false }),
        signal: controller.signal,
      });
    }

    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      const detail = extractApiErrorDetail(errBody);
      return {
        ok: false,
        provider,
        model,
        latencyMs,
        status: res.status,
        errorMessage: formatHttpError(res.status, detail, provider, lang),
      };
    }

    let textContent = '';
    if (provider === 'gemini') {
      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
        error?: { message?: string };
      };
      if (data?.error?.message) {
        return {
          ok: false,
          provider,
          model,
          latencyMs,
          errorMessage: data.error.message,
        };
      }
      const parts = data?.candidates?.[0]?.content?.parts;
      if (Array.isArray(parts)) {
        textContent = parts.map((p) => p?.text ?? '').join('').trim();
      }
    } else {
      const data = (await res.json()) as {
        choices?: Array<{
          message?: { content?: string | Array<{ text?: string }> };
        }>;
        error?: { message?: string };
      };
      if (data?.error?.message) {
        return {
          ok: false,
          provider,
          model,
          latencyMs,
          errorMessage: data.error.message,
        };
      }
      const rawContent = data?.choices?.[0]?.message?.content;
      textContent =
        typeof rawContent === 'string'
          ? rawContent.trim()
          : Array.isArray(rawContent)
            ? rawContent.map((part) => part?.text ?? '').join('').trim()
            : '';
    }

    if (!textContent) {
      return {
        ok: false,
        provider,
        model,
        latencyMs,
        errorMessage: isEn ? 'Provider returned an empty response.' : 'Провайдер вернул пустой ответ.',
      };
    }

    return {
      ok: true,
      text: textContent,
      latencyMs,
      provider,
      model,
    };
  } catch {
    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
    if (controller.signal.aborted && !timedOut) {
      return {
        ok: false,
        provider,
        model,
        latencyMs,
        abortedByUser: true,
        errorMessage: isEn ? 'Request cancelled.' : 'Запрос отменён.',
      };
    }
    if (timedOut) {
      return {
        ok: false,
        provider,
        model,
        latencyMs,
        errorMessage: isEn
          ? 'Request timed out (check connection or VPN).'
          : 'Истекло время ожидания (проверьте сеть или VPN).',
      };
    }
    return {
      ok: false,
      provider,
      model,
      latencyMs,
      errorMessage: isEn
        ? 'Network / CORS / VPN error while reaching the API.'
        : 'Ошибка сети, CORS или VPN при обращении к API.',
    };
  } finally {
    window.clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}
