import React from 'react';

function renderInline(line: string, keyPrefix: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`${keyPrefix}-b-${i++}`} className="font-semibold">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={`${keyPrefix}-c-${i++}`}
          className="font-mono-code text-[0.88em] px-1.5 py-0.5 rounded bg-black/15 dark:bg-white/12"
        >
          {token.slice(1, -1)}
        </code>,
      );
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts;
}

export const MarkdownText: React.FC<{ text: string; className?: string }> = ({ text, className = '' }) => {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let inCode = false;
  let codeLines: string[] = [];

  lines.forEach((line, idx) => {
    if (line.trim().startsWith('```')) {
      if (inCode) {
        blocks.push(
          <pre
            key={`pre-${idx}`}
            className="font-mono-code text-xs leading-relaxed p-3 rounded-xl bg-slate-950 text-sky-300 overflow-x-auto my-2 border border-white/10"
          >
            <code>{codeLines.join('\n')}</code>
          </pre>,
        );
        codeLines = [];
        inCode = false;
      } else {
        inCode = true;
      }
      return;
    }
    if (inCode) {
      codeLines.push(line);
      return;
    }
    if (!line.trim()) {
      blocks.push(<div key={`sp-${idx}`} className="h-1.5" />);
      return;
    }
    if (line.startsWith('# ')) {
      blocks.push(
        <div key={`h1-${idx}`} className="font-display font-bold text-base mb-1">
          {renderInline(line.slice(2), `h1-${idx}`)}
        </div>,
      );
      return;
    }
    if (/^[-*•]\s+/.test(line.trim())) {
      blocks.push(
        <div key={`li-${idx}`} className="flex items-start gap-2 my-0.5">
          <span className="opacity-60 select-none">•</span>
          <span>{renderInline(line.trim().replace(/^[-*•]\s+/, ''), `li-${idx}`)}</span>
        </div>,
      );
      return;
    }
    blocks.push(
      <div key={`p-${idx}`} className="leading-relaxed">
        {renderInline(line, `p-${idx}`)}
      </div>,
    );
  });

  if (inCode && codeLines.length > 0) {
    blocks.push(
      <pre
        key="pre-tail"
        className="font-mono-code text-xs leading-relaxed p-3 rounded-xl bg-slate-950 text-sky-300 overflow-x-auto my-2 border border-white/10"
      >
        <code>{codeLines.join('\n')}</code>
      </pre>,
    );
  }

  return <div className={`space-y-0.5 break-words ${className}`}>{blocks}</div>;
};
