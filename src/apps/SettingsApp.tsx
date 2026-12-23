import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  Loader2,
  RotateCcw,
  Sparkles,
  Upload,
  Zap,
} from 'lucide-react';
import { useOs } from '../context/OsContext';
import { ACCENT_COLORS, APP_MAP, WALLPAPER_PRESETS } from '../lib/apps';
import { AppWindow } from '../components/AppWindow';
import {
  DEFAULT_GEMINI_MODEL,
  DEFAULT_OPENROUTER_MODEL,
  DEFAULT_OPENROUTER_URL,
  getProviderLabel,
  LunaApiResult,
  requestLunaApi,
} from '../lib/lunaApi';
import { AiProvider, IconMode, IconShape, NavStyle } from '../types/os';

export const SettingsApp: React.FC = () => {
  const {
    settings,
    updateSettings,
    customWallpaperUrl,
    saveCustomWallpaper,
    removeCustomWallpaper,
    refreshWeather,
    exportBackup,
    importBackup,
    rebootOs,
    resetAllData,
    pushNotification,
    t,
  } = useOs();

  const [cityDraft, setCityDraft] = useState(settings.city);
  const [nameDraft, setNameDraft] = useState(settings.userName);

  const [orKeyDraft, setOrKeyDraft] = useState(settings.aiApiKey);
  const [orUrlDraft, setOrUrlDraft] = useState(settings.aiBaseUrl);
  const [orModelDraft, setOrModelDraft] = useState(settings.aiModel);
  const [gemKeyDraft, setGemKeyDraft] = useState(settings.geminiApiKey);
  const [gemModelDraft, setGemModelDraft] = useState(settings.geminiModel);

  const [showOrKey, setShowOrKey] = useState(false);
  const [showGemKey, setShowGemKey] = useState(false);
  const [testingApi, setTestingApi] = useState(false);
  const [apiTestResult, setApiTestResult] = useState<LunaApiResult | null>(null);

  const [downloadingHtml, setDownloadingHtml] = useState(false);
  const [copyingHtml, setCopyingHtml] = useState(false);
  const [copiedHtml, setCopiedHtml] = useState(false);
  const wpInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const activeProvider: AiProvider = settings.aiProvider === 'gemini' ? 'gemini' : 'openrouter';

  useEffect(() => {
    setOrKeyDraft(settings.aiApiKey);
    setOrUrlDraft(settings.aiBaseUrl);
    setOrModelDraft(settings.aiModel);
    setGemKeyDraft(settings.geminiApiKey);
    setGemModelDraft(settings.geminiModel);
  }, [
    settings.aiApiKey,
    settings.aiBaseUrl,
    settings.aiModel,
    settings.geminiApiKey,
    settings.geminiModel,
  ]);

  const handleSelectProvider = (provider: AiProvider) => {
    if (provider === activeProvider) return;
    updateSettings({ aiProvider: provider });
    setApiTestResult(null);
  };

  const handleSaveAiConfig = () => {
    if (activeProvider === 'gemini') {
      const cleanKey = gemKeyDraft.trim();
      const cleanModel = gemModelDraft.trim() || DEFAULT_GEMINI_MODEL;
      updateSettings({
        aiProvider: 'gemini',
        geminiApiKey: cleanKey,
        geminiModel: cleanModel,
      });
      setGemKeyDraft(cleanKey);
      setGemModelDraft(cleanModel);
    } else {
      const cleanKey = orKeyDraft.trim();
      const cleanUrl = orUrlDraft.trim() || DEFAULT_OPENROUTER_URL;
      const cleanModel = orModelDraft.trim() || DEFAULT_OPENROUTER_MODEL;
      updateSettings({
        aiProvider: 'openrouter',
        aiApiKey: cleanKey,
        aiBaseUrl: cleanUrl,
        aiModel: cleanModel,
      });
      setOrKeyDraft(cleanKey);
      setOrUrlDraft(cleanUrl);
      setOrModelDraft(cleanModel);
    }
    pushNotification(t.lunaApiTitle, t.settingsSaved, 'settings');
  };

  const handleTestApi = async () => {
    if (testingApi) return;
    setTestingApi(true);
    setApiTestResult(null);

    try {
      const result = await requestLunaApi({
        config:
          activeProvider === 'gemini'
            ? {
                provider: 'gemini',
                apiKey: gemKeyDraft.trim(),
                model: gemModelDraft.trim() || DEFAULT_GEMINI_MODEL,
              }
            : {
                provider: 'openrouter',
                apiKey: orKeyDraft.trim(),
                baseUrl: orUrlDraft.trim() || DEFAULT_OPENROUTER_URL,
                model: orModelDraft.trim() || DEFAULT_OPENROUTER_MODEL,
              },
        prompt: settings.lang === 'en' ? 'Reply with one word: OK' : 'Ответь одним словом: OK',
        lang: settings.lang,
        timeoutMs: 20_000,
      });
      setApiTestResult(result);
    } finally {
      setTestingApi(false);
    }
  };

  const activeDraftKey = activeProvider === 'gemini' ? gemKeyDraft.trim() : orKeyDraft.trim();
  const activeSavedKey = activeProvider === 'gemini' ? settings.geminiApiKey.trim() : settings.aiApiKey.trim();
  const lastTestForActive =
    apiTestResult && apiTestResult.provider === activeProvider ? apiTestResult : null;
  const isProviderOnline =
    (activeSavedKey.length > 0 || (lastTestForActive?.ok ?? false)) &&
    activeDraftKey.length > 0 &&
    lastTestForActive?.ok !== false;
  const headerStatusText = isProviderOnline
    ? activeProvider === 'gemini'
      ? t.lunaStatusGemini
      : t.lunaStatusOpenRouter
    : t.lunaStatusOffline;

  const handleDownloadHtml = async () => {
    if (downloadingHtml) return;
    setDownloadingHtml(true);
    try {
      const res = await fetch('/api/download/html');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'linux-mobile-os-4.0.html';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      pushNotification(t.backupTitle, 'linux-mobile-os-4.0.html', 'settings');
    } catch {
      pushNotification(t.backupTitle, t.htmlError, 'settings');
    } finally {
      setDownloadingHtml(false);
    }
  };

  const handleCopyHtml = async () => {
    if (copyingHtml) return;
    setCopyingHtml(true);
    try {
      const res = await fetch('/api/download/html');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(html);
      } else {
        const ta = document.createElement('textarea');
        ta.value = html;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedHtml(true);
      pushNotification(t.backupTitle, t.copiedHtml, 'settings');
      window.setTimeout(() => setCopiedHtml(false), 2000);
    } catch {
      pushNotification(t.backupTitle, t.htmlError, 'settings');
    } finally {
      setCopyingHtml(false);
    }
  };

  const curPreset = WALLPAPER_PRESETS.find((w) => w.id === settings.wallpaper);
  const previewBg =
    settings.wallpaper === 'custom' && customWallpaperUrl
      ? { backgroundImage: `url("${customWallpaperUrl}")`, backgroundSize: 'cover', backgroundPosition: 'center' }
      : curPreset?.imageUrl
        ? { backgroundImage: `url("${curPreset.imageUrl}")`, backgroundSize: 'cover', backgroundPosition: 'center' }
        : { background: curPreset?.previewBg || '#091224' };

  return (
    <AppWindow
      appId="settings"
      title={APP_MAP.settings.name[settings.lang]}
      subtitle="Linux Mobile OS 4.0"
    >
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        <input
          ref={wpInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void saveCustomWallpaper(f);
            e.target.value = '';
          }}
        />
        <input
          ref={backupInputRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) await importBackup(f);
            e.target.value = '';
          }}
        />

        {/* Profile & OS info */}
        <section
          className="rounded-3xl p-4 space-y-3"
          style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
        >
          <div>
            <div className="font-display text-lg font-bold">Linux Mobile OS 4.0</div>
            <div className="text-xs mt-0.5" style={{ color: 'var(--os-muted)' }}>
              WebShell 4.0 · IndexedDB · Luna AI 2.0 · Open-Meteo
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-xs" style={{ color: 'var(--os-muted)' }}>{t.userNameLabel}</span>
              <input
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onBlur={() => updateSettings({ userName: nameDraft.trim() })}
                className="w-full h-10 px-3 rounded-xl text-sm outline-none"
                style={{ background: 'var(--os-input)', border: '1px solid var(--os-border)', color: 'var(--os-text)' }}
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs" style={{ color: 'var(--os-muted)' }}>{t.cityLabel}</span>
              <div className="flex gap-1.5">
                <input
                  value={cityDraft}
                  onChange={(e) => setCityDraft(e.target.value)}
                  className="flex-1 h-10 px-3 rounded-xl text-sm outline-none"
                  style={{ background: 'var(--os-input)', border: '1px solid var(--os-border)', color: 'var(--os-text)' }}
                />
                <button
                  type="button"
                  onClick={() => {
                    void refreshWeather(cityDraft);
                    pushNotification(t.cityLabel, cityDraft, 'settings');
                  }}
                  className="h-10 px-3 rounded-xl text-xs font-bold cursor-pointer shrink-0"
                  style={{ background: 'var(--accent)', color: '#04101e' }}
                >
                  {t.save}
                </button>
              </div>
            </label>
          </div>
        </section>

        {/* Luna AI 2.0 (API) */}
        <section
          className="rounded-3xl p-4 space-y-3"
          style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-sm min-w-0">
              <Sparkles className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
              <span className="truncate">{t.lunaApiTitle}</span>
            </div>
            <span
              className="text-[11px] font-semibold shrink-0 flex items-center gap-1.5"
              style={{ color: isProviderOnline ? 'var(--accent)' : 'var(--os-muted)' }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ background: isProviderOnline ? 'var(--accent)' : 'var(--os-muted)' }}
              />
              {headerStatusText}
            </span>
          </div>

          {/* Provider segmented control */}
          <div
            className="grid grid-cols-2 gap-1 p-1 rounded-2xl"
            style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
            role="tablist"
            aria-label="AI provider"
          >
            {([
              ['openrouter', 'OpenRouter'],
              ['gemini', 'Gemini API'],
            ] as Array<[AiProvider, string]>).map(([id, label]) => {
              const selected = activeProvider === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => handleSelectProvider(id)}
                  className="h-9 rounded-xl text-xs font-bold transition-all cursor-pointer"
                  style={{
                    background: selected ? 'var(--accent)' : 'transparent',
                    color: selected ? '#04101e' : 'var(--os-text)',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {activeProvider === 'openrouter' ? (
            <div className="space-y-2.5">
              <label className="block space-y-1">
                <span className="text-xs" style={{ color: 'var(--os-muted)' }}>{t.lunaApiKey}</span>
                <div className="flex gap-1.5">
                  <input
                    type={showOrKey ? 'text' : 'password'}
                    value={orKeyDraft}
                    onChange={(e) => setOrKeyDraft(e.target.value)}
                    placeholder="sk-or-v1-..."
                    autoComplete="off"
                    className="flex-1 min-w-0 h-10 px-3 rounded-xl text-xs font-mono-code outline-none"
                    style={{ background: 'var(--os-input)', border: '1px solid var(--os-border)', color: 'var(--os-text)' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowOrKey((v) => !v)}
                    className="w-10 h-10 rounded-xl grid place-items-center cursor-pointer shrink-0"
                    style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
                    aria-label={showOrKey ? 'Hide OpenRouter key' : 'Show OpenRouter key'}
                  >
                    {showOrKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              <label className="block space-y-1">
                <span className="text-xs" style={{ color: 'var(--os-muted)' }}>{t.lunaApiBaseUrl}</span>
                <input
                  type="url"
                  value={orUrlDraft}
                  onChange={(e) => setOrUrlDraft(e.target.value)}
                  placeholder={DEFAULT_OPENROUTER_URL}
                  spellCheck={false}
                  autoCapitalize="none"
                  autoCorrect="off"
                  className="w-full h-10 px-3 rounded-xl text-[11px] leading-tight font-mono-code outline-none"
                  style={{ background: 'var(--os-input)', border: '1px solid var(--os-border)', color: 'var(--os-text)' }}
                />
                <div
                  className="text-[10px] font-mono-code break-all leading-snug px-1"
                  style={{ color: 'var(--os-muted)' }}
                >
                  {orUrlDraft.trim() || DEFAULT_OPENROUTER_URL}
                </div>
              </label>

              <label className="block space-y-1">
                <span className="text-xs" style={{ color: 'var(--os-muted)' }}>{t.lunaApiModel}</span>
                <input
                  type="text"
                  value={orModelDraft}
                  onChange={(e) => setOrModelDraft(e.target.value)}
                  placeholder={DEFAULT_OPENROUTER_MODEL}
                  spellCheck={false}
                  autoCapitalize="none"
                  className="w-full h-10 px-3 rounded-xl text-xs font-mono-code outline-none"
                  style={{ background: 'var(--os-input)', border: '1px solid var(--os-border)', color: 'var(--os-text)' }}
                />
              </label>
            </div>
          ) : (
            <div className="space-y-2.5">
              <label className="block space-y-1">
                <span className="text-xs" style={{ color: 'var(--os-muted)' }}>{t.lunaApiKey}</span>
                <div className="flex gap-1.5">
                  <input
                    type={showGemKey ? 'text' : 'password'}
                    value={gemKeyDraft}
                    onChange={(e) => setGemKeyDraft(e.target.value)}
                    placeholder="AIza..."
                    autoComplete="off"
                    className="flex-1 min-w-0 h-10 px-3 rounded-xl text-xs font-mono-code outline-none"
                    style={{ background: 'var(--os-input)', border: '1px solid var(--os-border)', color: 'var(--os-text)' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowGemKey((v) => !v)}
                    className="w-10 h-10 rounded-xl grid place-items-center cursor-pointer shrink-0"
                    style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
                    aria-label={showGemKey ? 'Hide Gemini key' : 'Show Gemini key'}
                  >
                    {showGemKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              <label className="block space-y-1">
                <span className="text-xs" style={{ color: 'var(--os-muted)' }}>{t.lunaApiModel}</span>
                <input
                  type="text"
                  value={gemModelDraft}
                  onChange={(e) => setGemModelDraft(e.target.value)}
                  placeholder={DEFAULT_GEMINI_MODEL}
                  spellCheck={false}
                  autoCapitalize="none"
                  className="w-full h-10 px-3 rounded-xl text-xs font-mono-code outline-none"
                  style={{ background: 'var(--os-input)', border: '1px solid var(--os-border)', color: 'var(--os-text)' }}
                />
              </label>

              <div
                className="text-[10px] font-mono-code break-all leading-snug px-1"
                style={{ color: 'var(--os-muted)' }}
              >
                {`https://generativelanguage.googleapis.com/v1beta/models/${(gemModelDraft.trim() || DEFAULT_GEMINI_MODEL)}:generateContent`}
              </div>
            </div>
          )}

          <p className="text-[11px] leading-snug" style={{ color: 'var(--os-muted)' }}>
            {t.lunaApiHint}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSaveAiConfig}
              className="flex-1 h-10 px-4 rounded-xl text-xs font-bold cursor-pointer transition-transform active:scale-[0.98]"
              style={{ background: 'var(--accent)', color: '#04101e' }}
            >
              {t.save}
            </button>
            <button
              type="button"
              onClick={() => void handleTestApi()}
              disabled={testingApi}
              className="flex-1 h-10 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-transform active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
            >
              {testingApi ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>{t.lunaApiTesting}</span>
                </>
              ) : (
                <>
                  <Zap className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                  <span>{t.lunaApiTest}</span>
                </>
              )}
            </button>
          </div>

          {lastTestForActive && (
            <div
              className={`rounded-2xl p-3 text-xs space-y-1 border ${
                lastTestForActive.ok
                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-emerald-200'
                  : 'bg-rose-500/10 border-rose-500/35 text-rose-700 dark:text-rose-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-semibold">
                <span className="flex items-center gap-1.5 min-w-0">
                  {lastTestForActive.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0" />
                  )}
                  <span className="truncate">
                    {lastTestForActive.ok
                      ? `${getProviderLabel(lastTestForActive.provider)} · ${lastTestForActive.model}`
                      : getProviderLabel(lastTestForActive.provider)}
                  </span>
                </span>
                <span className="font-mono-code text-[11px] shrink-0 opacity-90">
                  {lastTestForActive.ok
                    ? `OK · ${lastTestForActive.latencyMs} ${settings.lang === 'en' ? 'ms' : 'мс'}`
                    : settings.lang === 'en'
                      ? 'Error'
                      : 'Ошибка'}
                </span>
              </div>
              <div className="text-[11px] leading-snug break-words opacity-90 pl-5">
                {lastTestForActive.ok
                  ? lastTestForActive.text
                  : lastTestForActive.errorMessage}
              </div>
            </div>
          )}
        </section>

        {/* Wallpapers */}
        <section
          className="rounded-3xl p-4 space-y-3"
          style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
        >
          <div className="font-semibold text-sm">{t.wallpaper}</div>
          <div className="h-28 rounded-2xl overflow-hidden border border-white/15 relative" style={previewBg}>
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent flex items-end p-3">
              <span className="text-xs font-semibold text-white">
                {settings.wallpaper === 'custom'
                  ? t.customPhoto
                  : curPreset?.label[settings.lang]}
              </span>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => wpInputRef.current?.click()}
              className="flex-1 h-11 rounded-xl text-xs font-bold cursor-pointer"
              style={{ background: 'var(--accent)', color: '#04101e' }}
            >
              {t.uploadPhoto}
            </button>
            {customWallpaperUrl && (
              <button
                type="button"
                onClick={() => void removeCustomWallpaper()}
                className="flex-1 h-11 rounded-xl text-xs font-bold cursor-pointer"
                style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
              >
                {t.removePhoto}
              </button>
            )}
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {customWallpaperUrl && (
              <button
                type="button"
                onClick={() => updateSettings({ wallpaper: 'custom' })}
                className="px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  background: settings.wallpaper === 'custom' ? 'var(--accent)' : 'var(--os-chip)',
                  color: settings.wallpaper === 'custom' ? '#04101e' : 'var(--os-text)',
                }}
              >
                {t.customPhoto}
              </button>
            )}
            {WALLPAPER_PRESETS.map((wp) => (
              <button
                key={wp.id}
                type="button"
                onClick={() => updateSettings({ wallpaper: wp.id })}
                className="px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  background: settings.wallpaper === wp.id ? 'var(--accent)' : 'var(--os-chip)',
                  color: settings.wallpaper === wp.id ? '#04101e' : 'var(--os-text)',
                }}
              >
                {wp.label[settings.lang]}
              </button>
            ))}
          </div>
        </section>

        {/* Icons & Accent */}
        <section
          className="rounded-3xl p-4 space-y-3"
          style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
        >
          <div className="font-semibold text-sm">{t.icons}</div>
          <div>
            <div className="text-xs mb-1.5" style={{ color: 'var(--os-muted)' }}>{t.iconMode}</div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {([
                ['colorful', t.modeColorful],
                ['themed', t.modeThemed],
                ['dark', t.modeDark],
                ['light', t.modeLight],
              ] as Array<[IconMode, string]>).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => updateSettings({ iconMode: mode })}
                  className="px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    background: settings.iconMode === mode ? 'var(--accent)' : 'var(--os-chip)',
                    color: settings.iconMode === mode ? '#04101e' : 'var(--os-text)',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs mb-1.5" style={{ color: 'var(--os-muted)' }}>{t.iconShape}</div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {([
                ['squircle', t.shapeSquircle],
                ['circle', t.shapeCircle],
                ['rounded', t.shapeRounded],
                ['leaf', t.shapeLeaf],
              ] as Array<[IconShape, string]>).map(([shape, label]) => (
                <button
                  key={shape}
                  type="button"
                  onClick={() => updateSettings({ iconShape: shape })}
                  className="px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    background: settings.iconShape === shape ? 'var(--accent)' : 'var(--os-chip)',
                    color: settings.iconShape === shape ? '#04101e' : 'var(--os-text)',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs mb-1.5" style={{ color: 'var(--os-muted)' }}>{t.accent}</div>
            <div className="flex gap-2.5 py-1">
              {ACCENT_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => updateSettings({ accent: hex })}
                  className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                    settings.accent.toLowerCase() === hex.toLowerCase()
                      ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-slate-900'
                      : ''
                  }`}
                  style={{ background: hex }}
                  aria-label={hex}
                />
              ))}
            </div>
          </div>
        </section>

        {/* System Preferences */}
        <section
          className="rounded-3xl p-4 divide-y"
          style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
        >
          <div className="py-3 flex items-center justify-between gap-3" style={{ borderColor: 'var(--os-border)' }}>
            <span className="text-sm font-medium">{t.language}</span>
            <button
              type="button"
              onClick={() => updateSettings({ lang: settings.lang === 'ru' ? 'en' : 'ru' })}
              className="px-4 h-9 rounded-full text-xs font-bold cursor-pointer"
              style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
            >
              {settings.lang.toUpperCase()}
            </button>
          </div>

          <div className="py-3 flex items-center justify-between gap-3" style={{ borderColor: 'var(--os-border)' }}>
            <span className="text-sm font-medium">{t.theme}</span>
            <div className="flex gap-1 p-1 rounded-full" style={{ background: 'var(--os-chip)' }}>
              {(['dark', 'light'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => updateSettings({ theme: m })}
                  className="px-3.5 h-8 rounded-full text-xs font-semibold cursor-pointer"
                  style={{
                    background: settings.theme === m ? 'var(--accent)' : 'transparent',
                    color: settings.theme === m ? '#04101e' : 'var(--os-text)',
                  }}
                >
                  {m === 'dark' ? t.dark : t.light}
                </button>
              ))}
            </div>
          </div>

          <div className="py-3 flex items-center justify-between gap-3" style={{ borderColor: 'var(--os-border)' }}>
            <span className="text-sm font-medium">{t.navStyle}</span>
            <div className="flex gap-1 p-1 rounded-full" style={{ background: 'var(--os-chip)' }}>
              {([
                ['buttons', t.navButtons],
                ['gestures', t.navGestures],
              ] as Array<[NavStyle, string]>).map(([ns, label]) => (
                <button
                  key={ns}
                  type="button"
                  onClick={() => updateSettings({ navStyle: ns })}
                  className="px-3.5 h-8 rounded-full text-xs font-semibold cursor-pointer"
                  style={{
                    background: settings.navStyle === ns ? 'var(--accent)' : 'transparent',
                    color: settings.navStyle === ns ? '#04101e' : 'var(--os-text)',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="py-3 flex items-center justify-between gap-3" style={{ borderColor: 'var(--os-border)' }}>
            <span className="text-sm font-medium">{t.blur}</span>
            <input
              type="range"
              min={6}
              max={32}
              value={settings.blur}
              onChange={(e) => updateSettings({ blur: Number(e.target.value) })}
              className="w-32 accent-sky-400 cursor-pointer"
            />
          </div>

          <div className="py-3 flex items-center justify-between gap-3" style={{ borderColor: 'var(--os-border)' }}>
            <span className="text-sm font-medium">{t.showFab}</span>
            <button
              type="button"
              onClick={() => updateSettings({ showFab: !settings.showFab })}
              className="w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer"
              style={{ background: settings.showFab ? 'var(--accent)' : 'rgba(100,116,139,0.55)' }}
              aria-label={t.showFab}
            >
              <div
                className={`w-6 h-6 rounded-full bg-white transition-transform ${
                  settings.showFab ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="py-3 flex items-center justify-between gap-3" style={{ borderColor: 'var(--os-border)' }}>
            <div>
              <div className="text-sm font-medium">{t.security}</div>
              <div className="text-xs" style={{ color: 'var(--os-muted)' }}>
                {t.pinCodeLabel}: {settings.pinCode}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {settings.pinEnabled && (
                <input
                  value={settings.pinCode}
                  maxLength={4}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                    if (digits.length === 4) updateSettings({ pinCode: digits });
                  }}
                  placeholder="1234"
                  className="w-16 h-9 px-2 rounded-xl text-center font-mono-code text-xs outline-none"
                  style={{ background: 'var(--os-input)', border: '1px solid var(--os-border)', color: 'var(--os-text)' }}
                />
              )}
              <button
                type="button"
                onClick={() => updateSettings({ pinEnabled: !settings.pinEnabled })}
                className="w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer"
                style={{ background: settings.pinEnabled ? 'var(--accent)' : 'rgba(100,116,139,0.55)' }}
                aria-label={t.security}
              >
                <div
                  className={`w-6 h-6 rounded-full bg-white transition-transform ${
                    settings.pinEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </section>

        {/* Backup & Export */}
        <section
          className="rounded-3xl p-4 space-y-3"
          style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
        >
          <div className="font-semibold text-sm">{t.backupTitle}</div>
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={() => void handleDownloadHtml()}
              disabled={downloadingHtml}
              className="flex-1 h-11 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.98] disabled:opacity-60"
              style={{ background: 'var(--accent)', color: '#04101e' }}
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>{downloadingHtml ? t.downloadingHtml : t.downloadHtml}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopyHtml()}
              disabled={copyingHtml}
              className="flex-1 h-11 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.98] disabled:opacity-60"
              style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
            >
              {copiedHtml ? (
                <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
              ) : (
                <Copy className="w-4 h-4 shrink-0" />
              )}
              <span>{copiedHtml ? t.copiedHtml : copyingHtml ? t.downloadingHtml : t.copyHtml}</span>
            </button>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={exportBackup}
              className="flex-1 h-11 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
            >
              <Download className="w-4 h-4" />
              {t.exportJson}
            </button>
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="flex-1 h-11 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
            >
              <Upload className="w-4 h-4" />
              {t.importJson}
            </button>
          </div>
        </section>

        <div className="flex gap-2 pb-4">
          <button
            type="button"
            onClick={rebootOs}
            className="flex-1 h-12 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
            style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
          >
            <RotateCcw className="w-4 h-4" />
            {t.reboot}
          </button>
          <button
            type="button"
            onClick={() => void resetAllData()}
            className="flex-1 h-12 rounded-2xl text-sm font-bold bg-rose-500 text-white cursor-pointer"
          >
            {t.resetAll}
          </button>
        </div>
      </div>
    </AppWindow>
  );
};
