import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, Send, Sparkles, Square, Trash2 } from 'lucide-react';
import { useOs, LunaActionPayload } from '../context/OsContext';
import { evaluateMath, looksLikeMathExpression } from '../lib/safeMath';
import { getWeatherLabel } from '../lib/i18n';
import {
  DEFAULT_GEMINI_MODEL,
  DEFAULT_OPENROUTER_MODEL,
  DEFAULT_OPENROUTER_URL,
  getProviderLabel,
  requestLunaApi,
} from '../lib/lunaApi';
import { AppWindow } from '../components/AppWindow';
import { MarkdownText } from '../components/MarkdownText';
import { AiProvider, Lang, LunaMessage, WeatherData } from '../types/os';

function extractActionTag(text: string): { cleanText: string; action: LunaActionPayload | null } {
  const match = text.match(/\[\[ACTION:(\{[\s\S]*?\})\]\]/);
  if (!match) return { cleanText: text, action: null };
  try {
    const parsed = JSON.parse(match[1]) as LunaActionPayload;
    const cleanText = text.replace(match[0], '').trim();
    return { cleanText, action: parsed };
  } catch {
    return { cleanText: text.replace(match[0], '').trim(), action: null };
  }
}

function buildSystemPrompt(
  lang: Lang,
  ctx: {
    userName: string;
    city: string;
    weather: WeatherData | null;
    theme: string;
    wallpaper: string;
    brightness: number;
    openTabs: string[];
    notesCount: number;
  },
): string {
  const langName = lang === 'en' ? 'English' : 'Russian';
  const weatherText = ctx.weather
    ? `${ctx.weather.temp}°C, ${getWeatherLabel(ctx.weather.code, lang)}`
    : 'unknown';
  return [
    'You are Luna AI 2.0, the built-in system assistant of Linux Mobile OS 4.0.',
    `Respond concisely and helpfully in ${langName}. Use clean Markdown when useful (lists, inline code, bold).`,
    `Current OS state: user=${ctx.userName || 'guest'}, city=${ctx.city || 'Ростов-на-Дону'}, weather=${weatherText}, theme=${ctx.theme}, wallpaper=${ctx.wallpaper}, brightness=${ctx.brightness}%, openApps=[${ctx.openTabs.join(', ')}], notesCount=${ctx.notesCount}.`,
    'If the user asks to perform an OS action, append ONE action tag at the very end of your response on a new line using this exact format:',
    '[[ACTION:{"type":"open_app","app":"terminal|notes|files|calc|messenger|store|settings|clock|monitor"}]]',
    '[[ACTION:{"type":"set_wallpaper","wallpaper":"aurora_peaks|midnight_dune|indigo|ocean|ember|forest"}]]',
    '[[ACTION:{"type":"set_theme","theme":"dark|light"}]]',
    '[[ACTION:{"type":"set_brightness","value":80}]]',
    '[[ACTION:{"type":"toggle_tile","tile":"wifi|bt|sound|torch|aero|dnd","value":true}]]',
    '[[ACTION:{"type":"create_note","title":"Title","content":"Body"}]]',
    '[[ACTION:{"type":"set_city","city":"Moscow"}]]',
    '[[ACTION:{"type":"send_chat","chatId":"lumen|saved","text":"Message"}]]',
    'Only include [[ACTION:...]] when the user clearly requested a system change or action. Do not explain the tag syntax to the user.',
  ].join('\n');
}

function runLocalLumen(
  prompt: string,
  lang: Lang,
  weather: WeatherData | null,
  city: string,
  executeLunaAction: (action: LunaActionPayload) => string | null,
): { reply: string; actionSummary?: string } {
  const lower = prompt.toLowerCase();
  const isEn = lang === 'en';

  // 1. Safe math
  if (looksLikeMathExpression(prompt)) {
    const res = evaluateMath(prompt);
    if (res !== null) {
      return { reply: `Lumen: **${res}**` };
    }
  }

  // 2. Create note
  const noteMatch = prompt.match(
    /(?:создай\s+заметку|новая\s+заметка|запиши(?:\s+в\s+заметки)?|create\s+(?:a\s+)?note|new\s+note|note\s+down)[:\s-]+(.+)/i,
  );
  if (noteMatch && noteMatch[1]?.trim()) {
    const raw = noteMatch[1].trim();
    const parts = raw.split(/\s*[|—–]\s*|:\s+/);
    const title = parts[0].trim().slice(0, 60);
    const content = parts.slice(1).join(' — ').trim() || raw;
    const actionSummary = executeLunaAction({ type: 'create_note', title, content }) ?? undefined;
    return {
      reply: isEn
        ? `Done! Saved note **«${title}»**. You can open it in Notes or \`/home/user/notes\`.`
        : `Готово! Сохранил заметку **«${title}»** — она уже в приложении «Заметки» и в \`/home/user/notes\`.`,
      actionSummary,
    };
  }

  // 3. Theme switch
  if (
    (lower.includes('светл') || lower.includes('light')) &&
    (lower.includes('тем') || lower.includes('theme') || lower.includes('включ') || lower.includes('switch') || lower.includes('смени'))
  ) {
    const actionSummary = executeLunaAction({ type: 'set_theme', theme: 'light' }) ?? undefined;
    return {
      reply: isEn ? 'Switched to **light** theme.' : 'Переключил интерфейс на **светлую** тему.',
      actionSummary,
    };
  }
  if (
    (lower.includes('тёмн') || lower.includes('темн') || lower.includes('dark')) &&
    (lower.includes('тем') || lower.includes('theme') || lower.includes('включ') || lower.includes('switch') || lower.includes('смени'))
  ) {
    const actionSummary = executeLunaAction({ type: 'set_theme', theme: 'dark' }) ?? undefined;
    return {
      reply: isEn ? 'Switched to **dark** theme.' : 'Переключил интерфейс на **тёмную** тему.',
      actionSummary,
    };
  }

  // 4. Wallpaper switch
  const wallpaperKeywords: Array<{ id: string; keys: string[]; ru: string; en: string }> = [
    { id: 'aurora_peaks', keys: ['аврор', 'aurora', 'гор', 'peak'], ru: 'Аврора', en: 'Aurora Glass' },
    { id: 'midnight_dune', keys: ['дюн', 'dune', 'песк', 'obsidian'], ru: 'Дюны', en: 'Obsidian Dune' },
    { id: 'indigo', keys: ['индиго', 'indigo', 'син'], ru: 'Индиго', en: 'Indigo' },
    { id: 'ocean', keys: ['океан', 'ocean', 'мор', 'бирюз'], ru: 'Океан', en: 'Ocean' },
    { id: 'ember', keys: ['закат', 'ember', 'огн', 'оранж'], ru: 'Закат', en: 'Ember' },
    { id: 'forest', keys: ['хво', 'лес', 'forest', 'зелён', 'зелен'], ru: 'Хвоя', en: 'Forest' },
  ];
  if (lower.includes('обои') || lower.includes('wallpaper') || lower.includes('фон')) {
    const hit = wallpaperKeywords.find((wp) => wp.keys.some((k) => lower.includes(k)));
    if (hit) {
      const actionSummary = executeLunaAction({ type: 'set_wallpaper', wallpaper: hit.id }) ?? undefined;
      return {
        reply: isEn ? `Wallpaper changed to **${hit.en}**.` : `Сменил обои на **«${hit.ru}»**.`,
        actionSummary,
      };
    }
  }
  const directWpHit = wallpaperKeywords.find((wp) =>
    (lower.includes('смени') || lower.includes('поставь') || lower.includes('set')) &&
    wp.keys.some((k) => lower.includes(k)),
  );
  if (directWpHit) {
    const actionSummary = executeLunaAction({ type: 'set_wallpaper', wallpaper: directWpHit.id }) ?? undefined;
    return {
      reply: isEn ? `Wallpaper changed to **${directWpHit.en}**.` : `Сменил обои на **«${directWpHit.ru}»**.`,
      actionSummary,
    };
  }

  // 5. Brightness
  const brightMatch = lower.match(/(?:яркость|brightness)\D{0,10}(\d{1,3})/);
  if (brightMatch) {
    const val = Math.max(20, Math.min(100, Number(brightMatch[1])));
    const actionSummary = executeLunaAction({ type: 'set_brightness', value: val }) ?? undefined;
    return {
      reply: isEn ? `Brightness set to **${val}%**.` : `Установил яркость **${val}%**.`,
      actionSummary,
    };
  }

  // 6. Quick toggles
  const wantsOff = lower.includes('выключ') || lower.includes('отключ') || lower.includes('turn off') || lower.includes('disable');
  const wantsOn = lower.includes('включ') || lower.includes('turn on') || lower.includes('enable');
  if (lower.includes('фонар') || lower.includes('torch') || lower.includes('flashlight')) {
    const val = wantsOff ? false : wantsOn ? true : undefined;
    const actionSummary = executeLunaAction({ type: 'toggle_tile', tile: 'torch', value: val }) ?? undefined;
    return {
      reply: isEn ? 'Toggled **Torch**.' : 'Переключил **фонарик**.',
      actionSummary,
    };
  }
  if (lower.includes('полёт') || lower.includes('полет') || lower.includes('авиа') || lower.includes('airplane')) {
    const val = wantsOff ? false : wantsOn ? true : undefined;
    const actionSummary = executeLunaAction({ type: 'toggle_tile', tile: 'aero', value: val }) ?? undefined;
    return {
      reply: isEn ? 'Toggled **Airplane mode**.' : 'Переключил **режим полёта**.',
      actionSummary,
    };
  }
  if (lower.includes('не беспок') || lower.includes('dnd') || lower.includes('тихий')) {
    const val = wantsOff ? false : wantsOn ? true : undefined;
    const actionSummary = executeLunaAction({ type: 'toggle_tile', tile: 'dnd', value: val }) ?? undefined;
    return {
      reply: isEn ? 'Toggled **Do Not Disturb**.' : 'Переключил режим **«Не беспокоить»**.',
      actionSummary,
    };
  }
  if (lower.includes('wi-fi') || lower.includes('wifi') || lower.includes('вайфай')) {
    const val = wantsOff ? false : wantsOn ? true : undefined;
    const actionSummary = executeLunaAction({ type: 'toggle_tile', tile: 'wifi', value: val }) ?? undefined;
    return {
      reply: isEn ? 'Toggled **Wi-Fi**.' : 'Переключил **Wi-Fi**.',
      actionSummary,
    };
  }
  if (lower.includes('bluetooth') || lower.includes('блютуз')) {
    const val = wantsOff ? false : wantsOn ? true : undefined;
    const actionSummary = executeLunaAction({ type: 'toggle_tile', tile: 'bt', value: val }) ?? undefined;
    return {
      reply: isEn ? 'Toggled **Bluetooth**.' : 'Переключил **Bluetooth**.',
      actionSummary,
    };
  }

  // 7. Open apps
  const appKeywords: Array<{ id: string; keys: string[]; ru: string; en: string }> = [
    { id: 'terminal', keys: ['терминал', 'консоль', 'terminal', 'shell'], ru: 'Терминал', en: 'Terminal' },
    { id: 'files', keys: ['файл', 'проводник', 'files', 'vfs'], ru: 'Файлы', en: 'Files' },
    { id: 'notes', keys: ['заметк', 'notes'], ru: 'Заметки', en: 'Notes' },
    { id: 'messenger', keys: ['чат', 'мессенджер', 'linuchat', 'сообщени', 'messenger', 'chat'], ru: 'LinuChat', en: 'LinuChat' },
    { id: 'calc', keys: ['калькулятор', 'calc', 'счёт', 'счет'], ru: 'Калькулятор', en: 'Calculator' },
    { id: 'store', keys: ['магазин', 'linustore', 'store'], ru: 'LinuStore', en: 'LinuStore' },
    { id: 'settings', keys: ['настройк', 'settings', 'параметр'], ru: 'Настройки', en: 'Settings' },
    { id: 'clock', keys: ['часы', 'таймер', 'секундомер', 'clock', 'timer'], ru: 'Часы', en: 'Clock' },
    { id: 'monitor', keys: ['монитор', 'ресурс', 'процесс', 'monitor', 'htop'], ru: 'Монитор', en: 'System Monitor' },
  ];
  const matchedApp = appKeywords.find((a) => a.keys.some((k) => lower.includes(k)));
  if (matchedApp && (lower.includes('откр') || lower.includes('запуст') || lower.includes('open') || lower.includes('launch') || lower.split(/\s+/).length <= 2)) {
    const actionSummary = executeLunaAction({ type: 'open_app', app: matchedApp.id }) ?? undefined;
    return {
      reply: isEn ? `Opening **${matchedApp.en}**.` : `Открываю **${matchedApp.ru}**.`,
      actionSummary,
    };
  }

  // 8. Weather summary from cached/live state
  if (lower.includes('погод') || lower.includes('weather')) {
    if (weather) {
      return {
        reply: isEn
          ? `Weather in **${weather.city || city}**: **${weather.temp}°C**, ${getWeatherLabel(weather.code, lang)}, wind ${weather.wind} km/h.`
          : `Погода в городе **${weather.city || city}**: **${weather.temp}°C**, ${getWeatherLabel(weather.code, lang)}, ветер ${weather.wind} км/ч.`,
      };
    }
    return {
      reply: isEn
        ? `No weather data cached for **${city}** yet.`
        : `Для города **${city}** пока нет сохранённых данных погоды.`,
    };
  }

  // 9. Time / date
  if (lower.includes('время') || lower.includes('который час') || lower.includes('time') || lower.includes('дата') || lower.includes('date')) {
    const now = new Date();
    const locale = isEn ? 'en-US' : 'ru-RU';
    return {
      reply: isEn
        ? `It is **${now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}**, ${now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}.`
        : `Сейчас **${now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}**, ${now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}.`,
    };
  }

  // 10. Greetings
  if (/^(привет|здравствуй|хай|добрый|hi|hello|hey)\b/i.test(prompt)) {
    return {
      reply: isEn
        ? 'Hey! Local **Lumen** core is ready. I can open apps, create notes, change themes, wallpapers, brightness, or solve math.'
        : 'Привет! Локальное ядро **Lumen** готово. Могу открыть приложение, создать заметку, сменить тему, обои, яркость или посчитать пример.',
    };
  }

  // 11. Default helpful Lumen fallback
  return {
    reply: isEn
      ? [
          'Responding via built-in **Lumen** offline core. Available commands:',
          '- `Open terminal` / `files` / `notes` / `settings`',
          '- `Create note: Shopping list`',
          '- `Switch to light theme` / `dark theme`',
          '- `Change wallpaper to dune` / `aurora` / `ocean`',
          '- `Brightness 75`',
          '- Math expressions like `(24 + 16) * 5`',
        ].join('\n')
      : [
          'Отвечаю через встроенное офлайн-ядро **Lumen**. Доступные команды:',
          '- «Открой терминал» / «файлы» / «заметки» / «настройки»',
          '- «Создай заметку список покупок»',
          '- «Включи светлую тему» / «тёмную тему»',
          '- «Смени обои на дюны» / «аврора» / «океан»',
          '- «Яркость 75»',
          '- Математические выражения: `(24 + 16) * 5`',
        ].join('\n'),
  };
}

export const LunaApp: React.FC = () => {
  const {
    settings,
    shade,
    weather,
    brightness,
    openTabs,
    notes,
    lunaMessages,
    setLunaMessages,
    clearLunaMessages,
    executeLunaAction,
    pendingLunaPrompt,
    consumePendingLunaPrompt,
    activeApp,
    t,
  } = useOs();

  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [listening, setListening] = useState(false);
  const [browserOnline, setBrowserOnline] = useState(
    typeof navigator === 'undefined' ? true : navigator.onLine !== false,
  );
  const [lastUsedOffline, setLastUsedOffline] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOnline = () => {
      setBrowserOnline(true);
      setLastUsedOffline(false);
    };
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const activeProvider: AiProvider = settings.aiProvider === 'gemini' ? 'gemini' : 'openrouter';
  const activeKey = activeProvider === 'gemini' ? settings.geminiApiKey.trim() : settings.aiApiKey.trim();
  const isOnlineApiReady = !shade.aero && shade.wifi && browserOnline && activeKey.length > 0;

  useEffect(() => {
    if (isOnlineApiReady) setLastUsedOffline(false);
  }, [
    isOnlineApiReady,
    activeProvider,
    settings.aiApiKey,
    settings.aiBaseUrl,
    settings.aiModel,
    settings.geminiApiKey,
    settings.geminiModel,
  ]);

  const scrollToBottom = () => {
    window.requestAnimationFrame(() => {
      if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    });
  };

  useEffect(() => {
    scrollToBottom();
  }, [lunaMessages.length, streaming]);

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
    setLunaMessages((prev) => prev.map((m) => (m.streaming ? { ...m, streaming: false } : m)));
  }, [setLunaMessages]);

  const replyWithLumen = useCallback(
    (prompt: string, targetId?: string, reasonNote?: string) => {
      const { reply, actionSummary } = runLocalLumen(
        prompt,
        settings.lang,
        weather,
        settings.city,
        executeLunaAction,
      );
      setLastUsedOffline(true);
      const now = Date.now();
      if (targetId) {
        setLunaMessages((prev) => {
          const next: LunaMessage[] = [];
          for (const m of prev) {
            if (m.id === targetId) {
              if (reasonNote) {
                next.push({ id: `n-${now}`, role: 'note', text: reasonNote, time: now });
              }
              next.push({ ...m, text: reply, streaming: false, actionSummary });
            } else {
              next.push(m);
            }
          }
          return next;
        });
      } else {
        setLunaMessages((prev) => [
          ...prev,
          ...(reasonNote ? [{ id: `n-${now}`, role: 'note' as const, text: reasonNote, time: now }] : []),
          {
            id: `b-${now + 1}`,
            role: 'assistant',
            text: reply,
            time: now,
            actionSummary,
          },
        ]);
      }
    },
    [executeLunaAction, setLunaMessages, settings.city, settings.lang, weather],
  );

  const runPrompt = useCallback(
    async (rawText: string) => {
      const prompt = rawText.trim();
      if (!prompt || streaming) return;

      const userMsg: LunaMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: prompt,
        time: Date.now(),
      };
      setLunaMessages((prev) => [...prev, userMsg]);
      setInput('');

      // Fast local math via safe parser
      if (looksLikeMathExpression(prompt)) {
        const res = evaluateMath(prompt);
        if (res !== null) {
          setLunaMessages((prev) => [
            ...prev,
            {
              id: `b-${Date.now()}`,
              role: 'assistant',
              text: `Lumen: **${res}**`,
              time: Date.now(),
            },
          ]);
          return;
        }
      }

      // Offline, airplane mode, Wi-Fi off, or missing key -> local Lumen immediately
      if (!isOnlineApiReady) {
        replyWithLumen(prompt);
        return;
      }

      const assistantId = `a-${Date.now()}`;
      setLunaMessages((prev) => [
        ...prev,
        { id: assistantId, role: 'assistant', text: '', time: Date.now(), streaming: true },
      ]);
      setStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const systemPrompt = buildSystemPrompt(settings.lang, {
          userName: settings.userName,
          city: settings.city,
          weather,
          theme: settings.theme,
          wallpaper: settings.wallpaper,
          brightness,
          openTabs,
          notesCount: notes.length,
        });

        const history = lunaMessages
          .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.text.trim().length > 0)
          .slice(-10)
          .map((m) => ({
            role: m.role as 'user' | 'assistant',
            content: m.text,
          }));

        const result = await requestLunaApi({
          config:
            activeProvider === 'gemini'
              ? {
                  provider: 'gemini',
                  apiKey: settings.geminiApiKey.trim(),
                  model: settings.geminiModel.trim() || DEFAULT_GEMINI_MODEL,
                }
              : {
                  provider: 'openrouter',
                  apiKey: settings.aiApiKey.trim(),
                  baseUrl: settings.aiBaseUrl.trim() || DEFAULT_OPENROUTER_URL,
                  model: settings.aiModel.trim() || DEFAULT_OPENROUTER_MODEL,
                },
          prompt,
          history,
          systemPrompt,
          lang: settings.lang,
          signal: controller.signal,
          timeoutMs: 25_000,
        });

        if (!result.ok) {
          if (result.abortedByUser) return;
          const note =
            settings.lang === 'en'
              ? `${getProviderLabel(activeProvider)} unavailable (${result.errorMessage}) — switched to Lumen`
              : `${getProviderLabel(activeProvider)}: ${result.errorMessage} — переключено на Lumen`;
          replyWithLumen(prompt, assistantId, note);
          return;
        }

        const { cleanText, action } = extractActionTag(result.text);
        const actionSummary = action ? executeLunaAction(action) ?? undefined : undefined;
        setLastUsedOffline(false);

        setLunaMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  text: cleanText || (actionSummary ?? ''),
                  streaming: false,
                  actionSummary,
                }
              : m,
          ),
        );
      } finally {
        setStreaming(false);
        abortRef.current = null;
      }
    },
    [
      activeProvider,
      brightness,
      executeLunaAction,
      isOnlineApiReady,
      lunaMessages,
      notes.length,
      openTabs,
      replyWithLumen,
      setLunaMessages,
      settings.aiApiKey,
      settings.aiBaseUrl,
      settings.aiModel,
      settings.city,
      settings.geminiApiKey,
      settings.geminiModel,
      settings.lang,
      settings.theme,
      settings.userName,
      settings.wallpaper,
      streaming,
      weather,
    ],
  );

  // Run pending prompt launched from Home screen or Control Center
  useEffect(() => {
    if (activeApp === 'luna' && pendingLunaPrompt) {
      const p = pendingLunaPrompt;
      consumePendingLunaPrompt();
      void runPrompt(p);
    }
  }, [activeApp, consumePendingLunaPrompt, pendingLunaPrompt, runPrompt]);

  const startVoice = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.lang = settings.lang === 'en' ? 'en-US' : 'ru-RU';
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript;
      if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
  };

  const quickPrompts =
    settings.lang === 'en'
      ? ['Create note: Weekend plan', 'Switch to light theme', 'Open terminal', '(24 + 16) * 5']
      : ['Создай заметку список дел', 'Смени обои на дюны', 'Открой терминал', '(24 + 16) * 5'];

  const statusText =
    isOnlineApiReady && !lastUsedOffline
      ? activeProvider === 'gemini'
        ? t.lunaStatusGemini
        : t.lunaStatusOpenRouter
      : t.lunaStatusOffline;

  return (
    <AppWindow
      appId="luna"
      title="Luna AI 2.0"
      subtitle={statusText}
      headerActions={
        <button
          type="button"
          onClick={clearLunaMessages}
          className="w-10 h-10 rounded-full grid place-items-center transition-transform active:scale-90 cursor-pointer"
          style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
          aria-label={t.lunaClear}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      }
    >
      {/* Quick prompts */}
      <div className="px-4 pt-3 pb-1 flex gap-2 overflow-x-auto no-scrollbar shrink-0">
        {quickPrompts.map((qp) => (
          <button
            key={qp}
            type="button"
            onClick={() => void runPrompt(qp)}
            className="px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-transform active:scale-95 cursor-pointer"
            style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
          >
            {qp}
          </button>
        ))}
      </div>

      {/* Chat body */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {lunaMessages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12">
            <div
              className="w-14 h-14 rounded-2xl grid place-items-center mb-4"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <Sparkles className="w-7 h-7" />
            </div>
            <div className="font-display text-lg font-bold">
              {settings.lang === 'en'
                ? `Hi${settings.userName ? `, ${settings.userName}` : ''}. How can I help?`
                : `Привет${settings.userName ? `, ${settings.userName}` : ''}! Чем помочь?`}
            </div>
            <p className="text-xs mt-2 max-w-sm leading-relaxed" style={{ color: 'var(--os-muted)' }}>
              {settings.lang === 'en'
                ? 'Supports OpenRouter and direct Google Gemini API. Automatically falls back to built-in Lumen offline.'
                : 'Поддерживает OpenRouter и прямой Google Gemini API. Без сети или при сбое автоматически отвечает встроенный Lumen.'}
            </p>
          </div>
        )}

        {lunaMessages.map((msg) => {
          if (msg.role === 'note') {
            return (
              <div
                key={msg.id}
                className="mx-auto text-center text-[11px] px-3 py-1.5 rounded-2xl max-w-[92%] leading-snug"
                style={{ background: 'var(--os-chip)', color: 'var(--os-muted)' }}
              >
                {msg.text}
              </div>
            );
          }

          const isUser = msg.role === 'user';
          return (
            <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} anim-fade-up`}>
              <div
                className={`max-w-[86%] sm:max-w-[74%] px-4 py-3 rounded-2xl text-sm ${
                  isUser ? 'rounded-br-md text-white' : 'rounded-bl-md'
                }`}
                style={
                  isUser
                    ? { background: 'linear-gradient(135deg, #2563eb, #0284c7)' }
                    : { background: 'var(--os-card)', border: '1px solid var(--os-border)' }
                }
              >
                {msg.streaming && !msg.text ? (
                  <span className="inline-flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--accent)' }}>
                    <Sparkles className="w-3.5 h-3.5" />
                    {t.lunaThinking}
                  </span>
                ) : isUser ? (
                  <div className="whitespace-pre-wrap leading-relaxed">{msg.text}</div>
                ) : (
                  <MarkdownText text={msg.text} />
                )}
              </div>
              {msg.actionSummary && (
                <div className="text-[11px] mt-1 px-1 font-medium" style={{ color: 'var(--accent)' }}>
                  {msg.actionSummary}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runPrompt(input);
        }}
        className="px-4 py-3 flex items-center gap-2 shrink-0"
        style={{ background: 'var(--os-card)', borderTop: '1px solid var(--os-border)' }}
      >
        <button
          type="button"
          onClick={startVoice}
          className="w-11 h-11 rounded-full grid place-items-center shrink-0 transition-transform active:scale-90 cursor-pointer"
          style={{
            background: listening ? 'var(--accent)' : 'var(--os-chip)',
            color: listening ? '#04101e' : 'var(--os-text)',
            border: '1px solid var(--os-border)',
          }}
          aria-label="Voice input"
        >
          <Mic className="w-4 h-4" />
        </button>

        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.lunaPlaceholder}
          className="flex-1 h-11 px-4 rounded-full text-sm outline-none"
          style={{
            background: 'var(--os-input)',
            border: '1px solid var(--os-border)',
            color: 'var(--os-text)',
          }}
        />

        {streaming ? (
          <button
            type="button"
            onClick={stopGeneration}
            className="w-11 h-11 rounded-full grid place-items-center shrink-0 bg-rose-500 text-white transition-transform active:scale-90 cursor-pointer"
            aria-label={t.lunaStop}
          >
            <Square className="w-4 h-4 fill-current" />
          </button>
        ) : (
          <button
            type="submit"
            className="w-11 h-11 rounded-full grid place-items-center shrink-0 transition-transform active:scale-90 cursor-pointer"
            style={{ background: 'var(--accent)', color: '#04101e' }}
            aria-label="Send"
          >
            <Send className="w-4 h-4" />
          </button>
        )}
      </form>
    </AppWindow>
  );
};
