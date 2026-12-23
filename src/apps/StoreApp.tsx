import React from 'react';
import { Trash2 } from 'lucide-react';
import { useOs } from '../context/OsContext';
import { APP_CATALOG } from '../lib/apps';
import { AppWindow } from '../components/AppWindow';
import { AppIcon } from '../components/AppIcon';

export const StoreApp: React.FC = () => {
  const { settings, installApp, uninstallApp, openApp, t } = useOs();

  return (
    <AppWindow
      appId="store"
      title="LinuStore"
      subtitle={`${settings.installedApps.length} / ${APP_CATALOG.length} ${t.installed.toLowerCase()}`}
    >
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2.5">
        {APP_CATALOG.map((app) => {
          const isInstalled = settings.installedApps.includes(app.id);
          return (
            <div
              key={app.id}
              className="p-4 rounded-2xl flex items-center gap-3.5"
              style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
            >
              <AppIcon appId={app.id} size="md" />
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm truncate">{app.name[settings.lang]}</div>
                <div className="text-xs line-clamp-2 mt-0.5" style={{ color: 'var(--os-muted)' }}>
                  {app.desc[settings.lang]}
                </div>
                <div className="text-[11px] mt-1 tabular-nums" style={{ color: 'var(--os-muted)' }}>
                  {app.sizeMb} · {app.core ? t.systemApp : isInstalled ? t.installed : 'Optional'}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {isInstalled ? (
                  <>
                    {!app.core && (
                      <button
                        type="button"
                        onClick={() => uninstallApp(app.id)}
                        className="w-10 h-10 rounded-full grid place-items-center hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer"
                        style={{ background: 'var(--os-chip)', color: 'var(--os-muted)' }}
                        aria-label={t.remove}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openApp(app.id)}
                      className="h-10 px-4 rounded-full text-xs font-bold cursor-pointer"
                      style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
                    >
                      {t.open}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => installApp(app.id)}
                    className="h-10 px-4 rounded-full text-xs font-bold cursor-pointer"
                    style={{ background: 'var(--accent)', color: '#04101e' }}
                  >
                    {t.install}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </AppWindow>
  );
};
