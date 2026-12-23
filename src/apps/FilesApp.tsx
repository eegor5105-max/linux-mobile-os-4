import React, { useState } from 'react';
import { ArrowUp, FilePlus2, FileText, Folder, FolderPlus, Trash2 } from 'lucide-react';
import { useOs } from '../context/OsContext';
import { APP_MAP } from '../lib/apps';
import { listDir, normalizePath, parentPath } from '../lib/vfs';
import { AppWindow } from '../components/AppWindow';

export const FilesApp: React.FC = () => {
  const { vfs, setVfs, settings, t } = useOs();
  const [path, setPath] = useState('/home/user');
  const [openFile, setOpenFile] = useState<string | null>(null);
  const [createMode, setCreateMode] = useState<'dir' | 'file' | null>(null);
  const [newName, setNewName] = useState('');

  const entries = listDir(vfs, path);
  const fileNode = openFile ? vfs[openFile] : null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newName.trim().replace(/\//g, '');
    if (!clean || !createMode) return;
    const target = normalizePath(`${path}/${clean}`);
    setVfs((prev) => ({
      ...prev,
      [target]:
        createMode === 'dir'
          ? { type: 'dir', updatedAt: Date.now() }
          : { type: 'file', content: '', updatedAt: Date.now() },
    }));
    setNewName('');
    setCreateMode(null);
    if (createMode === 'file') setOpenFile(target);
  };

  const removeEntry = (target: string) => {
    if (target === '/' || target === '/home' || target === '/home/user') return;
    setVfs((prev) => {
      const next = { ...prev };
      for (const k of Object.keys(next)) {
        if (k === target || k.startsWith(target + '/')) delete next[k];
      }
      return next;
    });
    if (openFile === target) setOpenFile(null);
  };

  return (
    <AppWindow
      appId="files"
      title={openFile ? openFile.split('/').pop() || t.filesTitle : APP_MAP.files.name[settings.lang]}
      subtitle={openFile || path}
      headerActions={
        openFile ? (
          <button
            type="button"
            onClick={() => setOpenFile(null)}
            className="px-3.5 h-10 rounded-full text-xs font-semibold cursor-pointer"
            style={{ background: 'var(--accent)', color: '#04101e' }}
          >
            {t.done}
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCreateMode((m) => (m === 'dir' ? null : 'dir'))}
              className="w-10 h-10 rounded-full grid place-items-center cursor-pointer"
              style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
              aria-label={t.newFolder}
            >
              <FolderPlus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCreateMode((m) => (m === 'file' ? null : 'file'))}
              className="w-10 h-10 rounded-full grid place-items-center cursor-pointer"
              style={{ background: 'var(--accent)', color: '#04101e' }}
              aria-label={t.newFile}
            >
              <FilePlus2 className="w-4 h-4" />
            </button>
          </div>
        )
      }
    >
      {openFile && fileNode ? (
        <div className="flex-1 flex flex-col p-4 gap-3 min-h-0">
          <textarea
            value={fileNode.content || ''}
            onChange={(e) => {
              const val = e.target.value;
              setVfs((prev) => ({
                ...prev,
                [openFile]: { type: 'file', content: val, updatedAt: Date.now() },
              }));
            }}
            className="flex-1 w-full rounded-2xl p-4 font-mono-code text-xs sm:text-sm leading-relaxed outline-none resize-none"
            style={{
              background: 'var(--os-input)',
              border: '1px solid var(--os-border)',
              color: 'var(--os-text)',
            }}
          />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={path === '/'}
              onClick={() => setPath(parentPath(path))}
              className="w-10 h-10 rounded-xl grid place-items-center disabled:opacity-40 cursor-pointer shrink-0"
              style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
              aria-label="Up"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <div
              className="flex-1 h-10 px-3.5 rounded-xl flex items-center font-mono-code text-xs truncate"
              style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
            >
              {path}
            </div>
          </div>

          {createMode && (
            <form
              onSubmit={handleCreate}
              className="p-3 rounded-2xl flex items-center gap-2 anim-fade-up"
              style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
            >
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={createMode === 'dir' ? t.newFolder : t.newFile}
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

          {entries.length === 0 ? (
            <div className="py-16 text-center text-sm" style={{ color: 'var(--os-muted)' }}>
              {t.emptyFolder}
            </div>
          ) : (
            <div className="space-y-2">
              {entries.map((entry) => (
                <div
                  key={entry.path}
                  className="p-3 rounded-2xl flex items-center gap-3"
                  style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (entry.type === 'dir') setPath(entry.path);
                      else setOpenFile(entry.path);
                    }}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div
                      className="w-10 h-10 rounded-xl grid place-items-center shrink-0"
                      style={{
                        background: entry.type === 'dir' ? 'var(--accent-soft)' : 'var(--os-chip)',
                        color: entry.type === 'dir' ? 'var(--accent)' : 'var(--os-muted)',
                      }}
                    >
                      {entry.type === 'dir' ? <Folder className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold truncate">{entry.name}</div>
                      <div className="text-[11px] tabular-nums" style={{ color: 'var(--os-muted)' }}>
                        {entry.type === 'dir' ? 'dir' : `${entry.size} B`}
                      </div>
                    </div>
                  </button>
                  {!['/home', '/home/user', '/etc'].includes(entry.path) && (
                    <button
                      type="button"
                      onClick={() => removeEntry(entry.path)}
                      className="w-9 h-9 rounded-full grid place-items-center hover:bg-rose-500/15 hover:text-rose-400 shrink-0 cursor-pointer"
                      style={{ color: 'var(--os-muted)' }}
                      aria-label={t.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </AppWindow>
  );
};
