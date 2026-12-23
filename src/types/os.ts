export type Lang = 'ru' | 'en';
export type ThemeMode = 'dark' | 'light';
export type IconMode = 'colorful' | 'themed' | 'dark' | 'light';
export type IconShape = 'squircle' | 'circle' | 'rounded' | 'leaf';
export type NavStyle = 'buttons' | 'gestures';
export type ClockSize = 'standard' | 'tall' | 'wide';
export type ClockStyle = 'classic' | 'neon' | 'gradient' | 'outline' | 'minimal' | 'terminal';
export type ClockFont = 'sans' | 'serif' | 'mono' | 'display';

export type AppId =
  | 'luna'
  | 'messenger'
  | 'settings'
  | 'store'
  | 'terminal'
  | 'calc'
  | 'notes'
  | 'files'
  | 'clock'
  | 'monitor';

export type WallpaperId =
  | 'aurora_peaks'
  | 'midnight_dune'
  | 'indigo'
  | 'ocean'
  | 'ember'
  | 'forest'
  | 'custom';

export type ShadeTileId = 'wifi' | 'bt' | 'sound' | 'torch' | 'aero' | 'dnd';

export interface ShadeState {
  wifi: boolean;
  bt: boolean;
  sound: boolean;
  torch: boolean;
  aero: boolean;
  dnd: boolean;
}

export interface OsNotification {
  id: string;
  title: string;
  body: string;
  appId: AppId | 'system';
  time: number;
  read: boolean;
}

export interface WeatherData {
  city: string;
  country?: string;
  temp: number;
  humidity: number;
  wind: number;
  code: number;
  updatedAt: number;
  offline?: boolean;
}

export interface NewsArticle {
  title: string;
  description: string;
  link: string;
  pubDate: string;
  source: string;
}

export type NewsCategory = 'main' | 'tech' | 'world';

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  tag: string;
  updatedAt: number;
}

export interface ChatMessage {
  id: string;
  from: 'me' | 'them';
  text: string;
  time: string;
  sender?: string;
}

export interface ChatThread {
  id: string;
  name: string;
  avatar: string;
  color: string;
  unread: number;
  pinned?: boolean;
  subtitle?: string;
  msgs: ChatMessage[];
}

export interface LunaMessage {
  id: string;
  role: 'user' | 'assistant' | 'note';
  text: string;
  time: number;
  streaming?: boolean;
  actionSummary?: string;
}

export interface VfsNode {
  type: 'dir' | 'file';
  content?: string;
  updatedAt: number;
}

export type VfsMap = Record<string, VfsNode>;

export interface CalcHistoryItem {
  expr: string;
  result: string;
  time: number;
}

export type AiProvider = 'openrouter' | 'gemini';

export interface OsSettings {
  lang: Lang;
  theme: ThemeMode;
  accent: string;
  blur: number;
  iconMode: IconMode;
  iconShape: IconShape;
  navStyle: NavStyle;
  wallpaper: WallpaperId;
  clockSize: ClockSize;
  clockStyle: ClockStyle;
  clockFont: ClockFont;
  clockSeconds: boolean;
  clockColon: boolean;
  showFab: boolean;
  pinEnabled: boolean;
  pinCode: string;
  userName: string;
  city: string;
  installedApps: AppId[];
  aiProvider: AiProvider;
  aiApiKey: string;
  aiBaseUrl: string;
  aiModel: string;
  geminiApiKey: string;
  geminiModel: string;
}
