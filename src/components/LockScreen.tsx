import React, { useEffect, useRef, useState } from 'react';
import { Delete, Flashlight, Palette, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useOs } from '../context/OsContext';
import { ACCENT_COLORS, WALLPAPER_PRESETS } from '../lib/apps';
import { getWeatherLabel } from '../lib/i18n';
import { ClockFont, ClockSize, ClockStyle } from '../types/os';

export const LockScreen: React.FC = () => {
  const {
    locked,
    unlockOs,
    settings,
    updateSettings,
    setShadeOpen,
    shade,
    toggleShadeTile,
    weather,
    notifications,
    customWallpaperUrl,
    saveCustomWallpaper,
    t,
  } = useOs();

  const [now, setNow] = useState(() => new Date());
  const [panelOpen, setPanelOpen] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [pinOpen, setPinOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const dragStartRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (locked) {
      setDragY(0);
      setPinOpen(false);
      setPinInput('');
      setPinError(false);
    }
  }, [locked]);

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const locale = settings.lang === 'en' ? 'en-US' : 'ru-RU';
  const dateRaw = now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  const dateLabel = dateRaw.charAt(0).toUpperCase() + dateRaw.slice(1);

  const attemptUnlock = () => {
    if (settings.pinEnabled) {
      setPinOpen(true);
      setDragY(0);
    } else {
      unlockOs();
    }
  };

  const handlePinKey = (digit: string) => {
    if (pinInput.length >= 4) return;
    const next = pinInput + digit;
    setPinInput(next);
    setPinError(false);
    if (next.length === 4) {
      if (next === settings.pinCode) {
        window.setTimeout(() => unlockOs(), 120);
      } else {
        setPinError(true);
        window.setTimeout(() => {
          setPinInput('');
          setPinError(false);
        }, 550);
      }
    }
  };

  const preset = WALLPAPER_PRESETS.find((w) => w.id === settings.wallpaper);
  const bgUrl =
    settings.wallpaper === 'custom' && customWallpaperUrl
      ? customWallpaperUrl
      : preset?.imageUrl;

  const fontFamilyMap: Record<ClockFont, string> = {
    sans: 'var(--font-body)',
    serif: 'Georgia, "Times New Roman", serif',
    mono: 'var(--font-mono)',
    display: 'var(--font-display)',
  };

  const sizeClass =
    settings.clockSize === 'tall'
      ? 'text-[92px] sm:text-[116px] leading-[0.86]'
      : settings.clockSize === 'wide'
        ? 'text-[62px] sm:text-[78px] leading-none tracking-tight'
        : 'text-[76px] sm:text-[90px] leading-[0.94]';

  const clockStyleObj: React.CSSProperties = {
    fontFamily: fontFamilyMap[settings.clockFont],
  };
  if (settings.clockStyle === 'neon') {
    clockStyleObj.textShadow = '0 0 24px var(--accent), 0 0 48px var(--accent)';
  } else if (settings.clockStyle === 'terminal') {
    clockStyleObj.fontFamily = 'var(--font-mono)';
    clockStyleObj.color = 'var(--accent)';
  } else if (settings.clockStyle === 'outline') {
    clockStyleObj.color = 'transparent';
    clockStyleObj.WebkitTextStroke = '2px var(--accent)';
  } else if (settings.clockStyle === 'gradient') {
    clockStyleObj.background = 'linear-gradient(135deg, #ffffff 10%, var(--accent) 100%)';
    clockStyleObj.WebkitBackgroundClip = 'text';
    clockStyleObj.WebkitTextFillColor = 'transparent';
  } else if (settings.clockStyle === 'minimal') {
    clockStyleObj.fontWeight = 300;
  }

  const latestNotifs = notifications.slice(0, 2);

  return (
    <section
      onTouchStart={(e) => {
        if (panelOpen || pinOpen) return;
        dragStartRef.current = e.touches[0].clientY;
      }}
      onTouchMove={(e) => {
        if (dragStartRef.current === null || panelOpen || pinOpen) return;
        const delta = e.touches[0].clientY - dragStartRef.current;
        if (delta < 0) setDragY(delta);
      }}
      onTouchEnd={() => {
        if (dragStartRef.current === null) return;
        if (dragY < -90) attemptUnlock();
        else setDragY(0);
        dragStartRef.current = null;
      }}
      className={`fixed inset-0 z-[500] flex flex-col justify-between px-5 pt-12 pb-7 text-slate-50 bg-cover bg-center transition-all duration-500 ${
        bgUrl ? '' : preset?.cssClass || 'wp-indigo'
      } ${
        locked
          ? 'opacity-100 pointer-events-auto'
          : 'opacity-0 pointer-events-none -translate-y-full scale-95 blur-sm'
      }`}
      style={{
        ...(bgUrl ? { backgroundImage: `url("${bgUrl}")` } : {}),
        ...(locked && dragY < 0
          ? {
              transform: `translateY(${dragY}px)`,
              opacity: Math.max(0.25, 1 + dragY / 380),
              transition: 'none',
            }
          : {}),
      }}
    >
      {/* Contrast scrim */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/45 via-slate-950/20 to-slate-950/65 pointer-events-none" />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void saveCustomWallpaper(f);
          e.target.value = '';
        }}
      />

      {/* Top actions */}
      <div className="relative z-10 flex items-center justify-between w-full max-w-2xl mx-auto">
        <button
          type="button"
          onClick={() => setShadeOpen(true)}
          className="h-10 px-4 rounded-full bg-slate-900/50 backdrop-blur-md border border-white/20 flex items-center gap-2 text-xs font-semibold hover:bg-slate-900/65 transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>{t.shade}</span>
        </button>

        <button
          type="button"
          onClick={() => { setPinOpen(false); setPanelOpen((v) => !v); }}
          className="h-10 px-4 rounded-full bg-slate-900/50 backdrop-blur-md border border-white/20 flex items-center gap-2 text-xs font-semibold hover:bg-slate-900/65 transition-colors cursor-pointer"
        >
          <Palette className="w-3.5 h-3.5" />
          <span>{t.customize}</span>
        </button>
      </div>

      {/* Center Clock + Weather + Latest Notifications */}
      <div className="relative z-10 flex flex-col items-center text-center my-auto px-2">
        <div
          className={`tabular-nums font-bold tracking-tight drop-shadow-[0_8px_28px_rgba(0,0,0,0.45)] transition-all duration-300 ${sizeClass}`}
          style={clockStyleObj}
        >
          {settings.clockSize === 'wide' ? (
            <span className="inline-flex items-baseline gap-1">
              <span>{hh}</span>
              <span className="opacity-70">:</span>
              <span>{mm}</span>
            </span>
          ) : (
            <span className="flex flex-col items-center">
              <span>{hh}</span>
              {settings.clockColon && (
                <span className="text-[0.3em] leading-[0.4] opacity-70">:</span>
              )}
              <span>{mm}</span>
            </span>
          )}
        </div>

        {settings.clockSeconds && (
          <div className="mt-2 text-sm font-mono-code font-medium tabular-nums text-white/85">
            :{ss}
          </div>
        )}

        <div className="mt-3 text-base font-medium text-white/95 drop-shadow">
          {dateLabel}
        </div>

        {weather && (
          <div className="mt-1.5 text-sm text-white/80 tabular-nums drop-shadow">
            {weather.city} · {weather.temp > 0 ? `+${weather.temp}` : weather.temp}° · {getWeatherLabel(weather.code, settings.lang)}
          </div>
        )}

        {/* Lock screen notifications */}
        {!panelOpen && !pinOpen && latestNotifs.length > 0 && (
          <div className="mt-6 w-full max-w-sm space-y-2 text-left">
            {latestNotifs.map((n) => (
              <div
                key={n.id}
                className="rounded-2xl px-3.5 py-2.5 bg-slate-950/50 backdrop-blur-md border border-white/15"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-white truncate">{n.title}</span>
                  <span className="text-white/60 tabular-nums shrink-0">
                    {new Date(n.time).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className="text-xs text-white/75 truncate mt-0.5">{n.body}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom area: PIN pad / Customization drawer / Unlock bar */}
      <div className="relative z-10 w-full max-w-md mx-auto space-y-3">
        {pinOpen && (
          <div className="rounded-3xl bg-slate-950/80 backdrop-blur-xl border border-white/20 p-5 anim-fade-up">
            <div className="text-center text-sm font-semibold mb-3">
              {pinError ? (
                <span className="text-rose-400">{t.wrongPin}</span>
              ) : (
                t.enterPin
              )}
            </div>
            <div className="flex justify-center gap-3 mb-5">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`w-3.5 h-3.5 rounded-full border transition-all ${
                    pinInput.length > i
                      ? pinError
                        ? 'bg-rose-400 border-rose-400 scale-110'
                        : 'bg-white border-white scale-110'
                      : 'border-white/40 bg-transparent'
                  }`}
                />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handlePinKey(d)}
                  className="h-12 rounded-2xl bg-white/10 hover:bg-white/20 text-lg font-semibold tabular-nums transition-transform active:scale-95 cursor-pointer"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPinOpen(false)}
                className="h-12 rounded-2xl text-xs font-semibold text-white/75 hover:bg-white/10 cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => handlePinKey('0')}
                className="h-12 rounded-2xl bg-white/10 hover:bg-white/20 text-lg font-semibold tabular-nums transition-transform active:scale-95 cursor-pointer"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => setPinInput((p) => p.slice(0, -1))}
                className="h-12 rounded-2xl grid place-items-center text-white/80 hover:bg-white/10 cursor-pointer"
                aria-label="Backspace"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {panelOpen && (
          <div className="rounded-3xl bg-slate-950/85 backdrop-blur-xl border border-white/20 p-4 max-h-[52vh] overflow-y-auto no-scrollbar space-y-3.5 anim-fade-up">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">{t.customize}</span>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                className="px-3 py-1 rounded-full text-xs font-semibold cursor-pointer"
                style={{ background: 'var(--accent)', color: '#04101e' }}
              >
                {t.done}
              </button>
            </div>

            <div>
              <div className="text-xs text-slate-400 mb-1.5">{t.clockSize}</div>
              <div className="flex gap-2 overflow-x-auto no-scrollbar">
                {([
                  ['standard', t.sizeStandard],
                  ['tall', t.sizeTall],
                  ['wide', t.sizeWide],
                ] as Array<[ClockSize, string]>).map(([sz, label]) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => updateSettings({ clockSize: sz })}
                    className="px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    style={{
                      background: settings.clockSize === sz ? 'var(--accent)' : 'rgba(255,255,255,0.1)',
                      color: settings.clockSize === sz ? '#04101e' : '#f8fafc',
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-400 mb-1.5">{t.clockStyle}</div>
              <div className="flex gap-2 overflow-x-auto no-scrollbar">
                {([
                  ['classic', t.styleClassic],
                  ['neon', t.styleNeon],
                  ['gradient', t.styleGradient],
                  ['outline', t.styleOutline],
                  ['minimal', t.styleMinimal],
                  ['terminal', t.styleTerminal],
                ] as Array<[ClockStyle, string]>).map(([st, label]) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => updateSettings({ clockStyle: st })}
                    className="px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    style={{
                      background: settings.clockStyle === st ? 'var(--accent)' : 'rgba(255,255,255,0.1)',
                      color: settings.clockStyle === st ? '#04101e' : '#f8fafc',
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-400 mb-1.5">{t.clockFont}</div>
              <div className="flex gap-2 overflow-x-auto no-scrollbar">
                {(['display', 'sans', 'serif', 'mono'] as ClockFont[]).map((fn) => (
                  <button
                    key={fn}
                    type="button"
                    onClick={() => updateSettings({ clockFont: fn })}
                    className="px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize whitespace-nowrap shrink-0 cursor-pointer"
                    style={{
                      background: settings.clockFont === fn ? 'var(--accent)' : 'rgba(255,255,255,0.1)',
                      color: settings.clockFont === fn ? '#04101e' : '#f8fafc',
                    }}
                  >
                    {fn}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => updateSettings({ clockSeconds: !settings.clockSeconds })}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    background: settings.clockSeconds ? 'var(--accent)' : 'rgba(255,255,255,0.1)',
                    color: settings.clockSeconds ? '#04101e' : '#f8fafc',
                  }}
                >
                  :SS
                </button>
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-400 mb-1.5">{t.accent}</div>
              <div className="flex gap-2.5 overflow-x-auto no-scrollbar py-0.5">
                {ACCENT_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => updateSettings({ accent: hex })}
                    className={`w-7 h-7 rounded-full shrink-0 transition-transform cursor-pointer ${
                      settings.accent.toLowerCase() === hex.toLowerCase()
                        ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-slate-950'
                        : ''
                    }`}
                    style={{ background: hex }}
                    aria-label={`Accent ${hex}`}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-400 mb-1.5">{t.wallpaper}</div>
              <div className="flex gap-2 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/10 text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.uploadPhoto}
                </button>
                {customWallpaperUrl && (
                  <button
                    type="button"
                    onClick={() => updateSettings({ wallpaper: 'custom' })}
                    className="px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    style={{
                      background: settings.wallpaper === 'custom' ? 'var(--accent)' : 'rgba(255,255,255,0.1)',
                      color: settings.wallpaper === 'custom' ? '#04101e' : '#f8fafc',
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
                    className="px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    style={{
                      background: settings.wallpaper === wp.id ? 'var(--accent)' : 'rgba(255,255,255,0.1)',
                      color: settings.wallpaper === wp.id ? '#04101e' : '#f8fafc',
                    }}
                  >
                    {wp.label[settings.lang]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Quick bottom buttons + Unlock CTA */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => toggleShadeTile('torch')}
            className="w-12 h-12 rounded-full grid place-items-center backdrop-blur-md border transition-transform active:scale-90 shrink-0 cursor-pointer"
            style={{
              background: shade.torch ? '#fef08a' : 'rgba(15,23,42,0.55)',
              color: shade.torch ? '#0f172a' : '#f8fafc',
              borderColor: 'rgba(255,255,255,0.2)',
            }}
            aria-label={t.torch}
          >
            <Flashlight className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={attemptUnlock}
            className="flex-1 h-12 rounded-2xl text-sm font-bold shadow-lg transition-transform active:scale-[0.97] cursor-pointer"
            style={{ background: 'var(--accent)', color: '#04101e' }}
          >
            {t.unlock}
          </button>

          <button
            type="button"
            onClick={() => {
              unlockOs();
              setShadeOpen(false);
            }}
            className="w-12 h-12 rounded-full grid place-items-center bg-slate-900/55 backdrop-blur-md border border-white/20 text-white transition-transform active:scale-90 shrink-0 cursor-pointer"
            aria-label="Quick open"
          >
            <Sparkles className="w-5 h-5" style={{ color: 'var(--accent)' }} />
          </button>
        </div>

        <div className="text-center text-[11px] text-white/60">
          {t.swipeUpHint}
        </div>
      </div>
    </section>
  );
};
