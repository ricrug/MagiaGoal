import { Maximize2, RotateCw, Smartphone } from 'lucide-react';
import { useEffect } from 'react';
import { useIsPortrait } from '../hooks/useIsPortrait';
import {
  enterFullscreen,
  initStartupLandscapeLock,
  isFullscreenSupported,
  isOrientationLockSupported,
  lockLandscapeOrientation,
} from '../utils/fullscreen';

export function LandscapeGuard() {
  const isPortrait = useIsPortrait();
  const canTryAutoRotate = isFullscreenSupported() || isOrientationLockSupported();

  useEffect(() => {
    return initStartupLandscapeLock();
  }, []);

  useEffect(() => {
    if (isPortrait) {
      void lockLandscapeOrientation();
    }
  }, [isPortrait]);

  if (!isPortrait) {
    return null;
  }

  const handleForceLandscape = () => {
    void enterFullscreen();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="landscape-guard-title"
      onClick={handleForceLandscape}
      className="fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center bg-[#080914] px-6 text-center text-slate-100"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(236,72,153,0.18),transparent_60%)]" />

      <div className="relative z-10 flex max-w-sm flex-col items-center">
        <div className="relative mb-6 flex h-24 w-24 items-center justify-center rounded-3xl border border-white/15 bg-[#111328] shadow-2xl shadow-pink-500/10">
          <Smartphone className="h-11 w-11 text-pink-400 animate-rotate-landscape" />
          <RotateCw className="absolute -right-2 -top-2 h-6 w-6 rounded-full border border-white/15 bg-[#080914] p-1 text-amber-300" />
        </div>

        <p className="text-xs font-semibold tracking-wider text-pink-400">Magia Goal</p>
        <h1
          id="landscape-guard-title"
          className="mt-2 font-display text-2xl font-extrabold tracking-tight text-white"
        >
          Modalità Orizzontale
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
          Tocca lo schermo per attivare subito la rotazione orizzontale (landscape) oppure ruota il
          dispositivo.
        </p>

        {canTryAutoRotate && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleForceLandscape();
            }}
            className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-pink-600 px-6 text-sm font-bold text-white shadow-lg shadow-pink-600/25 transition-colors hover:bg-pink-500"
          >
            <Maximize2 className="h-4 w-4" />
            <span>Attiva Landscape Ora</span>
          </button>
        )}
      </div>
    </div>
  );
}
