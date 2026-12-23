import React, { useEffect, useState } from 'react';
import { useOs } from '../context/OsContext';

export const BootScreen: React.FC = () => {
  const { booting, finishBoot } = useOs();
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!booting) {
      setPhase(0);
      return;
    }
    const t1 = window.setTimeout(() => setPhase(1), 120);
    const t2 = window.setTimeout(() => setPhase(2), 700);
    const t3 = window.setTimeout(() => setPhase(3), 1350);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [booting]);

  return (
    <button
      type="button"
      onClick={finishBoot}
      className={`fixed inset-0 z-[999] bg-[#02050b] flex flex-col items-center justify-center cursor-pointer transition-all duration-500 ${
        booting ? 'opacity-100 visible scale-100' : 'opacity-0 invisible pointer-events-none scale-105'
      }`}
      aria-label="Skip boot screen"
    >
      <div className="relative flex items-center justify-center h-36 w-full">
        <div
          className={`absolute rounded-full border-2 border-white/90 transition-all duration-700 ease-out ${
            phase === 0
              ? 'w-28 h-10 opacity-0 scale-50'
              : phase === 1
                ? 'w-32 h-11 opacity-100 scale-100 shadow-[0_0_32px_rgba(129,140,248,0.85)]'
                : phase === 2
                  ? 'w-24 h-24 opacity-100 scale-100 border-4 shadow-[0_0_40px_rgba(56,189,248,0.85)]'
                  : 'w-24 h-24 opacity-0 scale-50'
          }`}
        />
        <div
          className={`font-display text-center transition-all duration-700 ease-out ${
            phase >= 3 ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-3 scale-95'
          }`}
        >
          <div className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-50">
            Linux Mobile <span style={{ color: 'var(--accent)' }}>OS</span>
          </div>
          <div className="text-xs text-slate-400 mt-1.5 tracking-widest tabular-nums">
            4.0 LTS
          </div>
          <div
            className="h-0.5 mx-auto mt-3 rounded-full transition-all duration-700"
            style={{
              width: phase >= 3 ? '132px' : '0px',
              background: 'linear-gradient(90deg, transparent, var(--accent), transparent)',
            }}
          />
        </div>
      </div>

      {/* Minimalist Tux emblem */}
      <div
        className={`absolute bottom-10 transition-all duration-700 ${
          phase >= 3 ? 'opacity-90 translate-y-0' : 'opacity-0 translate-y-2'
        }`}
      >
        <svg width="42" height="48" viewBox="0 0 120 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <ellipse cx="60" cy="78" rx="38" ry="48" fill="#1e293b" />
          <ellipse cx="60" cy="40" rx="26" ry="28" fill="#1e293b" />
          <ellipse cx="60" cy="84" rx="25" ry="34" fill="#f8fafc" />
          <ellipse cx="50" cy="36" rx="7" ry="10" fill="#f8fafc" />
          <ellipse cx="70" cy="36" rx="7" ry="10" fill="#f8fafc" />
          <circle cx="52" cy="37" r="3.5" fill="#020617" />
          <circle cx="68" cy="37" r="3.5" fill="#020617" />
          <path d="M46 46 Q60 39 74 46 Q60 59 46 46 Z" fill="#f59e0b" />
          <ellipse cx="38" cy="124" rx="18" ry="9" fill="#f59e0b" />
          <ellipse cx="82" cy="124" rx="18" ry="9" fill="#f59e0b" />
        </svg>
      </div>
    </button>
  );
};
