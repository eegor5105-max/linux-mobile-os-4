import { AppId, Lang, WallpaperId } from '../types/os';

export interface AppDefinition {
  id: AppId;
  name: Record<Lang, string>;
  desc: Record<Lang, string>;
  searchKeywords: string;
  core?: boolean;
  sizeMb: string;
  gradient: string;
  lightBg: string;
}

export const APP_CATALOG: AppDefinition[] = [
  {
    id: 'luna',
    name: { ru: 'Luna AI 2.0', en: 'Luna AI 2.0' },
    desc: {
      ru: 'Гибридный ассистент: API-режим и офлайн-ядро Lumen',
      en: 'Hybrid assistant: direct API and offline Lumen core',
    },
    searchKeywords: 'luna ai lumen ии ассистент gemini',
    core: true,
    sizeMb: '18 MB',
    gradient: 'linear-gradient(135deg, #4f46e5, #0ea5e9, #8b5cf6)',
    lightBg: '#e0f2fe',
  },
  {
    id: 'messenger',
    name: { ru: 'LinuChat', en: 'LinuChat' },
    desc: {
      ru: 'Мессенджер с каналами, новыми чатами и @lumen',
      en: 'Messenger with channels, new chats, and @lumen',
    },
    searchKeywords: 'linuchat чат мессенджер сообщения chat messages',
    core: true,
    sizeMb: '24 MB',
    gradient: 'linear-gradient(135deg, #0284c7, #2563eb)',
    lightBg: '#dbeafe',
  },
  {
    id: 'notes',
    name: { ru: 'Заметки', en: 'Notes' },
    desc: {
      ru: 'Список заметок, теги и синхронизация с /home/user/notes',
      en: 'Notes list, tags, synced with /home/user/notes',
    },
    searchKeywords: 'заметки текст markdown notes docs',
    core: true,
    sizeMb: '8 MB',
    gradient: 'linear-gradient(135deg, #d97706, #eab308)',
    lightBg: '#fef3c7',
  },
  {
    id: 'terminal',
    name: { ru: 'Терминал', en: 'Terminal' },
    desc: {
      ru: 'Консоль WebShell 4.0 с общей виртуальной ФС',
      en: 'WebShell 4.0 console with shared virtual filesystem',
    },
    searchKeywords: 'терминал консоль bash shell terminal cli',
    core: true,
    sizeMb: '6 MB',
    gradient: 'linear-gradient(135deg, #0f172a, #334155)',
    lightBg: '#e2e8f0',
  },
  {
    id: 'calc',
    name: { ru: 'Калькулятор', en: 'Calculator' },
    desc: {
      ru: 'Безопасный парсер выражений и история расчётов',
      en: 'Safe expression parser with calculation history',
    },
    searchKeywords: 'калькулятор счет математика calculator math',
    core: true,
    sizeMb: '4 MB',
    gradient: 'linear-gradient(135deg, #ea580c, #f97316)',
    lightBg: '#ffedd5',
  },
  {
    id: 'settings',
    name: { ru: 'Настройки', en: 'Settings' },
    desc: {
      ru: 'Темы, обои, иконки, PIN-код, бэкап и система',
      en: 'Themes, wallpapers, icons, PIN lock, backup, system',
    },
    searchKeywords: 'настройки система обои тема settings config',
    core: true,
    sizeMb: '12 MB',
    gradient: 'linear-gradient(135deg, #475569, #334155)',
    lightBg: '#f1f5f9',
  },
  {
    id: 'store',
    name: { ru: 'LinuStore', en: 'LinuStore' },
    desc: {
      ru: 'Установка и удаление приложений экосистемы OS 4.0',
      en: 'Install and uninstall OS 4.0 ecosystem apps',
    },
    searchKeywords: 'linustore магазин приложения store apps',
    core: true,
    sizeMb: '10 MB',
    gradient: 'linear-gradient(135deg, #059669, #0891b2)',
    lightBg: '#d1fae5',
  },
  {
    id: 'files',
    name: { ru: 'Файлы', en: 'Files' },
    desc: {
      ru: 'Файловый менеджер для виртуальной ФС с редактором',
      en: 'File manager for the virtual filesystem with editor',
    },
    searchKeywords: 'файлы менеджер папки files explorer vfs',
    core: false,
    sizeMb: '14 MB',
    gradient: 'linear-gradient(135deg, #0d9488, #0284c7)',
    lightBg: '#ccfbf1',
  },
  {
    id: 'clock',
    name: { ru: 'Часы', en: 'Clock' },
    desc: {
      ru: 'Секундомер, таймер с уведомлением и мировое время',
      en: 'Stopwatch, timer with alerts, and world clock',
    },
    searchKeywords: 'часы таймер секундомер будильник clock timer',
    core: false,
    sizeMb: '7 MB',
    gradient: 'linear-gradient(135deg, #6366f1, #4338ca)',
    lightBg: '#e0e7ff',
  },
  {
    id: 'monitor',
    name: { ru: 'Монитор', en: 'System' },
    desc: {
      ru: 'Загрузка ресурсов, хранилище IndexedDB и процессы',
      en: 'Resource monitor, IndexedDB storage, and open tasks',
    },
    searchKeywords: 'монитор система htop память cpu monitor system',
    core: false,
    sizeMb: '5 MB',
    gradient: 'linear-gradient(135deg, #16a34a, #15803d)',
    lightBg: '#dcfce7',
  },
];

export const APP_MAP = Object.fromEntries(APP_CATALOG.map((a) => [a.id, a])) as Record<AppId, AppDefinition>;

export const DEFAULT_INSTALLED_APPS: AppId[] = [
  'luna',
  'messenger',
  'notes',
  'terminal',
  'calc',
  'settings',
  'store',
  'files',
];

export interface WallpaperPreset {
  id: Exclude<WallpaperId, 'custom'>;
  label: Record<Lang, string>;
  imageUrl?: string;
  cssClass?: string;
  previewBg: string;
}

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'aurora_peaks',
    label: { ru: 'Аврора', en: 'Aurora Glass' },
    imageUrl: '/src/assets/images/wallpaper_aurora_peaks_1797967369787.jpg',
    previewBg: '#091224',
  },
  {
    id: 'midnight_dune',
    label: { ru: 'Дюны', en: 'Obsidian Dune' },
    imageUrl: '/src/assets/images/wallpaper_midnight_dune_1797967370445.jpg',
    previewBg: '#1c2430',
  },
  {
    id: 'indigo',
    label: { ru: 'Индиго', en: 'Indigo' },
    cssClass: 'wp-indigo',
    previewBg: 'linear-gradient(135deg, #1e3a8a, #070d1f)',
  },
  {
    id: 'ocean',
    label: { ru: 'Океан', en: 'Ocean' },
    cssClass: 'wp-ocean',
    previewBg: 'linear-gradient(135deg, #0d9488, #04131c)',
  },
  {
    id: 'ember',
    label: { ru: 'Закат', en: 'Ember' },
    cssClass: 'wp-ember',
    previewBg: 'linear-gradient(135deg, #be185d, #ea580c)',
  },
  {
    id: 'forest',
    label: { ru: 'Хвоя', en: 'Forest' },
    cssClass: 'wp-forest',
    previewBg: 'linear-gradient(135deg, #15803d, #061412)',
  },
];

export const ACCENT_COLORS = [
  '#38bdf8',
  '#818cf8',
  '#22c55e',
  '#f97316',
  '#f43f5e',
  '#eab308',
  '#14b8a6',
];
