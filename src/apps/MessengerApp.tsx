import React, { useMemo, useState } from 'react';
import { ChevronLeft, Pin, Plus, Search, Send, Trash2 } from 'lucide-react';
import { useOs } from '../context/OsContext';
import { AppWindow } from '../components/AppWindow';

export const MessengerApp: React.FC = () => {
  const {
    chats,
    addChat,
    sendChatMessage,
    markChatRead,
    togglePinChat,
    deleteChat,
    settings,
    t,
  } = useOs();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [creating, setCreating] = useState(false);
  const [newChatName, setNewChatName] = useState('');

  const filteredChats = useMemo(() => {
    const q = search.toLowerCase().trim();
    return [...chats]
      .filter((c) => !q || c.name.toLowerCase().includes(q))
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [chats, search]);

  const activeChat = chats.find((c) => c.id === selectedId) ?? null;

  const openChat = (id: string) => {
    setSelectedId(id);
    markChatRead(id);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChatName.trim()) return;
    const created = addChat(newChatName);
    setNewChatName('');
    setCreating(false);
    openChat(created.id);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat || !draft.trim()) return;
    sendChatMessage(activeChat.id, draft);
    setDraft('');
  };

  const emojis = ['👍', '🔥', '😂', '❤️', '✨', '🐧'];

  return (
    <AppWindow
      appId="messenger"
      title={activeChat ? activeChat.name : 'LinuChat'}
      subtitle={
        activeChat
          ? activeChat.subtitle || t.online
          : settings.lang === 'en' ? `${chats.length} conversations` : `Чатов: ${chats.length}`
      }
      headerLeft={
        activeChat ? (
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="w-10 h-10 rounded-full grid place-items-center transition-transform active:scale-90 cursor-pointer"
            style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
            aria-label={t.back}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        ) : undefined
      }
      headerActions={
        activeChat ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => togglePinChat(activeChat.id)}
              className="w-10 h-10 rounded-full grid place-items-center cursor-pointer"
              style={{
                background: activeChat.pinned ? 'var(--accent-soft)' : 'var(--os-chip)',
                color: activeChat.pinned ? 'var(--accent)' : 'var(--os-text)',
                border: '1px solid var(--os-border)',
              }}
              aria-label="Pin"
            >
              <Pin className="w-4 h-4" />
            </button>
            {activeChat.id !== 'saved' && (
              <button
                type="button"
                onClick={() => {
                  deleteChat(activeChat.id);
                  setSelectedId(null);
                }}
                className="w-10 h-10 rounded-full grid place-items-center cursor-pointer"
                style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
                aria-label={t.delete}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className="w-10 h-10 rounded-full grid place-items-center cursor-pointer"
            style={{ background: 'var(--accent)', color: '#04101e' }}
            aria-label={t.newChat}
          >
            <Plus className="w-5 h-5" />
          </button>
        )
      }
    >
      {!activeChat ? (
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          <div className="relative">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--os-muted)' }}
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchChats}
              className="w-full h-11 pl-10 pr-4 rounded-2xl text-sm outline-none"
              style={{
                background: 'var(--os-input)',
                border: '1px solid var(--os-border)',
                color: 'var(--os-text)',
              }}
            />
          </div>

          {creating && (
            <form
              onSubmit={handleCreate}
              className="p-3.5 rounded-2xl flex items-center gap-2 anim-fade-up"
              style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
            >
              <input
                value={newChatName}
                onChange={(e) => setNewChatName(e.target.value)}
                placeholder={t.chatName}
                autoFocus
                className="flex-1 h-10 px-3 rounded-xl text-sm outline-none"
                style={{
                  background: 'var(--os-input)',
                  border: '1px solid var(--os-border)',
                  color: 'var(--os-text)',
                }}
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-xl text-xs font-bold cursor-pointer"
                style={{ background: 'var(--accent)', color: '#04101e' }}
              >
                {t.create}
              </button>
            </form>
          )}

          <div className="space-y-2">
            {filteredChats.map((chat) => {
              const last = chat.msgs[chat.msgs.length - 1];
              return (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => openChat(chat.id)}
                  className="w-full p-3 rounded-2xl flex items-center gap-3 text-left transition-transform active:scale-[0.98] cursor-pointer"
                  style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
                >
                  <div
                    className="w-12 h-12 rounded-full grid place-items-center text-white font-bold text-sm shrink-0"
                    style={{ background: chat.color }}
                  >
                    {chat.avatar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm truncate flex items-center gap-1.5">
                        {chat.name}
                        {chat.pinned && <Pin className="w-3 h-3 opacity-50 shrink-0" />}
                      </span>
                      <span className="text-[11px] tabular-nums shrink-0" style={{ color: 'var(--os-muted)' }}>
                        {last?.time || ''}
                      </span>
                    </div>
                    <div className="text-xs truncate mt-0.5" style={{ color: 'var(--os-muted)' }}>
                      {last ? last.text : t.noMessages}
                    </div>
                  </div>
                  {chat.unread > 0 && (
                    <span
                      className="min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold grid place-items-center shrink-0 tabular-nums"
                      style={{ background: 'var(--accent)', color: '#04101e' }}
                    >
                      {chat.unread}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
            {activeChat.msgs.length === 0 ? (
              <div className="h-full grid place-items-center text-xs" style={{ color: 'var(--os-muted)' }}>
                {t.noMessages}
              </div>
            ) : (
              activeChat.msgs.map((m) => (
                <div key={m.id} className={`flex ${m.from === 'me' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-sm ${
                      m.from === 'me' ? 'rounded-br-md text-white' : 'rounded-bl-md'
                    }`}
                    style={
                      m.from === 'me'
                        ? { background: 'linear-gradient(135deg, #0284c7, #2563eb)' }
                        : { background: 'var(--os-card)', border: '1px solid var(--os-border)' }
                    }
                  >
                    {m.sender && m.from === 'them' && (
                      <div className="text-[11px] font-semibold mb-0.5" style={{ color: 'var(--accent)' }}>
                        {m.sender}
                      </div>
                    )}
                    <div className="whitespace-pre-wrap leading-relaxed">{m.text}</div>
                    <div className="text-[10px] opacity-65 text-right mt-1 tabular-nums">
                      {m.time} {m.from === 'me' ? '✓✓' : ''}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="px-4 pt-2 pb-1 flex gap-1.5 overflow-x-auto no-scrollbar shrink-0">
            {emojis.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setDraft((prev) => prev + em)}
                className="h-9 px-3 rounded-full text-sm transition-transform active:scale-90 cursor-pointer"
                style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
              >
                {em}
              </button>
            ))}
          </div>

          <form
            onSubmit={handleSend}
            className="px-4 py-2.5 flex items-center gap-2 shrink-0"
            style={{ background: 'var(--os-card)', borderTop: '1px solid var(--os-border)' }}
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t.messagePlaceholder}
              className="flex-1 h-11 px-4 rounded-full text-sm outline-none"
              style={{
                background: 'var(--os-input)',
                border: '1px solid var(--os-border)',
                color: 'var(--os-text)',
              }}
            />
            <button
              type="submit"
              className="w-11 h-11 rounded-full grid place-items-center shrink-0 transition-transform active:scale-90 cursor-pointer"
              style={{ background: 'var(--accent)', color: '#04101e' }}
              aria-label="Send"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </AppWindow>
  );
};
