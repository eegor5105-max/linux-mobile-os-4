import React, { useRef } from 'react';
import { ChevronLeft, Circle, Layers } from 'lucide-react';
import { useOs } from '../context/OsContext';

export const BottomNav: React.FC = () => {
  const { settings, goBack, goHome, recentsOpen, setRecentsOpen, openTabs, t } = useOs();
  const startY = useRef(0);

  if (settings.navStyle === 'gestures') {
    return (
      <div className="fixed bottom-0 left-0 right-0 h-11 z-[750] flex items-center justify-center pointer-events-none">
        <button
          type="button"
          onClick={goHome}
          onDoubleClick={() => setRecentsOpen(!recentsOpen)}
          onTouchStart={(e) => { startY.current = e.touches[0].clientY; }}
          onTouchEnd={(e) => {
            const delta = startY.current - e.changedTouches[0].clientY;
            if (delta > 36) setRecentsOpen(true);
            else goHome();
          }}
          className="pointer-events-auto h-9 px-8 flex items-center justify-center cursor-pointer"
          aria-label={t.home}
        >
          <span
            className="w-32 h-1.5 rounded-full transition-transform active:scale-95"
            style={{
              background: settings.theme === 'dark' ? 'rgba(248,250,252,0.72)' : 'rgba(15,23,42,0.6)',
            }}
          />
        </button>
      </div>
    );
  }

  return (
    <nav
      className="fixed bottom-2.5 left-3 right-3 sm:left-1/2 sm:-translate-x-1/2 sm:w-full sm:max-w-sm h-14 z-[750] os-glass-strong rounded-full px-4 flex items-center justify-around"
      aria-label="System navigation"
    >
      <button
        type="button"
        onClick={goBack}
        className="min-w-[56px] h-11 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-transform active:scale-90 cursor-pointer"
        style={{ color: 'var(--os-text)' }}
        aria-label={t.back}
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      <button
        type="button"
        onClick={goHome}
        className="min-w-[56px] h-11 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-transform active:scale-90 cursor-pointer"
        style={{ color: 'var(--os-text)' }}
        aria-label={t.home}
      >
        <Circle className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={() => setRecentsOpen(!recentsOpen)}
        className="min-w-[56px] h-11 rounded-full flex items-center justify-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/10 transition-transform active:scale-90 cursor-pointer"
        style={{ color: 'var(--os-text)' }}
        aria-label={t.recents}
      >
        <Layers className="w-4 h-4" />
        <span
          className="text-xs font-bold tabular-nums min-w-[18px] text-center"
          style={{ color: openTabs.length > 0 ? 'var(--accent)' : 'var(--os-muted)' }}
        >
          {openTabs.length}
        </span>
      </button>
    </nav>
  );
};
