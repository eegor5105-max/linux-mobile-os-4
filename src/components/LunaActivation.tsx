import React from 'react';
import { Sparkles } from 'lucide-react';
import { useOs } from '../context/OsContext';

export const LunaActivation: React.FC = () => {
  const { lunaLaunching, settings } = useOs();

  return (
    <div
      className={`fixed inset-0 z-[860] flex flex-col items-center justify-center overflow-hidden pointer-events-none transition-all duration-300 ${
        lunaLaunching
          ? 'opacity-100 visible bg-slate-950/75 backdrop-blur-2xl'
          : 'opacity-0 invisible backdrop-blur-none'
      }`}
      aria-hidden="true"
    >
      <div
        className="absolute -bottom-1/3 left-[-20%] right-[-20%] h-4/5 blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse 55% 55% at 32% 85%, rgba(56,189,248,0.8) 0%, transparent 65%), radial-gradient(ellipse 55% 55% at 68% 80%, rgba(129,140,248,0.8) 0%, transparent 65%)',
          animation: lunaLaunching ? 'lunaAuroraRise 0.85s ease-out forwards' : 'none',
        }}
      />

      <div className="relative w-40 h-40 grid place-items-center">
        <div
          className="absolute inset-4 rounded-full border border-sky-400/70"
          style={{ animation: lunaLaunching ? 'lunaWaveOut 0.85s ease-out forwards' : 'none' }}
        />
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: 'conic-gradient(from 0deg, transparent 0deg, #38bdf8 95deg, #818cf8 190deg, transparent 300deg)',
            WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))',
            mask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))',
            animation: lunaLaunching ? 'lunaOrbit 0.85s ease-out forwards' : 'none',
          }}
        />
        <div className="w-20 h-20 rounded-full grid place-items-center bg-slate-900/90 border border-white/25 shadow-[0_0_50px_rgba(56,189,248,0.5)]">
          <Sparkles className="w-9 h-9 text-sky-300" />
        </div>
      </div>

      <div className="mt-5 text-center relative z-10">
        <div className="font-display text-2xl font-bold text-white tracking-tight">Luna AI 2.0</div>
        <div className="text-xs text-slate-300 mt-1">
          {settings.lang === 'en' ? 'Starting assistant…' : 'Запуск ассистента…'}
        </div>
      </div>
    </div>
  );
};
