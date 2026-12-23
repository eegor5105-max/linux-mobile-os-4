import React, { useEffect, useRef, useState } from 'react';
import { Battery, BatteryCharging, BellOff, Bluetooth, Plane, Wifi, WifiOff } from 'lucide-react';
import { useOs } from '../context/OsContext';

function getTimeStr(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export const StatusBar: React.FC = () => {
  const { setShadeOpen, shade, battery, locked, activeApp, settings } = useOs();
  const [time, setTime] = useState(getTimeStr);
  const startY = useRef(0);

  useEffect(() => {
    const id = window.setInterval(() => setTime(getTimeStr()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  const useDarkText = !locked && settings.theme === 'light' && activeApp !== null;

  return (
    <button
      type="button"
      onClick={() => setShadeOpen(true)}
      onTouchStart={(e) => { startY.current = e.touches[0].clientY; }}
      onTouchEnd={(e) => {
        if (e.changedTouches[0].clientY - startY.current > 28) setShadeOpen(true);
      }}
      className={`fixed top-0 left-0 right-0 h-9 z-[450] px-4 sm:px-6 flex items-center justify-between text-xs font-semibold cursor-pointer transition-colors ${
        useDarkText
          ? 'text-slate-900 bg-white/60 backdrop-blur-md'
          : 'text-slate-50 bg-gradient-to-b from-black/45 to-transparent drop-shadow-sm'
      }`}
      aria-label="Open Control Center"
    >
      <div className="flex items-center gap-2 tabular-nums">
        <span>{time}</span>
        {shade.dnd && <BellOff className="w-3.5 h-3.5 opacity-85" />}
      </div>
      <div className="flex items-center gap-2 tabular-nums">
        {shade.aero ? (
          <Plane className="w-3.5 h-3.5" />
        ) : shade.wifi ? (
          <Wifi className="w-3.5 h-3.5" />
        ) : (
          <WifiOff className="w-3.5 h-3.5 opacity-60" />
        )}
        {shade.bt && !shade.aero && <Bluetooth className="w-3.5 h-3.5 opacity-90" />}
        <span className="flex items-center gap-1">
          {battery.charging ? (
            <BatteryCharging className="w-4 h-4 text-emerald-400" />
          ) : (
            <Battery className="w-4 h-4" />
          )}
          <span>{battery.level}%</span>
        </span>
      </div>
    </button>
  );
};
