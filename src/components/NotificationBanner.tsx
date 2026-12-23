import React from 'react';
import { X } from 'lucide-react';
import { useOs } from '../context/OsContext';
import { AppIcon } from './AppIcon';
import { AppId } from '../types/os';

export const NotificationBanner: React.FC = () => {
  const { toast, dismissToast, openApp, locked } = useOs();

  if (!toast || locked) return null;

  const isApp = toast.appId !== 'system';

  return (
    <div className="fixed top-11 left-3 right-3 sm:left-1/2 sm:-translate-x-1/2 sm:w-full sm:max-w-md z-[820] anim-fade-up">
      <div className="os-glass-strong rounded-2xl p-3 flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            if (isApp) openApp(toast.appId as AppId);
            dismissToast();
          }}
          className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
        >
          {isApp ? (
            <AppIcon appId={toast.appId as AppId} size="sm" />
          ) : (
            <div
              className="w-9 h-9 rounded-xl grid place-items-center text-sm font-bold shrink-0"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              OS
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold truncate" style={{ color: 'var(--os-text)' }}>
              {toast.title}
            </div>
            <div className="text-xs truncate" style={{ color: 'var(--os-muted)' }}>
              {toast.body}
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={dismissToast}
          className="w-9 h-9 rounded-full grid place-items-center hover:bg-black/10 dark:hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
          style={{ color: 'var(--os-muted)' }}
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
