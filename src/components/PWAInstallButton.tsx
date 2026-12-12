import { Download, RefreshCw, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  updateAvailable?: boolean;
  isUpdating?: boolean;
  onApplyUpdate?: () => void;
}

export function PWAInstallButton({
  updateAvailable = false,
  isUpdating = false,
  onApplyUpdate,
}: PWAInstallButtonProps) {
  const { canNativeInstall, isInstalled, isInstalling, isIOS, isAndroid, install } =
    usePWAInstall();
  const [showManualGuide, setShowManualGuide] = useState(false);

  // Never show when the app is already installed (standalone/fullscreen PWA or native app)
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    // Always ensure the user updates to the latest PWA build before installing
    if (updateAvailable && onApplyUpdate) {
      onApplyUpdate();
      return;
    }

    if (canNativeInstall) {
      const result = await install();
      if (result === 'unavailable') {
        setShowManualGuide(true);
      }
      return;
    }
    setShowManualGuide(true);
  };

  return (
    <>
      <button
        type="button"
        disabled={isInstalling || isUpdating}
        onClick={() => void handleClick()}
        className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors active:scale-[0.98] disabled:opacity-60 ${
          updateAvailable
            ? 'border-pink-400/50 bg-pink-500/20 text-pink-100 hover:bg-pink-500/30'
            : 'border-cyan-400/40 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25'
        }`}
      >
        {updateAvailable ? (
          <RefreshCw className={`h-3.5 w-3.5 text-pink-300 ${isUpdating ? 'animate-spin' : ''}`} />
        ) : isIOS && !canNativeInstall ? (
          <Smartphone className="h-3.5 w-3.5 text-cyan-300" />
        ) : (
          <Download className="h-3.5 w-3.5 text-cyan-300" />
        )}
        <span>
          {isUpdating
            ? 'Aggiornamento...'
            : updateAvailable
            ? 'Aggiorna per Installare'
            : isInstalling
            ? 'Installazione...'
            : 'Installa App'}
        </span>
      </button>

      {showManualGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#04050d]/82 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Installa Magia Goal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowManualGuide(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#111328] p-5 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Download className="h-4 w-4 text-cyan-300" />
                <h3 className="font-display text-base font-bold text-white">
                  Installa Magia Goal (v{__APP_VERSION__})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowManualGuide(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Chiudi"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
                1. Tocca il pulsante <strong className="text-white">Condividi</strong> nella barra
                di Safari.
                <br />
                2. Scorri verso il basso e tocca{' '}
                <strong className="text-white">Aggiungi alla schermata Home</strong>.
              </p>
            ) : isAndroid ? (
              <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
                1. Tocca il menu del browser (<strong className="text-white">⋮</strong>) in alto a
                destra.
                <br />
                2. Seleziona <strong className="text-white">Installa app</strong> oppure{' '}
                <strong className="text-white">Aggiungi a schermata Home</strong>.
              </p>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
                1. Apri il gioco direttamente nel browser (Chrome o Edge).
                <br />
                2. Clicca sull’icona <strong className="text-white">Installa app</strong> nella
                barra degli indirizzi o dal menu del browser.
              </p>
            )}

            <button
              type="button"
              onClick={() => setShowManualGuide(false)}
              className="mt-4 h-10 w-full rounded-xl bg-pink-600 text-xs font-semibold text-white transition-colors hover:bg-pink-500 sm:text-sm"
            >
              Ho capito
            </button>
          </div>
        </div>
      )}
    </>
  );
}
