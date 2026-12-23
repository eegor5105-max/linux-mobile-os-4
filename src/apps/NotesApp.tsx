import React, { useMemo, useState } from 'react';
import { ChevronLeft, Eye, PenLine, Plus, Search, Trash2 } from 'lucide-react';
import { useOs } from '../context/OsContext';
import { APP_MAP } from '../lib/apps';
import { AppWindow } from '../components/AppWindow';
import { MarkdownText } from '../components/MarkdownText';

export const NotesApp: React.FC = () => {
  const { notes, addNote, updateNote, deleteNote, settings, t } = useOs();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [preview, setPreview] = useState(false);

  const activeNote = notes.find((n) => n.id === selectedId) ?? null;

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return [...notes]
      .filter((n) => !q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q) || n.tag.toLowerCase().includes(q))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [notes, search]);

  const handleNew = () => {
    const created = addNote(t.newNote, '', settings.lang === 'en' ? 'Personal' : 'Личное');
    setSelectedId(created.id);
    setPreview(false);
  };

  return (
    <AppWindow
      appId="notes"
      title={activeNote ? activeNote.title || t.noteTitle : APP_MAP.notes.name[settings.lang]}
      subtitle={activeNote ? `/home/user/notes · ${activeNote.tag}` : `${notes.length} · /home/user/notes`}
      headerLeft={
        activeNote ? (
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="w-10 h-10 rounded-full grid place-items-center cursor-pointer"
            style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
            aria-label={t.back}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        ) : undefined
      }
      headerActions={
        activeNote ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPreview((v) => !v)}
              className="w-10 h-10 rounded-full grid place-items-center cursor-pointer"
              style={{
                background: preview ? 'var(--accent-soft)' : 'var(--os-chip)',
                color: preview ? 'var(--accent)' : 'var(--os-text)',
                border: '1px solid var(--os-border)',
              }}
              aria-label="Toggle preview"
            >
              {preview ? <PenLine className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                deleteNote(activeNote.id);
                setSelectedId(null);
              }}
              className="w-10 h-10 rounded-full grid place-items-center cursor-pointer"
              style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
              aria-label={t.delete}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleNew}
            className="w-10 h-10 rounded-full grid place-items-center cursor-pointer"
            style={{ background: 'var(--accent)', color: '#04101e' }}
            aria-label={t.newNote}
          >
            <Plus className="w-5 h-5" />
          </button>
        )
      }
    >
      {!activeNote ? (
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          <div className="relative">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--os-muted)' }}
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`${t.notes}...`}
              className="w-full h-11 pl-10 pr-4 rounded-2xl text-sm outline-none"
              style={{
                background: 'var(--os-input)',
                border: '1px solid var(--os-border)',
                color: 'var(--os-text)',
              }}
            />
          </div>

          {filtered.length === 0 ? (
            <div className="py-16 text-center text-sm" style={{ color: 'var(--os-muted)' }}>
              {t.emptyNotes}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filtered.map((note) => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => setSelectedId(note.id)}
                  className="p-4 rounded-2xl text-left flex flex-col gap-1.5 transition-transform active:scale-[0.98] cursor-pointer"
                  style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
                >
                  <div className="font-semibold text-sm truncate">{note.title}</div>
                  <div className="text-xs line-clamp-2 leading-relaxed" style={{ color: 'var(--os-muted)' }}>
                    {note.content || '—'}
                  </div>
                  <div className="text-[11px] mt-1 tabular-nums" style={{ color: 'var(--os-muted)' }}>
                    {note.tag} ·{' '}
                    {new Date(note.updatedAt).toLocaleDateString(
                      settings.lang === 'en' ? 'en-US' : 'ru-RU',
                      { day: 'numeric', month: 'short' },
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 flex flex-col p-4 gap-3 min-h-0">
          <div className="flex gap-2">
            <input
              value={activeNote.title}
              onChange={(e) => updateNote(activeNote.id, { title: e.target.value })}
              placeholder={t.noteTitle}
              className="flex-1 h-11 px-3.5 rounded-xl font-semibold text-sm outline-none"
              style={{
                background: 'var(--os-input)',
                border: '1px solid var(--os-border)',
                color: 'var(--os-text)',
              }}
            />
            <input
              value={activeNote.tag}
              onChange={(e) => updateNote(activeNote.id, { tag: e.target.value })}
              placeholder={t.noteTag}
              className="w-28 h-11 px-3 rounded-xl text-xs outline-none"
              style={{
                background: 'var(--os-input)',
                border: '1px solid var(--os-border)',
                color: 'var(--os-text)',
              }}
            />
          </div>

          {preview ? (
            <div
              className="flex-1 overflow-y-auto rounded-2xl p-4 text-sm"
              style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
            >
              <MarkdownText text={activeNote.content || '—'} />
            </div>
          ) : (
            <textarea
              value={activeNote.content}
              onChange={(e) => updateNote(activeNote.id, { content: e.target.value })}
              placeholder={t.notePlaceholder}
              className="flex-1 w-full rounded-2xl p-4 text-sm leading-relaxed outline-none resize-none"
              style={{
                background: 'var(--os-input)',
                border: '1px solid var(--os-border)',
                color: 'var(--os-text)',
              }}
            />
          )}
        </div>
      )}
    </AppWindow>
  );
};
