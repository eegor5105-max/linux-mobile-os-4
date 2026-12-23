import React from 'react';
import { WALLPAPER_PRESETS } from '../lib/apps';
import { useOs } from '../context/OsContext';

export const WallpaperLayer: React.FC = () => {
  const { settings, customWallpaperUrl, brightness, shade } = useOs();

  const preset = WALLPAPER_PRESETS.find((w) => w.id === settings.wallpaper);
  const bgUrl =
    settings.wallpaper === 'custom' && customWallpaperUrl
      ? customWallpaperUrl
      : preset?.imageUrl;

  const cssClass = bgUrl ? '' : preset?.cssClass || 'wp-indigo';

  return (
    <>
      <div
        className={`fixed inset-0 z-0 bg-cover bg-center transition-all duration-500 ${cssClass}`}
        style={bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined}
        aria-hidden="true"
      >
        <div
          className={`absolute inset-0 pointer-events-none transition-colors duration-300 ${
            settings.theme === 'light'
              ? 'bg-gradient-to-b from-white/25 via-transparent to-white/35'
              : 'bg-gradient-to-b from-slate-950/35 via-transparent to-slate-950/55'
          }`}
        />
      </div>

      {/* Screen brightness dimmer */}
      <div
        className="fixed inset-0 z-[900] pointer-events-none bg-black transition-opacity duration-150"
        style={{ opacity: ((100 - brightness) / 100) * 0.7 }}
        aria-hidden="true"
      />

      {/* Simulated screen torch glow */}
      <div
        className={`fixed inset-0 z-[880] pointer-events-none transition-opacity duration-300 ${
          shade.torch ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ boxShadow: 'inset 0 0 140px rgba(254, 249, 195, 0.75)' }}
        aria-hidden="true"
      />
    </>
  );
};
