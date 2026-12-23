import React from 'react';
import {
  Activity,
  Calculator,
  Clock,
  FolderOpen,
  MessageCircle,
  NotebookPen,
  Settings,
  ShoppingBag,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { AppId } from '../types/os';
import { APP_MAP } from '../lib/apps';
import { useOs } from '../context/OsContext';

const ICONS: Record<AppId, React.ComponentType<{ className?: string }>> = {
  luna: Sparkles,
  messenger: MessageCircle,
  settings: Settings,
  store: ShoppingBag,
  terminal: Terminal,
  calc: Calculator,
  notes: NotebookPen,
  files: FolderOpen,
  clock: Clock,
  monitor: Activity,
};

interface AppIconProps {
  appId: AppId;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const AppIcon: React.FC<AppIconProps> = ({ appId, size = 'md', className = '' }) => {
  const { settings } = useOs();
  const Icon = ICONS[appId];
  const def = APP_MAP[appId];

  const sizeClass =
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-14 h-14' : 'w-12 h-12';
  const glyphClass =
    size === 'sm' ? 'w-[18px] h-[18px]' : size === 'lg' ? 'w-7 h-7' : 'w-6 h-6';

  let style: React.CSSProperties = {};
  let modeClasses = '';

  if (settings.iconMode === 'colorful') {
    style = { background: def.gradient, color: appId === 'notes' ? '#0f172a' : '#f8fafc' };
    modeClasses = 'border border-white/20 shadow-md';
  } else if (settings.iconMode === 'themed') {
    style = {
      background: 'var(--accent-soft)',
      color: 'var(--accent)',
      borderColor: 'var(--accent)',
    };
    modeClasses = 'border-[1.5px]';
  } else if (settings.iconMode === 'dark') {
    style = { color: 'var(--accent)' };
    modeClasses = 'bg-slate-900/90 border border-white/15 shadow-md';
  } else {
    modeClasses = 'bg-white/95 text-slate-900 border border-slate-900/12 shadow-sm';
  }

  return (
    <div
      className={`os-icon-box grid place-items-center shrink-0 ${sizeClass} ${modeClasses} ${className}`}
      style={style}
    >
      <Icon className={glyphClass} />
    </div>
  );
};
