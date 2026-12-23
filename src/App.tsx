/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Sparkles } from 'lucide-react';
import { OsProvider, useOs } from './context/OsContext';
import { WallpaperLayer } from './components/WallpaperLayer';
import { BootScreen } from './components/BootScreen';
import { StatusBar } from './components/StatusBar';
import { NotificationBanner } from './components/NotificationBanner';
import { ControlCenter } from './components/ControlCenter';
import { LockScreen } from './components/LockScreen';
import { PagerScreens } from './components/PagerScreens';
import { BottomNav } from './components/BottomNav';
import { RecentsOverlay } from './components/RecentsOverlay';
import { LunaActivation } from './components/LunaActivation';
import { LunaApp } from './apps/LunaApp';
import { MessengerApp } from './apps/MessengerApp';
import { NotesApp } from './apps/NotesApp';
import { TerminalApp } from './apps/TerminalApp';
import { FilesApp } from './apps/FilesApp';
import { CalcApp } from './apps/CalcApp';
import { StoreApp } from './apps/StoreApp';
import { ClockApp } from './apps/ClockApp';
import { MonitorApp } from './apps/MonitorApp';
import { SettingsApp } from './apps/SettingsApp';

function OsShell() {
  const { settings, locked, activeApp, launchLuna } = useOs();

  return (
    <main className="relative w-full h-full overflow-hidden select-none">
      <WallpaperLayer />
      <BootScreen />
      <StatusBar />
      <NotificationBanner />
      <ControlCenter />
      <LockScreen />

      <PagerScreens />

      {/* Floating Luna AI button */}
      {settings.showFab && !locked && !activeApp && (
        <button
          type="button"
          onClick={() => launchLuna()}
          className="fixed right-5 bottom-24 z-[320] w-14 h-14 rounded-full grid place-items-center text-white border border-white/25 shadow-[0_10px_30px_rgba(56,189,248,0.45)] anim-luna-float transition-transform active:scale-90 cursor-pointer"
          style={{ background: 'linear-gradient(135deg, #4f46e5, #0ea5e9, #8b5cf6)' }}
          aria-label="Launch Luna AI 2.0"
        >
          <Sparkles className="w-6 h-6" />
        </button>
      )}

      {/* App Layer */}
      <LunaApp />
      <MessengerApp />
      <NotesApp />
      <TerminalApp />
      <FilesApp />
      <CalcApp />
      <StoreApp />
      <ClockApp />
      <MonitorApp />
      <SettingsApp />

      <RecentsOverlay />
      <LunaActivation />
      <BottomNav />
    </main>
  );
}

export default function App() {
  return (
    <OsProvider>
      <OsShell />
    </OsProvider>
  );
}
