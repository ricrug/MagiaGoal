import { RefreshCw, Sparkles, X } from 'lucide-react';

interface UpdatePromptBannerProps {
  visible: boolean;
  remoteAppVersion?: string | null;
  isReloading: boolean;
  onReload: () => void;
  onDismiss: () => void;
}

export function UpdatePromptBanner({
  visible,
  remoteAppVersion,
  isReloading,
  onReload,
  onDismiss,
}: UpdatePromptBannerProps) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-4 z-40 flex max-w-sm items-center gap-3 rounded-2xl border border-pink-400/35 bg-[#12142b]/95 px-3.5 py-2.5 text-slate-100 shadow-2xl backdrop-blur-md"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pink-500/15 text-pink-300">
        <Sparkles className="h-4.5 w-4.5" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold tracking-tight text-white">
          {remoteAppVersion
            ? `Nuova versione v${remoteAppVersion} disponibile`
            : 'Nuova versione disponibile'}
        </p>
        <p className="text-[11px] leading-snug text-slate-300">
          Ricarica il gioco per applicare gli ultimi aggiornamenti.
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          disabled={isReloading}
          onClick={onReload}
          className="flex h-8 items-center gap-1.5 rounded-xl bg-pink-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-pink-500 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isReloading ? 'animate-spin' : ''}`} />
          <span>{isReloading ? 'Aggiorno...' : 'Ricarica'}</span>
        </button>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Chiudi avviso aggiornamento"
          className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
