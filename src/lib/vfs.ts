import { NoteItem, VfsMap } from '../types/os';

export function normalizePath(path: string, cwd = '/'): string {
  const combined = path.startsWith('/') ? path : `${cwd}/${path}`;
  const parts = combined.split('/').filter(Boolean);
  const stack: string[] = [];
  for (const p of parts) {
    if (p === '.') continue;
    if (p === '..') stack.pop();
    else stack.push(p);
  }
  return '/' + stack.join('/');
}

export function parentPath(path: string): string {
  const norm = normalizePath(path);
  if (norm === '/') return '/';
  const idx = norm.lastIndexOf('/');
  return idx <= 0 ? '/' : norm.slice(0, idx);
}

export function baseName(path: string): string {
  const norm = normalizePath(path);
  if (norm === '/') return '/';
  return norm.slice(norm.lastIndexOf('/') + 1);
}

export function slugifyNoteFile(title: string, id: string): string {
  const clean = title
    .toLowerCase()
    .trim()
    .replace(/[^a-zа-яё0-9]+/gi, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
  return `${clean || 'note'}_${id.slice(-4)}.md`;
}

export function createInitialVfs(): VfsMap {
  const now = Date.now();
  return {
    '/': { type: 'dir', updatedAt: now },
    '/etc': { type: 'dir', updatedAt: now },
    '/etc/os-release': {
      type: 'file',
      updatedAt: now,
      content: [
        'NAME="Linux Mobile OS"',
        'VERSION="4.0 LTS (Aurora)"',
        'ID=linuxmobile',
        'PRETTY_NAME="Linux Mobile OS 4.0"',
        'SHELL="WebShell 4.0"',
        'AI_CORE="Luna AI 2.0 + Lumen"',
      ].join('\n'),
    },
    '/home': { type: 'dir', updatedAt: now },
    '/home/user': { type: 'dir', updatedAt: now },
    '/home/user/notes': { type: 'dir', updatedAt: now },
    '/home/user/documents': { type: 'dir', updatedAt: now },
    '/home/user/pictures': { type: 'dir', updatedAt: now },
    '/home/user/documents/welcome.txt': {
      type: 'file',
      updatedAt: now,
      content:
        'Добро пожаловать в Linux Mobile OS 4.0!\n\n' +
        'Файловая система общая для Терминала, приложения «Файлы» и Заметок.\n' +
        'Попробуйте команды: ls, cd notes, cat welcome.txt, mkdir test, touch hello.txt',
    },
    '/home/user/documents/changelog.md': {
      type: 'file',
      updatedAt: now,
      content:
        '# Linux Mobile OS 4.0\n\n' +
        '- Общая виртуальная ФС (Терминал + Файлы + Заметки)\n' +
        '- Luna AI 2.0 с гибридным ИИ и офлайн-ядром Lumen\n' +
        '- Центр уведомлений и живая погода Open-Meteo\n' +
        '- LinuStore с установкой и удалением приложений\n' +
        '- Обои и кэш в IndexedDB',
    },
    '/home/user/pictures/aurora_peaks.info': {
      type: 'file',
      updatedAt: now,
      content: 'Wallpaper: Aurora Peaks (9:16)\nPath: Built-in System Theme',
    },
  };
}

export function listDir(vfs: VfsMap, dirPath: string): Array<{ name: string; path: string; type: 'dir' | 'file'; size: number; updatedAt: number }> {
  const norm = normalizePath(dirPath);
  const prefix = norm === '/' ? '/' : norm + '/';
  const results: Array<{ name: string; path: string; type: 'dir' | 'file'; size: number; updatedAt: number }> = [];

  for (const [p, node] of Object.entries(vfs)) {
    if (p === norm || !p.startsWith(prefix)) continue;
    const rest = p.slice(prefix.length);
    if (!rest.includes('/')) {
      results.push({
        name: rest,
        path: p,
        type: node.type,
        size: node.type === 'file' ? (node.content?.length ?? 0) : 0,
        updatedAt: node.updatedAt,
      });
    }
  }

  return results.sort((a, b) => {
    if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

export function syncNotesToVfs(vfs: VfsMap, notes: NoteItem[]): VfsMap {
  const next: VfsMap = { ...vfs };
  if (!next['/home/user/notes']) {
    next['/home/user/notes'] = { type: 'dir', updatedAt: Date.now() };
  }
  // Remove old note files previously managed in /home/user/notes
  for (const key of Object.keys(next)) {
    if (key.startsWith('/home/user/notes/') && key.endsWith('.md')) {
      delete next[key];
    }
  }
  for (const note of notes) {
    const filePath = `/home/user/notes/${slugifyNoteFile(note.title, note.id)}`;
    next[filePath] = {
      type: 'file',
      content: `# ${note.title}\n\n${note.content}`,
      updatedAt: note.updatedAt,
    };
  }
  return next;
}
