import React, { useState } from 'react';
import { History, Trash2 } from 'lucide-react';
import { useOs } from '../context/OsContext';
import { APP_MAP } from '../lib/apps';
import { evaluateMath } from '../lib/safeMath';
import { AppWindow } from '../components/AppWindow';

const KEYS = ['C', '(', ')', '/', '7', '8', '9', '*', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '=', '⌫'];

export const CalcApp: React.FC = () => {
  const { calcHistory, addCalcHistory, clearCalcHistory, settings, t } = useOs();
  const [expr, setExpr] = useState('0');
  const [showHist, setShowHist] = useState(false);

  const press = (k: string) => {
    if (k === 'C') {
      setExpr('0');
      return;
    }
    if (k === '⌫') {
      setExpr((prev) => (prev.length > 1 && prev !== 'Err' ? prev.slice(0, -1) : '0'));
      return;
    }
    if (k === '=') {
      const val = evaluateMath(expr);
      if (val === null) {
        setExpr('Err');
      } else {
        const resStr = String(val);
        addCalcHistory(expr, resStr);
        setExpr(resStr);
      }
      return;
    }
    setExpr((prev) => {
      if (prev === '0' && /[0-9(]/.test(k)) return k;
      if (prev === 'Err') return k;
      const last = prev[prev.length - 1];
      if ('+-*/'.includes(k) && '+-*/'.includes(last)) {
        return prev.slice(0, -1) + k;
      }
      return prev + k;
    });
  };

  return (
    <AppWindow
      appId="calc"
      title={APP_MAP.calc.name[settings.lang]}
      subtitle={`${t.calcHistory}: ${calcHistory.length}`}
      headerActions={
        <button
          type="button"
          onClick={() => setShowHist((v) => !v)}
          className="w-10 h-10 rounded-full grid place-items-center cursor-pointer"
          style={{
            background: showHist ? 'var(--accent-soft)' : 'var(--os-chip)',
            color: showHist ? 'var(--accent)' : 'var(--os-text)',
            border: '1px solid var(--os-border)',
          }}
          aria-label={t.calcHistory}
        >
          <History className="w-4 h-4" />
        </button>
      }
    >
      <div className="flex-1 flex flex-col p-4 gap-3 min-h-0 max-w-md mx-auto w-full justify-end">
        {showHist ? (
          <div
            className="flex-1 rounded-3xl p-4 overflow-y-auto space-y-2"
            style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold" style={{ color: 'var(--os-muted)' }}>
                {t.calcHistory}
              </span>
              {calcHistory.length > 0 && (
                <button
                  type="button"
                  onClick={clearCalcHistory}
                  className="text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  style={{ color: 'var(--accent)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t.clearHistory}
                </button>
              )}
            </div>
            {calcHistory.length === 0 ? (
              <div className="text-center text-xs py-12" style={{ color: 'var(--os-muted)' }}>
                —
              </div>
            ) : (
              calcHistory.map((item, idx) => (
                <button
                  key={`${item.time}-${idx}`}
                  type="button"
                  onClick={() => {
                    setExpr(item.result);
                    setShowHist(false);
                  }}
                  className="w-full p-3 rounded-2xl text-right cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
                  style={{ borderBottom: '1px solid var(--os-border)' }}
                >
                  <div className="text-xs tabular-nums" style={{ color: 'var(--os-muted)' }}>
                    {item.expr}
                  </div>
                  <div className="text-lg font-bold tabular-nums">{item.result}</div>
                </button>
              ))
            )}
          </div>
        ) : (
          <div
            className="rounded-3xl p-6 text-right font-display text-4xl sm:text-5xl font-bold tabular-nums overflow-x-auto no-scrollbar"
            style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
          >
            {expr}
          </div>
        )}

        <div className="grid grid-cols-4 gap-2.5">
          {KEYS.map((k) => {
            const isOp = '+-*/='.includes(k);
            const isEq = k === '=';
            return (
              <button
                key={k}
                type="button"
                onClick={() => press(k)}
                className="h-14 sm:h-16 rounded-2xl text-xl font-semibold tabular-nums transition-transform active:scale-92 cursor-pointer"
                style={
                  isEq
                    ? { background: 'var(--accent)', color: '#04101e' }
                    : isOp
                      ? { background: 'var(--accent-soft)', color: 'var(--accent)' }
                      : { background: 'var(--os-card)', border: '1px solid var(--os-border)' }
                }
              >
                {k}
              </button>
            );
          })}
        </div>
      </div>
    </AppWindow>
  );
};
