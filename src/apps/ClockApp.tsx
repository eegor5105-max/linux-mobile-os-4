import React, { useEffect, useState } from 'react';
import { useOs } from '../context/OsContext';
import { APP_MAP } from '../lib/apps';
import { AppWindow } from '../components/AppWindow';

function formatMs(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const tenths = Math.floor((ms % 1000) / 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export const ClockApp: React.FC = () => {
  const { settings, pushNotification, t } = useOs();
  const [tab, setTab] = useState<'stopwatch' | 'timer' | 'world'>('stopwatch');

  // Stopwatch
  const [swMs, setSwMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);

  useEffect(() => {
    if (!swRunning) return;
    const start = Date.now() - swMs;
    const id = window.setInterval(() => setSwMs(Date.now() - start), 80);
    return () => window.clearInterval(id);
  }, [swRunning]);

  // Timer
  const [timerSec, setTimerSec] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    if (timerSec <= 0) {
      setTimerRunning(false);
      pushNotification(APP_MAP.clock.name[settings.lang], t.timerDone, 'clock');
      return;
    }
    const id = window.setTimeout(() => setTimerSec((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [pushNotification, settings.lang, t.timerDone, timerRunning, timerSec]);

  // World clock
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (tab !== 'world') return;
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [tab]);

  const zones = [
    { city: settings.lang === 'en' ? 'Moscow' : 'Москва', tz: 'Europe/Moscow' },
    { city: settings.lang === 'en' ? 'London' : 'Лондон', tz: 'Europe/London' },
    { city: settings.lang === 'en' ? 'New York' : 'Нью-Йорк', tz: 'America/New_York' },
    { city: settings.lang === 'en' ? 'Tokyo' : 'Токио', tz: 'Asia/Tokyo' },
  ];

  return (
    <AppWindow appId="clock" title={APP_MAP.clock.name[settings.lang]}>
      <div className="p-4 flex-1 overflow-y-auto space-y-5">
        <div
          className="grid grid-cols-3 p-1 rounded-2xl gap-1"
          style={{ background: 'var(--os-chip)' }}
        >
          {(['stopwatch', 'timer', 'world'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className="h-10 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              style={{
                background: tab === k ? 'var(--accent)' : 'transparent',
                color: tab === k ? '#04101e' : 'var(--os-text)',
              }}
            >
              {k === 'stopwatch' ? t.stopwatch : k === 'timer' ? t.timer : t.worldClock}
            </button>
          ))}
        </div>

        {tab === 'stopwatch' && (
          <div className="space-y-5 text-center">
            <div
              className="rounded-3xl py-10 font-display text-5xl sm:text-6xl font-bold tabular-nums"
              style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
            >
              {formatMs(swMs)}
            </div>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => (swRunning ? setLaps((l) => [swMs, ...l]) : setSwMs(0))}
                className="h-12 px-6 rounded-full text-sm font-semibold cursor-pointer"
                style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
              >
                {swRunning ? t.lap : t.reset}
              </button>
              <button
                type="button"
                onClick={() => setSwRunning((r) => !r)}
                className="h-12 px-8 rounded-full text-sm font-bold cursor-pointer"
                style={{ background: 'var(--accent)', color: '#04101e' }}
              >
                {swRunning ? t.pause : t.start}
              </button>
            </div>
            {laps.length > 0 && (
              <div
                className="rounded-2xl divide-y max-h-56 overflow-y-auto text-sm tabular-nums"
                style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
              >
                {laps.map((ms, idx) => (
                  <div key={idx} className="px-4 py-3 flex justify-between" style={{ borderColor: 'var(--os-border)' }}>
                    <span style={{ color: 'var(--os-muted)' }}>#{laps.length - idx}</span>
                    <span className="font-mono-code font-semibold">{formatMs(ms)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'timer' && (
          <div className="space-y-5 text-center">
            <div
              className="rounded-3xl py-10 font-display text-6xl font-bold tabular-nums"
              style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
            >
              {String(Math.floor(timerSec / 60)).padStart(2, '0')}:{String(timerSec % 60).padStart(2, '0')}
            </div>
            <div className="flex justify-center gap-2">
              {[30, 60, 180, 300].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSec(s);
                  }}
                  className="px-4 h-10 rounded-full text-xs font-semibold tabular-nums cursor-pointer"
                  style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
                >
                  {s >= 60 ? `${s / 60}m` : `${s}s`}
                </button>
              ))}
            </div>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerSec(60);
                }}
                className="h-12 px-6 rounded-full text-sm font-semibold cursor-pointer"
                style={{ background: 'var(--os-chip)', border: '1px solid var(--os-border)' }}
              >
                {t.reset}
              </button>
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                className="h-12 px-8 rounded-full text-sm font-bold cursor-pointer"
                style={{ background: 'var(--accent)', color: '#04101e' }}
              >
                {timerRunning ? t.pause : t.start}
              </button>
            </div>
          </div>
        )}

        {tab === 'world' && (
          <div className="space-y-2.5">
            {zones.map((z) => {
              const str = now.toLocaleTimeString(settings.lang === 'en' ? 'en-US' : 'ru-RU', {
                timeZone: z.tz,
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <div
                  key={z.tz}
                  className="p-4 rounded-2xl flex items-center justify-between"
                  style={{ background: 'var(--os-card)', border: '1px solid var(--os-border)' }}
                >
                  <div>
                    <div className="font-semibold text-sm">{z.city}</div>
                    <div className="text-xs" style={{ color: 'var(--os-muted)' }}>{z.tz}</div>
                  </div>
                  <div className="font-display text-2xl font-bold tabular-nums">{str}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppWindow>
  );
};
