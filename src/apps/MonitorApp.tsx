import React from 'react';
import { X } from 'lucide-react';
import { useOs } from '../context/OsContext';
import { APP_MAP } from '../lib/apps';
import { AppWindow } from '../components/AppWindow';
import { AppIcon } from '../components/AppIcon';

export const MonitorApp: React.FC = () => {
  const { openTabs, closeTab, vfs, notes, chats, battery, settings, t } = useOs();

  const fileCount = Object.values(vfs).filter((n) => n.type === 'file').length;
  const approxLsBytes = (() => {
    try {
      let total = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) total += (localStorage.getItem(key)?.length ?? 0) * 2;
      }
      return Math.round(total / 1024);
    } catch {
      return 0;
    }
  })();

  const stats = [
    { label: t.monitorApps, value: String(openTabs.length) },
    { label: t.monitorFiles, value: String(fileCount) },
    { label: t.monitorStorage, value: `${approxLsBytes} KB` },
    { label: t.monitorBattery, value: `${battery.level}%` },
  ];

  return (
    <AppWindow appId="monitor" title={APP_MAP.monitor.name[settings.lang]} subtitle="Linux Mobile OS 4.0">
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {stats.map((s) => (
            <div
              key={s.label}
              className="p-4 rounded-2xl"
              style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
            >
              <div className="text-xs" style={{ color: 'var(--os-muted)' }}>{s.label}</div>
              <div className="font-display text-2xl font-bold mt-1 tabular-nums">{s.value}</div>
            </div>
          ))}
        </div>

        <div
          className="p-4 rounded-2xl space-y-2 text-sm"
          style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
        >
          <div className="font-semibold">{t.monitorSystem}</div>
          <div className="text-xs space-y-1.5 font-mono-code" style={{ color: 'var(--os-muted)' }}>
            <div>OS: Linux Mobile OS 4.0 LTS (Aurora)</div>
            <div>Shell: WebShell 4.0</div>
            <div>Notes: {notes.length} · Chats: {chats.length}</div>
            <div>Wallpaper storage: IndexedDB</div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold px-1" style={{ color: 'var(--os-muted)' }}>
            {t.monitorApps}
          </div>
          {openTabs.length === 0 ? (
            <div
              className="rounded-2xl py-8 text-center text-xs"
              style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)', color: 'var(--os-muted)' }}
            >
              {t.noTabs}
            </div>
          ) : (
            openTabs.map((id) => (
              <div
                key={id}
                className="p-3 rounded-2xl flex items-center justify-between gap-3"
                style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
              >
                <div className="flex items-center gap-3">
                  <AppIcon appId={id} size="sm" />
                  <span className="text-sm font-semibold">{APP_MAP[id].name[settings.lang]}</span>
                </div>
                <button
                  type="button"
                  onClick={() => closeTab(id)}
                  className="w-9 h-9 rounded-full grid place-items-center hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer"
                  style={{ color: 'var(--os-muted)' }}
                  aria-label="Close process"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </AppWindow>
  );
};
