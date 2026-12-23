import React, { useEffect, useRef, useState } from 'react';
import {
  BellOff,
  Bluetooth,
  Flashlight,
  Lock,
  Moon,
  Plane,
  Settings,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
  Wifi,
  X,
} from 'lucide-react';
import { useOs } from '../context/OsContext';
import { AppId, ShadeTileId } from '../types/os';
import { AppIcon } from './AppIcon';

export const ControlCenter: React.FC = () => {
  const {
    shadeOpen,
    setShadeOpen,
    shade,
    toggleShadeTile,
    brightness,
    setBrightness,
    settings,
    updateSettings,
    openApp,
    launchLuna,
    lockOs,
    notifications,
    dismissNotification,
    clearNotifications,
    t,
  } = useOs();

  const [clockText, setClockText] = useState('');
  const [dateText, setDateText] = useState('');
  const startY = useRef(0);

  useEffect(() => {
    const sync = () => {
      const now = new Date();
      setClockText(
        `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
      );
      const locale = settings.lang === 'en' ? 'en-US' : 'ru-RU';
      const formatted = now.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' });
      setDateText(formatted.charAt(0).toUpperCase() + formatted.slice(1));
    };
    sync();
    const id = window.setInterval(sync, 15_000);
    return () => window.clearInterval(id);
  }, [settings.lang]);

  const tiles: Array<{ id: ShadeTileId; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'wifi', label: t.wifi, Icon: Wifi },
    { id: 'bt', label: t.bt, Icon: Bluetooth },
    { id: 'sound', label: t.sound, Icon: Volume2 },
    { id: 'torch', label: t.torch, Icon: Flashlight },
    { id: 'aero', label: t.aero, Icon: Plane },
    { id: 'dnd', label: t.dnd, Icon: BellOff },
  ];

  const isDark = settings.theme === 'dark';

  return (
    <>
      <div
        onClick={() => setShadeOpen(false)}
        className={`fixed inset-0 z-[580] bg-black/50 transition-all duration-300 ${
          shadeOpen ? 'opacity-100 pointer-events-auto backdrop-blur-sm' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden="true"
      />

      <aside
        onTouchStart={(e) => { startY.current = e.touches[0].clientY; }}
        onTouchEnd={(e) => {
          if (e.changedTouches[0].clientY - startY.current < -60) setShadeOpen(false);
        }}
        className={`fixed top-0 left-0 right-0 z-[600] max-h-[90vh] overflow-y-auto no-scrollbar rounded-b-[28px] transition-transform duration-300 ease-out sm:left-1/2 sm:-translate-x-1/2 sm:w-full sm:max-w-xl ${
          shadeOpen ? 'translate-y-0' : '-translate-y-[104%]'
        }`}
        style={{
          background: 'var(--os-surface)',
          backdropFilter: 'blur(26px)',
          borderBottom: '1px solid var(--os-border)',
          color: 'var(--os-text)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
        }}
      >
        <div className="px-4 pt-10 pb-4 sm:px-6 space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="font-display text-xl font-bold">{clockText}</span>
              <span className="text-xs" style={{ color: 'var(--os-muted)' }}>{dateText}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => { setShadeOpen(false); openApp('settings'); }}
                className="w-10 h-10 rounded-full grid place-items-center transition-transform active:scale-90 cursor-pointer"
                style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
                aria-label="Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={lockOs}
                className="w-10 h-10 rounded-full grid place-items-center transition-transform active:scale-90 cursor-pointer"
                style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
                aria-label="Lock"
              >
                <Lock className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShadeOpen(false)}
                className="w-10 h-10 rounded-full grid place-items-center transition-transform active:scale-90 cursor-pointer"
                style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick toggle grid */}
          <div className="grid grid-cols-4 gap-2.5">
            {tiles.map(({ id, label, Icon }) => {
              const active = shade[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleShadeTile(id)}
                  className="min-h-[68px] rounded-2xl p-2 flex flex-col items-center justify-center gap-1.5 text-[11px] font-semibold transition-transform active:scale-95 cursor-pointer"
                  style={{
                    background: active ? 'var(--accent)' : 'var(--os-card)',
                    color: active ? '#04101e' : 'var(--os-text)',
                    border: active ? '1px solid transparent' : '1px solid var(--os-border)',
                  }}
                >
                  <Icon className="w-[18px] h-[18px]" />
                  <span className="truncate max-w-full">{label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => updateSettings({ theme: isDark ? 'light' : 'dark' })}
              className="min-h-[68px] rounded-2xl p-2 flex flex-col items-center justify-center gap-1.5 text-[11px] font-semibold transition-transform active:scale-95 cursor-pointer"
              style={{
                background: !isDark ? 'var(--accent)' : 'var(--os-card)',
                color: !isDark ? '#04101e' : 'var(--os-text)',
                border: !isDark ? '1px solid transparent' : '1px solid var(--os-border)',
              }}
            >
              {isDark ? <Moon className="w-[18px] h-[18px]" /> : <Sun className="w-[18px] h-[18px]" />}
              <span>{t.theme}</span>
            </button>

            <button
              type="button"
              onClick={() => launchLuna()}
              className="min-h-[68px] rounded-2xl p-2 flex flex-col items-center justify-center gap-1.5 text-[11px] font-semibold text-white transition-transform active:scale-95 cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #4f46e5, #0ea5e9)' }}
            >
              <Sparkles className="w-[18px] h-[18px]" />
              <span>Luna AI</span>
            </button>
          </div>

          {/* Brightness */}
          <div
            className="rounded-2xl p-3.5"
            style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
          >
            <div className="flex items-center justify-between text-xs font-medium mb-2 tabular-nums">
              <span className="flex items-center gap-2">
                <Sun className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                {t.brightness}
              </span>
              <span style={{ color: 'var(--os-muted)' }}>{brightness}%</span>
            </div>
            <input
              type="range"
              min={25}
              max={100}
              value={brightness}
              onChange={(e) => setBrightness(Number(e.target.value))}
              className="w-full cursor-pointer accent-sky-400"
            />
          </div>

          {/* Live Notifications Stack */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold" style={{ color: 'var(--os-muted)' }}>
                {t.notifications} · {notifications.length}
              </span>
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={clearNotifications}
                  className="text-xs font-semibold hover:opacity-80 cursor-pointer"
                  style={{ color: 'var(--accent)' }}
                >
                  {t.clearAll}
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <div
                className="rounded-2xl py-6 text-center text-xs"
                style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)', color: 'var(--os-muted)' }}
              >
                {t.noNotifications}
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto no-scrollbar">
                {notifications.map((n) => {
                  const timeStr = new Date(n.time).toLocaleTimeString(
                    settings.lang === 'en' ? 'en-US' : 'ru-RU',
                    { hour: '2-digit', minute: '2-digit' },
                  );
                  return (
                    <div
                      key={n.id}
                      className="rounded-2xl p-3 flex items-center gap-3"
                      style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (n.appId !== 'system') openApp(n.appId as AppId);
                          dismissNotification(n.id);
                          setShadeOpen(false);
                        }}
                        className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                      >
                        {n.appId !== 'system' ? (
                          <AppIcon appId={n.appId as AppId} size="sm" />
                        ) : (
                          <div
                            className="w-9 h-9 rounded-xl grid place-items-center text-xs font-bold shrink-0"
                            style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                          >
                            OS
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold truncate">{n.title}</span>
                            <span className="text-[11px] tabular-nums shrink-0" style={{ color: 'var(--os-muted)' }}>
                              {timeStr}
                            </span>
                          </div>
                          <div className="text-xs truncate" style={{ color: 'var(--os-muted)' }}>
                            {n.body}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => dismissNotification(n.id)}
                        className="w-8 h-8 rounded-full grid place-items-center hover:bg-black/10 dark:hover:bg-white/10 shrink-0 cursor-pointer"
                        style={{ color: 'var(--os-muted)' }}
                        aria-label="Remove notification"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Grab handle */}
          <button
            type="button"
            onClick={() => setShadeOpen(false)}
            className="w-12 h-1.5 rounded-full mx-auto block opacity-40 hover:opacity-70 transition-opacity cursor-pointer"
            style={{ background: 'var(--os-muted)' }}
            aria-label="Close shade"
          />
        </div>
      </aside>
    </>
  );
};
