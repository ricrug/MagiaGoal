import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __deferredPwaInstallPrompt?: BeforeInstallPromptEvent | null;
    __pwaAppInstalled?: boolean;
    Capacitor?: {
      isNativePlatform?: () => boolean;
    };
  }
}

function detectIsInstalled(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.__pwaAppInstalled) return true;
  if (window.Capacitor?.isNativePlatform?.()) return true;
  if (typeof document !== 'undefined' && document.referrer.startsWith('android-app://')) {
    return true;
  }

  const nav = window.navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return true;

  if (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches
  ) {
    return true;
  }

  // Distinguish an installed fullscreen PWA from normal HTML5 browser fullscreen (requestFullscreen)
  const isFullscreenDisplayMode = window.matchMedia('(display-mode: fullscreen)').matches;
  const isHtml5Fullscreen =
    typeof document !== 'undefined' &&
    Boolean(
      document.fullscreenElement ||
        (document as Document & { webkitFullscreenElement?: Element | null })
          .webkitFullscreenElement,
    );
  if (isFullscreenDisplayMode && !isHtml5Fullscreen) {
    return true;
  }

  return false;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() =>
    typeof window !== 'undefined' ? (window.__deferredPwaInstallPrompt ?? null) : null,
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectIsInstalled());
  const [isInstalling, setIsInstalling] = useState(false);

  const userAgent = typeof window !== 'undefined' ? window.navigator.userAgent.toLowerCase() : '';
  const isIOS = /iphone|ipad|ipod/.test(userAgent);
  const isAndroid = /android/.test(userAgent);

  useEffect(() => {
    const syncInstalledState = () => {
      setIsInstalled(detectIsInstalled());
    };

    syncInstalledState();

    // Pick up any prompt captured before React mounted or while another view was active
    if (window.__deferredPwaInstallPrompt) {
      setDeferredPrompt(window.__deferredPwaInstallPrompt);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      window.__deferredPwaInstallPrompt = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    const handleAppInstalled = () => {
      window.__deferredPwaInstallPrompt = null;
      window.__pwaAppInstalled = true;
      setDeferredPrompt(null);
      setIsInstalled(true);
    };

    const standaloneQuery = window.matchMedia('(display-mode: standalone)');
    const fullscreenQuery = window.matchMedia('(display-mode: fullscreen)');

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    document.addEventListener('fullscreenchange', syncInstalledState);
    standaloneQuery.addEventListener?.('change', syncInstalledState);
    fullscreenQuery.addEventListener?.('change', syncInstalledState);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      document.removeEventListener('fullscreenchange', syncInstalledState);
      standaloneQuery.removeEventListener?.('change', syncInstalledState);
      fullscreenQuery.removeEventListener?.('change', syncInstalledState);
    };
  }, []);

  const install = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const promptEvent = deferredPrompt ?? window.__deferredPwaInstallPrompt ?? null;
    if (!promptEvent) return 'unavailable';

    setIsInstalling(true);
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      // A beforeinstallprompt event can only be prompted once
      window.__deferredPwaInstallPrompt = null;
      setDeferredPrompt(null);
      if (outcome === 'accepted') {
        window.__pwaAppInstalled = true;
        setIsInstalled(true);
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      return 'unavailable';
    } finally {
      setIsInstalling(false);
    }
  }, [deferredPrompt]);

  return {
    canNativeInstall: !!deferredPrompt,
    isInstallable: !!deferredPrompt,
    isInstalled,
    isInstalling,
    isIOS,
    isAndroid,
    install,
  };
}
