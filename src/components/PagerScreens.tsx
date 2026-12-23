import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, Search, Sparkles } from 'lucide-react';
import { useOs } from '../context/OsContext';
import { APP_CATALOG } from '../lib/apps';
import { getWeatherLabel } from '../lib/i18n';
import { AppId, NewsCategory } from '../types/os';
import { AppIcon } from './AppIcon';

export const PagerScreens: React.FC = () => {
  const {
    settings,
    pageIndex,
    setPageIndex,
    pagerScrollSignal,
    openApp,
    launchLuna,
    weather,
    weatherLoading,
    refreshWeather,
    newsByCat,
    newsCat,
    setNewsCat,
    newsStatus,
    refreshNews,
    notes,
    chats,
    t,
  } = useOs();

  const pagerRef = useRef<HTMLDivElement>(null);
  const [appQuery, setAppQuery] = useState('');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  // Scroll cleanly on mount & programmatic navigation
  useEffect(() => {
    const el = pagerRef.current;
    if (!el) return;
    el.scrollTo({ left: pagerScrollSignal.idx * el.clientWidth, behavior: pagerScrollSignal.seq === 0 ? 'auto' : 'smooth' });
  }, [pagerScrollSignal]);

  // Keep page aligned on viewport resize
  useEffect(() => {
    const onResize = () => {
      const el = pagerRef.current;
      if (!el) return;
      el.scrollLeft = pageIndex * el.clientWidth;
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [pageIndex]);

  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const locale = settings.lang === 'en' ? 'en-US' : 'ru-RU';
  const dateRaw = now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'short' });
  const dateStr = dateRaw.charAt(0).toUpperCase() + dateRaw.slice(1);

  const installedApps = APP_CATALOG.filter((a) => settings.installedApps.includes(a.id));
  const filteredApps = installedApps.filter((a) => {
    const q = appQuery.toLowerCase().trim();
    if (!q) return true;
    return a.name[settings.lang].toLowerCase().includes(q) || a.searchKeywords.includes(q);
  });

  const articles = newsByCat[newsCat] || [];
  const totalUnread = chats.reduce((acc, c) => acc + c.unread, 0);

  const newsStatusText =
    newsStatus === 'loading'
      ? t.newsLoading
      : newsStatus === 'online'
        ? t.newsOnline
        : newsStatus === 'cached'
          ? t.newsOffline
          : newsStatus === 'airplane'
            ? t.newsAirplane
            : t.newsUnavailable;

  const homeTiles: AppId[] = ['luna', 'messenger', 'notes', 'files', 'terminal', 'settings'];

  return (
    <>
      <div
        ref={pagerRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (!el.clientWidth) return;
          const idx = Math.round(el.scrollLeft / el.clientWidth);
          if (idx !== pageIndex) setPageIndex(idx);
        }}
        className="fixed inset-0 z-[100] flex overflow-x-auto snap-x snap-mandatory no-scrollbar pt-11 pb-24"
      >
        {/* Page 0: News */}
        <section className="w-screen h-full shrink-0 snap-start overflow-y-auto no-scrollbar px-4 sm:px-6 pb-8">
          <div className="max-w-4xl mx-auto space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="os-glass px-4 py-2 rounded-full font-display text-lg font-bold">
                {t.news}
              </h2>
              <button
                type="button"
                onClick={() => void refreshNews(newsCat)}
                className="os-glass h-10 px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${newsStatus === 'loading' ? 'animate-spin' : ''}`} />
                <span>{t.refresh}</span>
              </button>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {([
                ['main', t.newsMain],
                ['tech', t.newsTech],
                ['world', t.newsWorld],
              ] as Array<[NewsCategory, string]>).map(([cat, label]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setNewsCat(cat)}
                  className="px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  style={{
                    background: newsCat === cat ? 'var(--accent)' : 'var(--os-card)',
                    color: newsCat === cat ? '#04101e' : 'var(--os-text)',
                    border: newsCat === cat ? '1px solid transparent' : '1px solid var(--os-border)',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs px-1" style={{ color: 'rgba(248,250,252,0.88)' }}>
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{
                  background:
                    newsStatus === 'online'
                      ? '#22c55e'
                      : newsStatus === 'loading'
                        ? 'var(--accent)'
                        : '#f59e0b',
                }}
              />
              <span>{newsStatusText}</span>
            </div>

            {articles.length === 0 ? (
              <div className="os-glass rounded-3xl p-6 text-sm flex flex-col items-start gap-3" style={{ color: 'var(--os-muted)' }}>
                <p>
                  {newsStatus === 'loading'
                    ? t.newsLoading
                    : newsStatus === 'airplane'
                      ? t.newsAirplane
                      : t.newsEmptyOffline}
                </p>
                {newsStatus !== 'loading' && (
                  <button
                    type="button"
                    onClick={() => void refreshNews(newsCat)}
                    className="h-10 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
                    style={{ background: 'var(--accent)', color: '#04101e' }}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{t.refresh}</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {articles.map((item, idx) => (
                  <a
                    key={`${item.link}-${idx}`}
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="os-glass rounded-3xl p-4 flex flex-col gap-2 transition-transform active:scale-[0.98]"
                  >
                    <div className="text-[11px] font-medium" style={{ color: 'var(--accent)' }}>
                      {item.source}
                    </div>
                    <div className="font-semibold text-sm leading-snug">{item.title}</div>
                    {item.description && (
                      <div className="text-xs line-clamp-2 leading-relaxed" style={{ color: 'var(--os-muted)' }}>
                        {item.description}
                      </div>
                    )}
                    <div className="mt-auto pt-1 flex items-center justify-between text-[11px]" style={{ color: 'var(--os-muted)' }}>
                      <span className="truncate max-w-[70%]">{item.pubDate}</span>
                      <span className="font-semibold" style={{ color: 'var(--accent)' }}>{t.readMore} →</span>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Page 1: Home */}
        <section className="w-screen h-full shrink-0 snap-start overflow-y-auto no-scrollbar px-4 sm:px-6 pb-8">
          <div className="max-w-4xl mx-auto space-y-4">
            {/* Hero Clock + Live Weather */}
            <div className="os-glass rounded-3xl p-5 sm:p-6 flex items-center justify-between gap-4">
              <div>
                <div className="font-display text-5xl sm:text-6xl font-bold tracking-tight tabular-nums leading-none">
                  {timeStr}
                </div>
                <div className="text-xs sm:text-sm mt-2" style={{ color: 'var(--os-muted)' }}>
                  {dateStr}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void refreshWeather()}
                className="text-right cursor-pointer transition-transform active:scale-95"
              >
                <div
                  className="font-display text-3xl sm:text-4xl font-bold tabular-nums leading-none"
                  style={{ color: 'var(--accent)' }}
                >
                  {weather ? `${weather.temp > 0 ? `+${weather.temp}` : weather.temp}°` : weatherLoading ? '…' : '—'}
                </div>
                <div className="text-xs sm:text-sm font-medium mt-1.5">
                  {weather?.city || settings.city}
                </div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--os-muted)' }}>
                  {weather
                    ? weather.offline
                      ? `${getWeatherLabel(weather.code, settings.lang)} · ${t.weatherCached}`
                      : getWeatherLabel(weather.code, settings.lang)
                    : t.refresh}
                </div>
              </button>
            </div>

            {/* Quick App Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {homeTiles.map((id) => {
                const app = APP_CATALOG.find((a) => a.id === id);
                if (!app) return null;
                const badge = id === 'messenger' && totalUnread > 0 ? totalUnread : 0;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => (id === 'luna' ? launchLuna() : openApp(id))}
                    className="os-glass rounded-3xl p-4 flex items-center gap-3.5 text-left transition-transform active:scale-95 cursor-pointer relative"
                  >
                    <AppIcon appId={id} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-sm truncate">{app.name[settings.lang]}</div>
                      <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--os-muted)' }}>
                        {id === 'notes'
                          ? `${notes.length}`
                          : id === 'messenger'
                            ? badge > 0
                              ? `${badge} new`
                              : `${chats.length}`
                            : id === 'luna'
                              ? 'Gemini'
                              : ''}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Quick Assistant Bar */}
            <button
              type="button"
              onClick={() => launchLuna()}
              className="os-glass w-full rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-transform active:scale-[0.98] cursor-pointer"
            >
              <span className="flex items-center gap-2.5 text-sm" style={{ color: 'var(--os-muted)' }}>
                <Sparkles className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                {t.lunaPlaceholder}
              </span>
              <span className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                Luna AI 2.0
              </span>
            </button>
          </div>
        </section>

        {/* Page 2: Apps Drawer */}
        <section className="w-screen h-full shrink-0 snap-start overflow-y-auto no-scrollbar px-4 sm:px-6 pb-8">
          <div className="max-w-4xl mx-auto space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="os-glass px-4 py-2 rounded-full font-display text-lg font-bold">
                {t.apps}
              </h2>
              <button
                type="button"
                onClick={() => openApp('store')}
                className="os-glass h-10 px-4 rounded-full text-xs font-semibold cursor-pointer"
              >
                LinuStore
              </button>
            </div>

            <div className="relative">
              <Search
                className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--os-muted)' }}
              />
              <input
                value={appQuery}
                onChange={(e) => setAppQuery(e.target.value)}
                placeholder={t.searchApps}
                className="os-glass w-full h-12 pl-11 pr-4 rounded-2xl text-sm outline-none"
                style={{ color: 'var(--os-text)' }}
              />
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {filteredApps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => (app.id === 'luna' ? launchLuna() : openApp(app.id))}
                  className="os-glass rounded-3xl p-4 flex flex-col items-center gap-2.5 text-center transition-transform active:scale-92 cursor-pointer"
                >
                  <AppIcon appId={app.id} size="lg" />
                  <span className="text-xs font-semibold truncate max-w-full">
                    {app.name[settings.lang]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Page Indicator Dots */}
      <div className="fixed bottom-[72px] left-1/2 -translate-x-1/2 z-[200] flex items-center gap-2 pointer-events-none">
        {[0, 1, 2].map((idx) => (
          <span
            key={idx}
            className="h-1.5 rounded-full transition-all duration-300"
            style={{
              width: pageIndex === idx ? '22px' : '6px',
              background: pageIndex === idx ? 'var(--accent)' : 'rgba(255,255,255,0.45)',
            }}
          />
        ))}
      </div>
    </>
  );
};
