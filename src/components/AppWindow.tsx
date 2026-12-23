import React from 'react';
import { Minus } from 'lucide-react';
import { AppId } from '../types/os';
import { useOs } from '../context/OsContext';
import { AppIcon } from './AppIcon';

interface AppWindowProps {
  appId: AppId;
  title: string;
  subtitle?: string;
  headerLeft?: React.ReactNode;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export const AppWindow: React.FC<AppWindowProps> = ({
  appId,
  title,
  subtitle,
  headerLeft,
  headerActions,
  children,
}) => {
  const { activeApp, minimizeApp, settings } = useOs();
  const isOpen = activeApp === appId;

  return (
    <div
      className={`fixed inset-0 z-[700] flex flex-col transition-all duration-300 ease-out ${
        isOpen
          ? 'opacity-100 pointer-events-auto translate-y-0 scale-100 rounded-none'
          : 'opacity-0 pointer-events-none translate-y-full scale-95 rounded-[32px]'
      }`}
      style={{
        background: 'var(--os-surface)',
        backdropFilter: 'blur(26px)',
        color: 'var(--os-text)',
        paddingBottom: settings.navStyle === 'buttons' ? '72px' : '44px',
      }}
    >
      <header
        className="pt-11 pb-3 px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0"
        style={{
          background: 'var(--os-card)',
          borderBottom: '1px solid var(--os-border)',
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          {headerLeft || <AppIcon appId={appId} size="sm" />}
          <div className="min-w-0">
            <h1 className="font-display text-lg font-bold leading-tight truncate">{title}</h1>
            {subtitle && (
              <div className="text-xs truncate mt-0.5" style={{ color: 'var(--os-muted)' }}>
                {subtitle}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {headerActions}
          <button
            type="button"
            onClick={() => minimizeApp(appId)}
            className="w-10 h-10 rounded-full grid place-items-center transition-transform active:scale-90 cursor-pointer"
            style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
            aria-label="Minimize"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        <div className="flex-1 min-h-0 flex flex-col w-full max-w-4xl mx-auto overflow-hidden">
          {children}
        </div>
      </div>
    </div>
  );
};
