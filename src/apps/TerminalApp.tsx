import React, { useEffect, useRef, useState } from 'react';
import { CornerDownLeft } from 'lucide-react';
import { useOs } from '../context/OsContext';
import { APP_MAP } from '../lib/apps';
import { listDir, normalizePath } from '../lib/vfs';
import { AppWindow } from '../components/AppWindow';
import { AppId } from '../types/os';

export const TerminalApp: React.FC = () => {
  const { vfs, setVfs, cwd, setCwd, openTabs, openApp, settings, notes, battery } = useOs();
  const [lines, setLines] = useState<string[]>([
    'Linux Mobile OS 4.0 LTS (WebShell 4.0)',
    'Введите help для списка команд · VFS общая с «Файлами» и «Заметками».',
    '',
  ]);
  const [cmdInput, setCmdInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines.length]);

  const append = (text: string) => {
    setLines((prev) => [...prev, text]);
  };

  const execute = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    append(`${cwd} $ ${trimmed}`);

    // Support echo "text" > file
    const echoRedirect = trimmed.match(/^echo\s+(.+?)\s*>\s*(\S+)$/);
    if (echoRedirect) {
      const content = echoRedirect[1].replace(/^["']|["']$/g, '');
      const target = normalizePath(echoRedirect[2], cwd);
      setVfs((prev) => ({
        ...prev,
        [target]: { type: 'file', content, updatedAt: Date.now() },
      }));
      append(`wrote ${content.length} bytes to ${target}`);
      return;
    }

    const [cmd, ...args] = trimmed.split(/\s+/);
    const arg = args.join(' ');

    switch (cmd) {
      case 'help':
        append(
          'Commands: help, ls, cd, pwd, cat, mkdir, touch, rm, echo, uname, neofetch, whoami, date, open <app>, clear',
        );
        break;
      case 'clear':
        setLines([]);
        break;
      case 'pwd':
        append(cwd);
        break;
      case 'whoami':
        append(settings.userName || 'user');
        break;
      case 'date':
        append(new Date().toString());
        break;
      case 'uname':
        append('Linux Mobile OS 4.0.0-aurora aarch64 WebShell');
        break;
      case 'neofetch': {
        const filesCount = Object.values(vfs).filter((n) => n.type === 'file').length;
        append(
          [
            `OS: Linux Mobile OS 4.0 LTS`,
            `Shell: WebShell 4.0`,
            `Theme: ${settings.theme} / ${settings.accent}`,
            `AI: Luna AI 2.0 + Lumen`,
            `Notes: ${notes.length} · VFS files: ${filesCount}`,
            `Open tabs: ${openTabs.length} · Battery: ${battery.level}%`,
          ].join('\n'),
        );
        break;
      }
      case 'ls': {
        const target = normalizePath(arg || cwd, cwd);
        const node = vfs[target];
        if (!node || node.type !== 'dir') {
          append(`ls: cannot access '${target}': Not a directory`);
          break;
        }
        const entries = listDir(vfs, target);
        append(
          entries.length
            ? entries.map((e) => (e.type === 'dir' ? `${e.name}/` : e.name)).join('  ')
            : '(empty)',
        );
        break;
      }
      case 'cd': {
        const target = normalizePath(arg || '/home/user', cwd);
        const node = vfs[target];
        if (!node || node.type !== 'dir') {
          append(`cd: ${target}: No such directory`);
        } else {
          setCwd(target);
        }
        break;
      }
      case 'cat': {
        if (!arg) {
          append('cat: missing file operand');
          break;
        }
        const target = normalizePath(arg, cwd);
        const node = vfs[target];
        if (!node) append(`cat: ${target}: No such file`);
        else if (node.type === 'dir') append(`cat: ${target}: Is a directory`);
        else append(node.content || '');
        break;
      }
      case 'mkdir': {
        if (!arg) {
          append('mkdir: missing operand');
          break;
        }
        const target = normalizePath(arg, cwd);
        setVfs((prev) => ({ ...prev, [target]: { type: 'dir', updatedAt: Date.now() } }));
        append(`created directory ${target}`);
        break;
      }
      case 'touch': {
        if (!arg) {
          append('touch: missing file operand');
          break;
        }
        const target = normalizePath(arg, cwd);
        setVfs((prev) => ({
          ...prev,
          [target]: prev[target] ?? { type: 'file', content: '', updatedAt: Date.now() },
        }));
        append(`touched ${target}`);
        break;
      }
      case 'rm': {
        if (!arg) {
          append('rm: missing operand');
          break;
        }
        const target = normalizePath(arg, cwd);
        if (!vfs[target]) {
          append(`rm: cannot remove '${target}': No such file or directory`);
          break;
        }
        if (target === '/' || target === '/home' || target === '/home/user') {
          append(`rm: refusing to remove system directory '${target}'`);
          break;
        }
        setVfs((prev) => {
          const next = { ...prev };
          for (const key of Object.keys(next)) {
            if (key === target || key.startsWith(target + '/')) delete next[key];
          }
          return next;
        });
        append(`removed ${target}`);
        break;
      }
      case 'echo':
        append(arg);
        break;
      case 'open': {
        const valid = Object.keys(APP_MAP) as AppId[];
        if (valid.includes(arg as AppId)) {
          openApp(arg as AppId);
          append(`launched ${arg}`);
        } else {
          append(`open: unknown app. Available: ${valid.join(', ')}`);
        }
        break;
      }
      default:
        append(`webshell: command not found: ${cmd}`);
    }
  };

  return (
    <AppWindow
      appId="terminal"
      title={APP_MAP.terminal.name[settings.lang]}
      subtitle={`WebShell 4.0 · ${cwd}`}
    >
      <div className="flex-1 flex flex-col p-4 gap-3 min-h-0">
        <div className="flex-1 overflow-y-auto rounded-2xl bg-[#040914] border border-white/10 p-4 font-mono-code text-xs sm:text-[13px] leading-relaxed text-sky-300 whitespace-pre-wrap">
          {lines.map((line, i) => (
            <div key={i} className={line.startsWith('/') && line.includes(' $ ') ? 'text-emerald-300 mt-1' : ''}>
              {line}
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            execute(cmdInput);
            setCmdInput('');
          }}
          className="flex items-center gap-2 shrink-0"
        >
          <input
            value={cmdInput}
            onChange={(e) => setCmdInput(e.target.value)}
            placeholder="ls, cd, cat, neofetch..."
            className="flex-1 h-11 px-4 rounded-xl font-mono-code text-sm outline-none"
            style={{
              background: 'var(--os-input)',
              border: '1px solid var(--os-border)',
              color: 'var(--os-text)',
            }}
            autoComplete="off"
          />
          <button
            type="submit"
            className="w-11 h-11 rounded-xl grid place-items-center shrink-0 transition-transform active:scale-90 cursor-pointer"
            style={{ background: 'var(--accent)', color: '#04101e' }}
            aria-label="Run command"
          >
            <CornerDownLeft className="w-4 h-4" />
          </button>
        </form>
      </div>
    </AppWindow>
  );
};
