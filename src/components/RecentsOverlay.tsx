import React from 'react';
import { X } from 'lucide-react';
import { useOs } from '../context/OsContext';
import { APP_MAP } from '../lib/apps';
import { AppId } from '../types/os';
import { AppIcon } from './AppIcon';

export const RecentsOverlay: React.FC = () => {
  const {
    recentsOpen,
    setRecentsOpen,
    openTabs,
    openApp,
    closeTab,
    closeAllTabs,
    notes,
    chats,
    lunaMessages,
    vfs,
    settings,
    t,
  } = useOs();

  const getPreview = (id: AppId): string => {
    if (id === 'luna') {
      return lunaMessages.length
        ? lunaMessages[lunaMessages.length - 1].text.slice(0, 72)
        : settings.lang === 'en' ? 'Ready to chat' : 'Готов к диалогу';
    }
    if (id === 'notes') {
      return notes[0] ? `${notes[0].title} — ${notes[0].content.slice(0, 48)}` : t.emptyNotes;
    }
    if (id === 'messenger') {
      const unread = chats.reduce((acc, c) => acc + c.unread, 0);
      return `${chats.length} · ${unread > 0 ? `${unread} new` : t.online}`;
    }
    if (id === 'files') {
      const count = Object.values(vfs).filter((n) => n.type === 'file').length;
      return `${count} ${t.monitorFiles.toLowerCase()}`;
    }
    if (id === 'terminal') return 'WebShell 4.0 · /home/user';
    return APP_MAP[id].desc[settings.lang];
  };

  return (
    <div
      className={`fixed inset-0 z-[780] flex flex-col px-5 pt-14 pb-24 transition-all duration-300 ${
        recentsOpen
          ? 'opacity-100 pointer-events-auto scale-100 bg-slate-950/80 backdrop-blur-2xl'
          : 'opacity-0 pointer-events-none scale-105'
      }`}
    >
      <div className="w-full max-w-4xl mx-auto flex items-center justify-between mb-5">
        <h2 className="font-display text-2xl font-bold text-white">
          {t.recents}
        </h2>
        <div className="flex items-center gap-2">
          {openTabs.length > 0 && (
            <button
              type="button"
              onClick={closeAllTabs}
              className="px-4 h-10 rounded-full text-xs font-semibold bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              {t.closeAll}
            </button>
          )}
          <button
            type="button"
            onClick={() => setRecentsOpen(false)}
            className="w-10 h-10 rounded-full grid place-items-center bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="w-full max-w-4xl mx-auto flex-1 overflow-y-auto no-scrollbar">
        {openTabs.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-slate-400">
            {t.noTabs}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {openTabs.map((id) => (
              <div
                key={id}
                onClick={() => openApp(id)}
                className="rounded-3xl p-4 bg-slate-900/90 border border-white/15 flex flex-col gap-3 cursor-pointer hover:border-white/30 transition-transform active:scale-95"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AppIcon appId={id} size="sm" />
                    <span className="text-sm font-semibold text-white truncate">
                      {APP_MAP[id].name[settings.lang]}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      closeTab(id);
                    }}
                    className="w-8 h-8 rounded-full grid place-items-center bg-white/10 text-white hover:bg-rose-500/80 transition-colors shrink-0 cursor-pointer"
                    aria-label="Close tab"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="rounded-2xl bg-slate-950/75 p-3 text-xs text-slate-300 min-h-[68px] line-clamp-3 leading-relaxed">
                  {getPreview(id)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
