import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppId,
  CalcHistoryItem,
  ChatThread,
  Lang,
  LunaMessage,
  NewsArticle,
  NewsCategory,
  NoteItem,
  OsNotification,
  OsSettings,
  ShadeState,
  ShadeTileId,
  VfsMap,
  WallpaperId,
  WeatherData,
} from '../types/os';
import { APP_MAP, DEFAULT_INSTALLED_APPS } from '../lib/apps';
import { TEXT } from '../lib/i18n';
import { idbDel, idbGet, idbSet, lsDel, lsGet, lsSet } from '../lib/storage';
import { createInitialVfs, syncNotesToVfs } from '../lib/vfs';

const RSS_FEEDS_BY_CAT: Record<NewsCategory, Array<{ url: string; source: string }>> = {
  main: [
    { url: 'https://lenta.ru/rss/news', source: 'Lenta.ru' },
    { url: 'https://tass.ru/rss/v2.xml', source: 'ТАСС' },
  ],
  tech: [
    { url: 'https://habr.com/ru/rss/all/all/', source: 'Habr' },
    { url: 'https://www.ixbt.com/export/news.rss', source: 'iXBT' },
  ],
  world: [
    { url: 'https://lenta.ru/rss/news/world', source: 'Lenta.ru · Мир' },
    { url: 'https://rssexport.rbc.ru/rbcnews/news/30/full.rss', source: 'РБК' },
  ],
};

function stripHtmlPlain(input: string): string {
  if (!input) return '';
  try {
    const doc = new DOMParser().parseFromString(input, 'text/html');
    return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
  } catch {
    return input.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
}

function sanitizeExternalUrl(url: string): string {
  const trimmed = (url ?? '').trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '#';
}

function formatNewsDate(raw: string, lang: Lang): string {
  if (!raw) return '';
  // rss2json returns "YYYY-MM-DD HH:mm:ss" (UTC) or RFC dates
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw.trim())
    ? raw.trim().replace(' ', 'T') + 'Z'
    : raw.trim();
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleString(lang === 'en' ? 'en-US' : 'ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const DEFAULT_SETTINGS: OsSettings = {
  lang: 'ru',
  theme: 'dark',
  accent: '#38bdf8',
  blur: 22,
  iconMode: 'colorful',
  iconShape: 'squircle',
  navStyle: 'buttons',
  wallpaper: 'aurora_peaks',
  clockSize: 'tall',
  clockStyle: 'classic',
  clockFont: 'display',
  clockSeconds: false,
  clockColon: false,
  showFab: true,
  pinEnabled: false,
  pinCode: '1234',
  userName: '',
  city: 'Ростов-на-Дону',
  installedApps: DEFAULT_INSTALLED_APPS,
  aiProvider: 'openrouter',
  aiApiKey: '',
  aiBaseUrl: 'https://openrouter.ai/api/v1/chat/completions',
  aiModel: 'openrouter/free',
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
};

const DEFAULT_NOTES: NoteItem[] = [
  {
    id: 'n-welcome',
    title: 'Linux Mobile OS 4.0 — идеи',
    content: '- Проверить общую VFS в Терминале и Файлах\n- Настроить **экран блокировки** и PIN\n- Потестировать команды в Luna AI 2.0',
    tag: 'Система',
    updatedAt: Date.now() - 3600_000,
  },
  {
    id: 'n-commands',
    title: 'Команды Luna AI 2.0',
    content: 'Попробуй написать:\n- «Создай заметку список покупок»\n- «Включи светлую тему»\n- «Смени обои на дюны»\n- «Открой терминал»',
    tag: 'Подсказки',
    updatedAt: Date.now() - 7200_000,
  },
];

const DEFAULT_CHATS: ChatThread[] = [
  {
    id: 'saved',
    name: 'Избранное',
    avatar: 'И',
    color: '#0284c7',
    unread: 0,
    pinned: true,
    subtitle: 'Личные заметки',
    msgs: [{ id: 'm1', from: 'me', text: 'Проверить новые обои и общую файловую систему в OS 4.0', time: '10:15' }],
  },
  {
    id: 'news',
    name: 'Linux Mobile Новости',
    avatar: 'LM',
    color: '#4f46e5',
    unread: 1,
    pinned: true,
    subtitle: 'Официальный канал',
    msgs: [
      {
        id: 'm2',
        from: 'them',
        sender: 'Команда OS',
        text: 'Вышла Linux Mobile OS 4.0: виртуальная ФС, центр уведомлений, живая погода Open-Meteo, LinuStore с установкой и Luna AI 2.0 с гибридным ИИ.',
        time: '09:42',
      },
    ],
  },
  {
    id: 'lumen',
    name: 'Lumen Бот',
    avatar: 'L',
    color: '#7c3aed',
    unread: 0,
    subtitle: 'Офлайн-помощник',
    msgs: [{ id: 'm3', from: 'them', text: 'Привет! Напиши мне напрямую или упомяни @lumen в любом чате.', time: '09:10' }],
  },
  {
    id: 'alex',
    name: 'Алекс',
    avatar: 'А',
    color: '#059669',
    unread: 1,
    subtitle: 'В сети',
    msgs: [
      { id: 'm4', from: 'them', text: 'Круто обновил оболочку!', time: '08:50' },
      { id: 'm5', from: 'them', text: 'Как тебе новые обои «Аврора» и центр уведомлений?', time: '08:51' },
    ],
  },
];

const SHAPE_RADIUS: Record<OsSettings['iconShape'], string> = {
  squircle: '26%',
  circle: '50%',
  rounded: '16%',
  leaf: '48% 18% 48% 18%',
};

function nowHm(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export interface LunaActionPayload {
  type: 'open_app' | 'set_wallpaper' | 'set_theme' | 'set_brightness' | 'toggle_tile' | 'create_note' | 'set_city' | 'send_chat';
  app?: string;
  wallpaper?: string;
  theme?: 'dark' | 'light';
  value?: number | boolean;
  tile?: ShadeTileId;
  title?: string;
  content?: string;
  city?: string;
  chatId?: string;
  text?: string;
}

interface BatteryState {
  level: number;
  charging: boolean;
}

interface OsContextValue {
  settings: OsSettings;
  t: (typeof TEXT)['ru'] | (typeof TEXT)['en'];
  updateSettings: (patch: Partial<OsSettings>) => void;

  booting: boolean;
  finishBoot: () => void;
  rebootOs: () => void;

  locked: boolean;
  unlockOs: () => void;
  lockOs: () => void;

  shadeOpen: boolean;
  setShadeOpen: (open: boolean) => void;
  shade: ShadeState;
  toggleShadeTile: (tile: ShadeTileId) => void;
  setShadeTileValue: (tile: ShadeTileId, val: boolean) => void;
  brightness: number;
  setBrightness: (val: number) => void;

  pageIndex: number;
  setPageIndex: (idx: number) => void;
  pagerScrollSignal: { idx: number; seq: number };
  navigateToPage: (idx: number) => void;

  openTabs: AppId[];
  activeApp: AppId | null;
  recentsOpen: boolean;
  setRecentsOpen: (open: boolean) => void;
  openApp: (id: AppId) => void;
  lunaLaunching: boolean;
  launchLuna: (initialPrompt?: string) => void;
  pendingLunaPrompt: string | null;
  consumePendingLunaPrompt: () => void;
  minimizeApp: (id: AppId) => void;
  closeTab: (id: AppId) => void;
  closeAllTabs: () => void;
  goHome: () => void;
  goBack: () => void;

  installApp: (id: AppId) => void;
  uninstallApp: (id: AppId) => void;

  customWallpaperUrl: string | null;
  saveCustomWallpaper: (file: File) => Promise<void>;
  removeCustomWallpaper: () => Promise<void>;

  battery: BatteryState;

  notifications: OsNotification[];
  toast: OsNotification | null;
  dismissToast: () => void;
  pushNotification: (title: string, body: string, appId?: AppId | 'system', silent?: boolean) => void;
  dismissNotification: (id: string) => void;
  clearNotifications: () => void;

  weather: WeatherData | null;
  weatherLoading: boolean;
  refreshWeather: (cityOverride?: string) => Promise<WeatherData | null>;

  newsByCat: Record<NewsCategory, NewsArticle[]>;
  newsCat: NewsCategory;
  setNewsCat: (cat: NewsCategory) => void;
  newsStatus: 'idle' | 'loading' | 'online' | 'cached' | 'airplane' | 'error';
  refreshNews: (cat?: NewsCategory) => Promise<void>;

  notes: NoteItem[];
  addNote: (title: string, content: string, tag?: string) => NoteItem;
  updateNote: (id: string, patch: Partial<Pick<NoteItem, 'title' | 'content' | 'tag'>>) => void;
  deleteNote: (id: string) => void;

  vfs: VfsMap;
  setVfs: React.Dispatch<React.SetStateAction<VfsMap>>;
  cwd: string;
  setCwd: React.Dispatch<React.SetStateAction<string>>;

  chats: ChatThread[];
  addChat: (name: string) => ChatThread;
  sendChatMessage: (chatId: string, text: string) => void;
  markChatRead: (chatId: string) => void;
  togglePinChat: (chatId: string) => void;
  deleteChat: (chatId: string) => void;

  calcHistory: CalcHistoryItem[];
  addCalcHistory: (expr: string, result: string) => void;
  clearCalcHistory: () => void;

  lunaMessages: LunaMessage[];
  setLunaMessages: React.Dispatch<React.SetStateAction<LunaMessage[]>>;
  clearLunaMessages: () => void;
  executeLunaAction: (action: LunaActionPayload) => string | null;

  exportBackup: () => void;
  importBackup: (file: File) => Promise<boolean>;
  resetAllData: () => Promise<void>;
}

const OsContext = createContext<OsContextValue | null>(null);

export const OsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<OsSettings>(() => {
    const stored = lsGet<Partial<OsSettings>>('lm4_settings', {});
    const rawModel = typeof stored.aiModel === 'string' ? stored.aiModel.trim() : '';
    const migratedAiModel =
      !rawModel || rawModel === 'google/gemini-2.5-flash' ? 'openrouter/free' : rawModel;
    return {
      ...DEFAULT_SETTINGS,
      ...stored,
      aiModel: migratedAiModel,
    };
  });

  const [booting, setBooting] = useState(true);
  const [locked, setLocked] = useState(true);
  const [shadeOpen, setShadeOpen] = useState(false);
  const [shade, setShade] = useState<ShadeState>(() =>
    lsGet<ShadeState>('lm4_shade', { wifi: true, bt: true, sound: true, torch: false, aero: false, dnd: false }),
  );
  const [brightness, setBrightnessState] = useState<number>(() => lsGet<number>('lm4_brightness', 100));

  const [pageIndex, setPageIndex] = useState(1);
  const [pagerScrollSignal, setPagerScrollSignal] = useState({ idx: 1, seq: 0 });

  const [openTabs, setOpenTabs] = useState<AppId[]>([]);
  const [activeApp, setActiveApp] = useState<AppId | null>(null);
  const [recentsOpen, setRecentsOpen] = useState(false);
  const [lunaLaunching, setLunaLaunching] = useState(false);
  const [pendingLunaPrompt, setPendingLunaPrompt] = useState<string | null>(null);

  const [customWallpaperUrl, setCustomWallpaperUrl] = useState<string | null>(null);
  const [battery, setBattery] = useState<BatteryState>({ level: 88, charging: false });

  const [notifications, setNotifications] = useState<OsNotification[]>(() =>
    lsGet<OsNotification[]>('lm4_notifications', [
      {
        id: 'welcome-notif',
        title: 'Linux Mobile OS 4.0',
        body: 'Система готова. Потяните сверху для шторки или откройте Luna AI 2.0.',
        appId: 'system',
        time: Date.now() - 120_000,
        read: false,
      },
    ]),
  );
  const [toast, setToast] = useState<OsNotification | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [weather, setWeather] = useState<WeatherData | null>(() => lsGet<WeatherData | null>('lm4_weather', null));
  const [weatherLoading, setWeatherLoading] = useState(false);

  const [newsCat, setNewsCatState] = useState<NewsCategory>('main');
  const [newsByCat, setNewsByCat] = useState<Record<NewsCategory, NewsArticle[]>>(() =>
    lsGet<Record<NewsCategory, NewsArticle[]>>('lm4_news_cache', { main: [], tech: [], world: [] }),
  );
  const newsCacheRef = useRef<Record<NewsCategory, NewsArticle[]>>(newsByCat);
  useEffect(() => {
    newsCacheRef.current = newsByCat;
  }, [newsByCat]);
  const [newsStatus, setNewsStatus] = useState<OsContextValue['newsStatus']>('idle');

  const [notes, setNotes] = useState<NoteItem[]>(() => lsGet<NoteItem[]>('lm4_notes', DEFAULT_NOTES));
  const [vfs, setVfs] = useState<VfsMap>(() => {
    const stored = lsGet<VfsMap | null>('lm4_vfs', null);
    return stored ? stored : syncNotesToVfs(createInitialVfs(), lsGet<NoteItem[]>('lm4_notes', DEFAULT_NOTES));
  });
  const [cwd, setCwd] = useState('/home/user');

  const [chats, setChats] = useState<ChatThread[]>(() => lsGet<ChatThread[]>('lm4_chats', DEFAULT_CHATS));
  const [calcHistory, setCalcHistory] = useState<CalcHistoryItem[]>(() => lsGet<CalcHistoryItem[]>('lm4_calc_hist', []));
  const [lunaMessages, setLunaMessages] = useState<LunaMessage[]>(() => lsGet<LunaMessage[]>('lm4_luna_msgs', []));

  const t = TEXT[settings.lang];

  // Sync DOM visual tokens
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.theme === 'dark');
    root.lang = settings.lang;
    root.style.setProperty('--accent', settings.accent);
    root.style.setProperty('--accent-soft', `${settings.accent}33`);
    root.style.setProperty('--glass-blur', `${settings.blur}px`);
    root.style.setProperty('--icon-radius', SHAPE_RADIUS[settings.iconShape] || '26%');
    lsSet('lm4_settings', settings);
  }, [settings]);

  useEffect(() => { lsSet('lm4_shade', shade); }, [shade]);
  useEffect(() => { lsSet('lm4_brightness', brightness); }, [brightness]);
  useEffect(() => { lsSet('lm4_notifications', notifications.slice(0, 30)); }, [notifications]);
  useEffect(() => { lsSet('lm4_notes', notes); }, [notes]);
  useEffect(() => { lsSet('lm4_vfs', vfs); }, [vfs]);
  useEffect(() => { lsSet('lm4_chats', chats); }, [chats]);
  useEffect(() => { lsSet('lm4_calc_hist', calcHistory.slice(0, 30)); }, [calcHistory]);
  useEffect(() => {
    lsSet('lm4_luna_msgs', lunaMessages.filter((m) => !m.streaming).slice(-60));
  }, [lunaMessages]);

  // Keep /home/user/notes synced with Notes 2.0
  useEffect(() => {
    setVfs((prev) => syncNotesToVfs(prev, notes));
  }, [notes]);

  // Load custom wallpaper from IndexedDB
  useEffect(() => {
    let active = true;
    idbGet<string>('custom_wallpaper').then((url) => {
      if (active && url) setCustomWallpaperUrl(url);
    });
    return () => { active = false; };
  }, []);

  // Boot timer
  useEffect(() => {
    if (!booting) return;
    const timer = window.setTimeout(() => setBooting(false), 2600);
    return () => window.clearTimeout(timer);
  }, [booting]);

  // Battery listener (once, no polling)
  useEffect(() => {
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{
        level: number;
        charging: boolean;
        addEventListener: (ev: string, fn: () => void) => void;
        removeEventListener: (ev: string, fn: () => void) => void;
      }>;
    };
    if (!nav.getBattery) return;
    let batRef: {
      level: number;
      charging: boolean;
      addEventListener: (ev: string, fn: () => void) => void;
      removeEventListener: (ev: string, fn: () => void) => void;
    } | null = null;
    const sync = () => {
      if (batRef) setBattery({ level: Math.round(batRef.level * 100), charging: batRef.charging });
    };
    nav.getBattery().then((b) => {
      batRef = b;
      sync();
      b.addEventListener('levelchange', sync);
      b.addEventListener('chargingchange', sync);
    }).catch(() => {});
    return () => {
      if (batRef) {
        batRef.removeEventListener('levelchange', sync);
        batRef.removeEventListener('chargingchange', sync);
      }
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<OsSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const pushNotification = useCallback(
    (title: string, body: string, appId: AppId | 'system' = 'system', silent = false) => {
      const notif: OsNotification = {
        id: `nt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        body,
        appId,
        time: Date.now(),
        read: false,
      };
      setNotifications((prev) => [notif, ...prev].slice(0, 30));
      if (!silent && !shade.dnd) {
        setToast(notif);
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => setToast(null), 3800);
      }
    },
    [shade.dnd],
  );

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const finishBoot = useCallback(() => setBooting(false), []);
  const rebootOs = useCallback(() => {
    setShadeOpen(false);
    setRecentsOpen(false);
    setActiveApp(null);
    setLocked(true);
    setBooting(true);
  }, []);

  const unlockOs = useCallback(() => setLocked(false), []);
  const lockOs = useCallback(() => {
    setShadeOpen(false);
    setRecentsOpen(false);
    setLocked(true);
  }, []);

  const toggleShadeTile = useCallback((tile: ShadeTileId) => {
    setShade((prev) => {
      const nextVal = !prev[tile];
      const next = { ...prev, [tile]: nextVal };
      if (tile === 'aero' && nextVal) {
        next.wifi = false;
        next.bt = false;
      } else if (tile === 'aero' && !nextVal) {
        next.wifi = true;
      }
      if (tile === 'wifi' && nextVal) {
        next.aero = false;
      }
      return next;
    });
  }, []);

  const setShadeTileValue = useCallback((tile: ShadeTileId, val: boolean) => {
    setShade((prev) => ({ ...prev, [tile]: val }));
  }, []);

  const setBrightness = useCallback((val: number) => {
    setBrightnessState(Math.max(25, Math.min(100, Math.round(val))));
  }, []);

  const navigateToPage = useCallback((idx: number) => {
    setPageIndex(idx);
    setPagerScrollSignal((prev) => ({ idx, seq: prev.seq + 1 }));
  }, []);

  const openApp = useCallback((id: AppId) => {
    setRecentsOpen(false);
    setShadeOpen(false);
    setSettings((prev) =>
      prev.installedApps.includes(id)
        ? prev
        : { ...prev, installedApps: [...prev.installedApps, id] },
    );
    setOpenTabs((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setActiveApp(id);
  }, []);

  const launchLuna = useCallback(
    (initialPrompt?: string) => {
      if (initialPrompt) setPendingLunaPrompt(initialPrompt);
      if (activeApp === 'luna') {
        setShadeOpen(false);
        return;
      }
      if (lunaLaunching) return;
      setShadeOpen(false);
      setRecentsOpen(false);
      setLunaLaunching(true);
      window.setTimeout(() => {
        setOpenTabs((prev) => (prev.includes('luna') ? prev : [...prev, 'luna']));
        setActiveApp('luna');
      }, 480);
      window.setTimeout(() => {
        setLunaLaunching(false);
      }, 860);
    },
    [activeApp, lunaLaunching],
  );

  const consumePendingLunaPrompt = useCallback(() => setPendingLunaPrompt(null), []);

  const minimizeApp = useCallback((id: AppId) => {
    setActiveApp((curr) => (curr === id ? null : curr));
  }, []);

  const closeTab = useCallback((id: AppId) => {
    setActiveApp((curr) => (curr === id ? null : curr));
    setOpenTabs((prev) => prev.filter((item) => item !== id));
  }, []);

  const closeAllTabs = useCallback(() => {
    setActiveApp(null);
    setOpenTabs([]);
    setRecentsOpen(false);
  }, []);

  const goHome = useCallback(() => {
    setRecentsOpen(false);
    setShadeOpen(false);
    setActiveApp(null);
    navigateToPage(1);
  }, [navigateToPage]);

  const goBack = useCallback(() => {
    if (shadeOpen) {
      setShadeOpen(false);
      return;
    }
    if (recentsOpen) {
      setRecentsOpen(false);
      return;
    }
    if (activeApp) {
      setActiveApp(null);
      return;
    }
    if (pageIndex !== 1) {
      navigateToPage(1);
    }
  }, [activeApp, navigateToPage, pageIndex, recentsOpen, shadeOpen]);

  const installApp = useCallback(
    (id: AppId) => {
      setSettings((prev) =>
        prev.installedApps.includes(id)
          ? prev
          : { ...prev, installedApps: [...prev.installedApps, id] },
      );
      const name = APP_MAP[id].name[settings.lang];
      pushNotification('LinuStore', `${name} · ${TEXT[settings.lang].installed}`, 'store');
    },
    [pushNotification, settings.lang],
  );

  const uninstallApp = useCallback(
    (id: AppId) => {
      if (APP_MAP[id].core) return;
      setActiveApp((curr) => (curr === id ? null : curr));
      setOpenTabs((prev) => prev.filter((tId) => tId !== id));
      setSettings((prev) => ({
        ...prev,
        installedApps: prev.installedApps.filter((a) => a !== id),
      }));
    },
    [],
  );

  const saveCustomWallpaper = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) return;
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Read failed'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('Image decode failed'));
          img.onload = () => {
            const maxDim = 1600;
            let w = img.width;
            let h = img.height;
            if (w > maxDim || h > maxDim) {
              if (w > h) {
                h = Math.round(h * (maxDim / w));
                w = maxDim;
              } else {
                w = Math.round(w * (maxDim / h));
                h = maxDim;
              }
            }
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              reject(new Error('Canvas unavailable'));
              return;
            }
            ctx.drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL('image/jpeg', 0.86));
          };
          img.src = String(reader.result);
        };
        reader.readAsDataURL(file);
      });

      const ok = await idbSet('custom_wallpaper', dataUrl);
      if (ok) {
        setCustomWallpaperUrl(dataUrl);
        updateSettings({ wallpaper: 'custom' });
        pushNotification(TEXT[settings.lang].wallpaper, TEXT[settings.lang].customPhoto, 'settings');
      }
    },
    [pushNotification, settings.lang, updateSettings],
  );

  const removeCustomWallpaper = useCallback(async () => {
    await idbDel('custom_wallpaper');
    setCustomWallpaperUrl(null);
    updateSettings({ wallpaper: 'aurora_peaks' });
  }, [updateSettings]);

  // Live weather via /api/weather (Open-Meteo proxy) with airplane & cache support
  const refreshWeather = useCallback(
    async (cityOverride?: string): Promise<WeatherData | null> => {
      const targetCity = (cityOverride || settings.city || 'Ростов-на-Дону').trim();
      if (shade.aero || !shade.wifi) {
        setWeather((prev) => (prev ? { ...prev, offline: true } : prev));
        return weather;
      }
      setWeatherLoading(true);
      try {
        const res = await fetch(`/api/weather?city=${encodeURIComponent(targetCity)}&lang=${settings.lang}`);
        if (!res.ok) throw new Error('Weather error');
        const data = (await res.json()) as WeatherData;
        const fresh: WeatherData = { ...data, offline: false };
        setWeather(fresh);
        lsSet('lm4_weather', fresh);
        if (cityOverride) updateSettings({ city: fresh.city });
        return fresh;
      } catch {
        setWeather((prev) => (prev ? { ...prev, offline: true } : prev));
        return null;
      } finally {
        setWeatherLoading(false);
      }
    },
    [settings.city, settings.lang, shade.aero, shade.wifi, updateSettings, weather],
  );

  // Client-side live RSS news via api.rss2json.com (works on GitHub Pages & standalone HTML, no keys/proxy)
  const refreshNews = useCallback(
    async (catOverride?: NewsCategory) => {
      const cat = catOverride || newsCat;
      const cachedCount = newsCacheRef.current[cat]?.length ?? 0;

      if (shade.aero || !shade.wifi) {
        setNewsStatus(cachedCount > 0 ? 'cached' : 'airplane');
        return;
      }

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setNewsStatus(cachedCount > 0 ? 'cached' : 'error');
        return;
      }

      setNewsStatus('loading');
      const sources = RSS_FEEDS_BY_CAT[cat] || RSS_FEEDS_BY_CAT.main;
      let loadedItems: NewsArticle[] = [];

      for (const feed of sources) {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 10_000);
        try {
          const endpoint = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed.url)}`;
          const res = await fetch(endpoint, { signal: controller.signal });
          if (!res.ok) continue;
          const data = (await res.json()) as {
            status?: string;
            feed?: { title?: string };
            items?: Array<{
              title?: string;
              description?: string;
              content?: string;
              link?: string;
              pubDate?: string;
            }>;
          };
          if (data.status !== 'ok' || !Array.isArray(data.items) || data.items.length === 0) {
            continue;
          }
          loadedItems = data.items
            .map((item) => {
              const descPlain = stripHtmlPlain(item.description || item.content || '');
              const shortDesc = descPlain.length > 220 ? `${descPlain.slice(0, 217).trim()}…` : descPlain;
              return {
                title: stripHtmlPlain(item.title || ''),
                description: shortDesc,
                link: sanitizeExternalUrl(item.link || ''),
                pubDate: formatNewsDate(item.pubDate || '', settings.lang),
                source: feed.source,
              };
            })
            .filter((item) => item.title.length > 0 && item.link !== '#')
            .slice(0, 12);

          if (loadedItems.length > 0) break;
        } catch {
          // Try next fallback feed
        } finally {
          window.clearTimeout(timeoutId);
        }
      }

      if (loadedItems.length > 0) {
        setNewsByCat((prev) => {
          const next = { ...prev, [cat]: loadedItems };
          newsCacheRef.current = next;
          lsSet('lm4_news_cache', next);
          return next;
        });
        setNewsStatus('online');
      } else {
        setNewsStatus((newsCacheRef.current[cat]?.length ?? 0) > 0 ? 'cached' : 'error');
      }
    },
    [newsCat, settings.lang, shade.aero, shade.wifi],
  );

  const setNewsCat = useCallback(
    (cat: NewsCategory) => {
      setNewsCatState(cat);
      void refreshNews(cat);
    },
    [refreshNews],
  );

  // Initial fetch once unlocked or on mount
  const didInitFetch = useRef(false);
  useEffect(() => {
    if (didInitFetch.current) return;
    didInitFetch.current = true;
    void refreshWeather();
    void refreshNews('main');
  }, [refreshNews, refreshWeather]);

  // Notes CRUD
  const addNote = useCallback((title: string, content: string, tag = 'Личное'): NoteItem => {
    const item: NoteItem = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: title.trim() || (settings.lang === 'en' ? 'Untitled' : 'Без названия'),
      content,
      tag: tag.trim() || (settings.lang === 'en' ? 'General' : 'Общее'),
      updatedAt: Date.now(),
    };
    setNotes((prev) => [item, ...prev]);
    return item;
  }, [settings.lang]);

  const updateNote = useCallback((id: string, patch: Partial<Pick<NoteItem, 'title' | 'content' | 'tag'>>) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n)),
    );
  }, []);

  const deleteNote = useCallback((id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // LinuChat CRUD
  const addChat = useCallback((name: string): ChatThread => {
    const palette = ['#0284c7', '#4f46e5', '#059669', '#d97706', '#e11d48', '#7c3aed'];
    const clean = name.trim();
    const thread: ChatThread = {
      id: `chat-${Date.now()}`,
      name: clean,
      avatar: clean.slice(0, 2).toUpperCase() || '?',
      color: palette[Math.floor(Math.random() * palette.length)],
      unread: 0,
      subtitle: settings.lang === 'en' ? 'online' : 'в сети',
      msgs: [],
    };
    setChats((prev) => [thread, ...prev]);
    return thread;
  }, [settings.lang]);

  const sendChatMessage = useCallback(
    (chatId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const msg = { id: `m-${Date.now()}`, from: 'me' as const, text: trimmed, time: nowHm() };
      setChats((prev) =>
        prev.map((c) => (c.id === chatId ? { ...c, msgs: [...c.msgs, msg], unread: 0 } : c)),
      );

      // @lumen or Lumen bot reply
      const wantsLumen = chatId === 'lumen' || /@lumen/i.test(trimmed);
      if (wantsLumen) {
        const replyText =
          settings.lang === 'en'
            ? `Lumen here! Got your message: "${trimmed.replace(/@lumen/i, '').trim() || 'hi'}".`
            : `Lumen на связи! Получил: «${trimmed.replace(/@lumen/i, '').trim() || 'привет'}».`;
        window.setTimeout(() => {
          setChats((prev) =>
            prev.map((c) =>
              c.id === chatId
                ? {
                    ...c,
                    msgs: [...c.msgs, { id: `r-${Date.now()}`, from: 'them', sender: 'Lumen', text: replyText, time: nowHm() }],
                    unread: activeApp === 'messenger' ? 0 : c.unread + 1,
                  }
                : c,
            ),
          );
          if (activeApp !== 'messenger') {
            pushNotification('LinuChat · Lumen', replyText, 'messenger');
          }
        }, 650);
      }
    },
    [activeApp, pushNotification, settings.lang],
  );

  const markChatRead = useCallback((chatId: string) => {
    setChats((prev) => prev.map((c) => (c.id === chatId ? { ...c, unread: 0 } : c)));
  }, []);

  const togglePinChat = useCallback((chatId: string) => {
    setChats((prev) => prev.map((c) => (c.id === chatId ? { ...c, pinned: !c.pinned } : c)));
  }, []);

  const deleteChat = useCallback((chatId: string) => {
    if (chatId === 'saved') return;
    setChats((prev) => prev.filter((c) => c.id !== chatId));
  }, []);

  // Calc history
  const addCalcHistory = useCallback((expr: string, result: string) => {
    setCalcHistory((prev) => [{ expr, result, time: Date.now() }, ...prev].slice(0, 30));
  }, []);
  const clearCalcHistory = useCallback(() => setCalcHistory([]), []);

  // Luna messages
  const clearLunaMessages = useCallback(() => {
    setLunaMessages([]);
    lsDel('lm4_luna_msgs');
  }, []);

  const executeLunaAction = useCallback(
    (action: LunaActionPayload): string | null => {
      switch (action.type) {
        case 'open_app': {
          const validApps: AppId[] = ['luna', 'messenger', 'settings', 'store', 'terminal', 'calc', 'notes', 'files', 'clock', 'monitor'];
          if (action.app && validApps.includes(action.app as AppId)) {
            openApp(action.app as AppId);
            return settings.lang === 'en'
              ? `Opened ${APP_MAP[action.app as AppId].name.en}`
              : `Открыто: ${APP_MAP[action.app as AppId].name.ru}`;
          }
          return null;
        }
        case 'set_wallpaper': {
          const valid: WallpaperId[] = ['aurora_peaks', 'midnight_dune', 'indigo', 'ocean', 'ember', 'forest'];
          if (action.wallpaper && valid.includes(action.wallpaper as WallpaperId)) {
            updateSettings({ wallpaper: action.wallpaper as WallpaperId });
            return settings.lang === 'en' ? `Wallpaper updated` : `Обои обновлены`;
          }
          return null;
        }
        case 'set_theme': {
          if (action.theme === 'dark' || action.theme === 'light') {
            updateSettings({ theme: action.theme });
            return settings.lang === 'en'
              ? `Theme: ${action.theme}`
              : `Тема: ${action.theme === 'dark' ? 'тёмная' : 'светлая'}`;
          }
          return null;
        }
        case 'set_brightness': {
          if (typeof action.value === 'number') {
            setBrightness(action.value);
            return settings.lang === 'en' ? `Brightness: ${action.value}%` : `Яркость: ${action.value}%`;
          }
          return null;
        }
        case 'toggle_tile': {
          if (action.tile && ['wifi', 'bt', 'sound', 'torch', 'aero', 'dnd'].includes(action.tile)) {
            const val = typeof action.value === 'boolean' ? action.value : !shade[action.tile];
            setShadeTileValue(action.tile, val);
            return `${TEXT[settings.lang][action.tile]}: ${val ? 'ON' : 'OFF'}`;
          }
          return null;
        }
        case 'create_note': {
          if (action.title || action.content) {
            const created = addNote(action.title || 'Luna AI', action.content || '', 'Luna AI');
            pushNotification(TEXT[settings.lang].notes, created.title, 'notes');
            return settings.lang === 'en' ? `Saved note: ${created.title}` : `Создана заметка: ${created.title}`;
          }
          return null;
        }
        case 'set_city': {
          if (action.city) {
            void refreshWeather(action.city);
            return settings.lang === 'en' ? `City set: ${action.city}` : `Город: ${action.city}`;
          }
          return null;
        }
        case 'send_chat': {
          if (action.text) {
            const target = chats.some((c) => c.id === action.chatId) ? (action.chatId as string) : 'saved';
            sendChatMessage(target, action.text);
            return settings.lang === 'en' ? `Message sent in LinuChat` : `Сообщение отправлено в LinuChat`;
          }
          return null;
        }
        default:
          return null;
      }
    },
    [addNote, chats, openApp, pushNotification, refreshWeather, sendChatMessage, setBrightness, setShadeTileValue, settings.lang, shade, updateSettings],
  );

  // Backup export / import / reset
  const exportBackup = useCallback(() => {
    const payload = {
      version: '4.0',
      exportedAt: new Date().toISOString(),
      settings,
      notes,
      chats,
      vfs,
      calcHistory,
      lunaMessages: lunaMessages.filter((m) => !m.streaming),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `linux-mobile-os-4-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushNotification(TEXT[settings.lang].backupTitle, TEXT[settings.lang].exportJson, 'settings');
  }, [calcHistory, chats, lunaMessages, notes, pushNotification, settings, vfs]);

  const importBackup = useCallback(async (file: File): Promise<boolean> => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        settings?: Partial<OsSettings>;
        notes?: NoteItem[];
        chats?: ChatThread[];
        vfs?: VfsMap;
        calcHistory?: CalcHistoryItem[];
        lunaMessages?: LunaMessage[];
      };
      if (parsed.settings) setSettings((prev) => ({ ...prev, ...parsed.settings }));
      if (Array.isArray(parsed.notes)) setNotes(parsed.notes);
      if (Array.isArray(parsed.chats)) setChats(parsed.chats);
      if (parsed.vfs && typeof parsed.vfs === 'object') setVfs(parsed.vfs);
      if (Array.isArray(parsed.calcHistory)) setCalcHistory(parsed.calcHistory);
      if (Array.isArray(parsed.lunaMessages)) setLunaMessages(parsed.lunaMessages);
      pushNotification(TEXT[settings.lang].backupTitle, TEXT[settings.lang].settingsSaved, 'settings');
      return true;
    } catch {
      return false;
    }
  }, [pushNotification, settings.lang]);

  const resetAllData = useCallback(async () => {
    ['lm4_settings', 'lm4_shade', 'lm4_brightness', 'lm4_notifications', 'lm4_weather', 'lm4_news_cache', 'lm4_notes', 'lm4_vfs', 'lm4_chats', 'lm4_calc_hist', 'lm4_luna_msgs'].forEach(lsDel);
    await idbDel('custom_wallpaper');
    setCustomWallpaperUrl(null);
    setSettings(DEFAULT_SETTINGS);
    setShade({ wifi: true, bt: true, sound: true, torch: false, aero: false, dnd: false });
    setBrightnessState(100);
    setNotes(DEFAULT_NOTES);
    setVfs(syncNotesToVfs(createInitialVfs(), DEFAULT_NOTES));
    setChats(DEFAULT_CHATS);
    setCalcHistory([]);
    setLunaMessages([]);
    setOpenTabs([]);
    setActiveApp(null);
    setNotifications([]);
    setLocked(true);
    setBooting(true);
  }, []);

  const value = useMemo<OsContextValue>(
    () => ({
      settings,
      t,
      updateSettings,
      booting,
      finishBoot,
      rebootOs,
      locked,
      unlockOs,
      lockOs,
      shadeOpen,
      setShadeOpen,
      shade,
      toggleShadeTile,
      setShadeTileValue,
      brightness,
      setBrightness,
      pageIndex,
      setPageIndex,
      pagerScrollSignal,
      navigateToPage,
      openTabs,
      activeApp,
      recentsOpen,
      setRecentsOpen,
      openApp,
      lunaLaunching,
      launchLuna,
      pendingLunaPrompt,
      consumePendingLunaPrompt,
      minimizeApp,
      closeTab,
      closeAllTabs,
      goHome,
      goBack,
      installApp,
      uninstallApp,
      customWallpaperUrl,
      saveCustomWallpaper,
      removeCustomWallpaper,
      battery,
      notifications,
      toast,
      dismissToast,
      pushNotification,
      dismissNotification,
      clearNotifications,
      weather,
      weatherLoading,
      refreshWeather,
      newsByCat,
      newsCat,
      setNewsCat,
      newsStatus,
      refreshNews,
      notes,
      addNote,
      updateNote,
      deleteNote,
      vfs,
      setVfs,
      cwd,
      setCwd,
      chats,
      addChat,
      sendChatMessage,
      markChatRead,
      togglePinChat,
      deleteChat,
      calcHistory,
      addCalcHistory,
      clearCalcHistory,
      lunaMessages,
      setLunaMessages,
      clearLunaMessages,
      executeLunaAction,
      exportBackup,
      importBackup,
      resetAllData,
    }),
    [
      activeApp,
      addCalcHistory,
      addChat,
      addNote,
      battery,
      booting,
      brightness,
      calcHistory,
      chats,
      clearCalcHistory,
      clearLunaMessages,
      clearNotifications,
      closeAllTabs,
      closeTab,
      consumePendingLunaPrompt,
      customWallpaperUrl,
      cwd,
      deleteChat,
      deleteNote,
      dismissNotification,
      dismissToast,
      executeLunaAction,
      exportBackup,
      finishBoot,
      goBack,
      goHome,
      importBackup,
      installApp,
      launchLuna,
      locked,
      lockOs,
      lunaLaunching,
      lunaMessages,
      markChatRead,
      minimizeApp,
      navigateToPage,
      newsByCat,
      newsCat,
      newsStatus,
      notes,
      notifications,
      openApp,
      openTabs,
      pageIndex,
      pagerScrollSignal,
      pendingLunaPrompt,
      pushNotification,
      rebootOs,
      recentsOpen,
      refreshNews,
      refreshWeather,
      removeCustomWallpaper,
      resetAllData,
      saveCustomWallpaper,
      sendChatMessage,
      setBrightness,
      setNewsCat,
      setShadeTileValue,
      settings,
      shade,
      shadeOpen,
      t,
      toast,
      togglePinChat,
      toggleShadeTile,
      uninstallApp,
      unlockOs,
      updateNote,
      updateSettings,
      vfs,
      weather,
      weatherLoading,
    ],
  );

  return <OsContext.Provider value={value}>{children}</OsContext.Provider>;
};

export function useOs(): OsContextValue {
  const ctx = useContext(OsContext);
  if (!ctx) throw new Error('useOs must be used inside OsProvider');
  return ctx;
}
