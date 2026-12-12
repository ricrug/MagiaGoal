import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

interface UseAppUpdateCheckOptions {
  isMatchInProgress: boolean;
  pollIntervalMs?: number;
}

interface UseAppUpdateCheckResult {
  updateAvailable: boolean;
  remoteAppVersion: string | null;
  isReloading: boolean;
  applyUpdate: () => Promise<void>;
  dismissUpdate: () => void;
}

interface VersionManifest {
  version?: string;
  appVersion?: string;
}

const DEFAULT_POLL_INTERVAL_MS = 60_000;
const MIN_CHECK_GAP_MS = 10_000;

async function waitForInstallingWorker(worker: ServiceWorker, timeoutMs = 6000): Promise<void> {
  if (worker.state === 'installed' || worker.state === 'activated' || worker.state === 'redundant') {
    return;
  }
  await new Promise<void>((resolve) => {
    const timer = window.setTimeout(() => {
      worker.removeEventListener('statechange', onStateChange);
      resolve();
    }, timeoutMs);

    const onStateChange = () => {
      if (
        worker.state === 'installed' ||
        worker.state === 'activated' ||
        worker.state === 'redundant'
      ) {
        window.clearTimeout(timer);
        worker.removeEventListener('statechange', onStateChange);
        resolve();
      }
    };

    worker.addEventListener('statechange', onStateChange);
  });
}

export function useAppUpdateCheck({
  isMatchInProgress,
  pollIntervalMs = DEFAULT_POLL_INTERVAL_MS,
}: UseAppUpdateCheckOptions): UseAppUpdateCheckResult {
  const [detectedVersion, setDetectedVersion] = useState<string | null>(null);
  const [remoteAppVersion, setRemoteAppVersion] = useState<string | null>(null);
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null);
  const [isReloading, setIsReloading] = useState(false);

  const isMatchRef = useRef(isMatchInProgress);
  const prevMatchRef = useRef(isMatchInProgress);
  const swRegistrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const updateSwFnRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);
  const hasWaitingSwRef = useRef(false);
  const checkInFlightRef = useRef(false);
  const lastCheckAtRef = useRef(0);

  isMatchRef.current = isMatchInProgress;

  const markUpdateAvailable = useCallback((versionToken: string, appVer?: string | null) => {
    setDetectedVersion((prev) => (prev === versionToken ? prev : versionToken));
    if (appVer) {
      setRemoteAppVersion(appVer);
    }
  }, []);

  const checkForUpdate = useCallback(
    async (force = false) => {
      // Never run update checks or network polling while a match is actively being played
      if (isMatchRef.current) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      if (checkInFlightRef.current) return;

      const now = Date.now();
      if (!force && now - lastCheckAtRef.current < MIN_CHECK_GAP_MS) {
        return;
      }

      checkInFlightRef.current = true;
      lastCheckAtRef.current = now;

      try {
        // 1. Ask the registered PWA Service Worker to check for an updated script/precache
        const reg =
          swRegistrationRef.current ??
          (typeof navigator !== 'undefined' && 'serviceWorker' in navigator
            ? await navigator.serviceWorker.getRegistration()
            : undefined);
        if (reg) {
          swRegistrationRef.current = reg;
          try {
            await reg.update();
            if (reg.waiting) {
              hasWaitingSwRef.current = true;
              markUpdateAvailable('sw-waiting');
            }
          } catch {
            // Silently ignore transient offline or SW update errors
          }
        }

        // 2. Check the uncached build version manifest in production builds
        if (!import.meta.env.DEV) {
          const baseUrl = import.meta.env.BASE_URL || '/';
          const manifestUrl = `${baseUrl}version.json?t=${Date.now()}`;
          const res = await fetch(manifestUrl, {
            cache: 'no-store',
            headers: {
              'cache-control': 'no-cache',
            },
          });
          if (res.ok) {
            const contentType = res.headers.get('content-type') || '';
            if (contentType.includes('application/json') || contentType.includes('text/plain')) {
              const data = (await res.json()) as VersionManifest;
              const remoteVersion =
                typeof data?.version === 'string' && data.version.trim().length > 0
                  ? data.version.trim()
                  : null;
              const appVer =
                typeof data?.appVersion === 'string' && data.appVersion.trim().length > 0
                  ? data.appVersion.trim()
                  : null;
              const currentVersion =
                typeof __APP_BUILD_VERSION__ === 'string' ? __APP_BUILD_VERSION__ : '';
              if (remoteVersion && currentVersion && remoteVersion !== currentVersion) {
                markUpdateAvailable(remoteVersion, appVer);
              }
            }
          }
        }
      } catch {
        // Silently ignore network errors while offline or switching tabs
      } finally {
        checkInFlightRef.current = false;
      }
    },
    [markUpdateAvailable],
  );

  // Register PWA Service Worker once with prompt-controlled refresh (never auto-reloads mid-match)
  useEffect(() => {
    let active = true;

    try {
      const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          if (!active) return;
          hasWaitingSwRef.current = true;
          markUpdateAvailable('sw-waiting');
        },
        onRegisteredSW(_swUrl, registration) {
          if (!active || !registration) return;
          swRegistrationRef.current = registration;
          if (registration.waiting) {
            hasWaitingSwRef.current = true;
            markUpdateAvailable('sw-waiting');
          }
        },
      });
      updateSwFnRef.current = updateSW;
    } catch {
      // SW registration unavailable in restricted contexts; version.json polling still works
    }

    return () => {
      active = false;
    };
  }, [markUpdateAvailable]);

  // Periodic background check + focus/visibility/online checks ONLY outside active matches
  useEffect(() => {
    if (isMatchInProgress) {
      prevMatchRef.current = true;
      return;
    }

    const justReturnedFromMatch = prevMatchRef.current;
    prevMatchRef.current = false;

    const startupTimer = window.setTimeout(
      () => {
        void checkForUpdate(justReturnedFromMatch);
      },
      justReturnedFromMatch ? 350 : 1800,
    );

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void checkForUpdate(false);
      }
    }, pollIntervalMs);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void checkForUpdate(false);
      }
    };

    const handleOnline = () => {
      void checkForUpdate(true);
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('online', handleOnline);

    return () => {
      window.clearTimeout(startupTimer);
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('online', handleOnline);
    };
  }, [isMatchInProgress, pollIntervalMs, checkForUpdate]);

  const applyUpdate = useCallback(async () => {
    if (isReloading) return;
    setIsReloading(true);

    let reloaded = false;
    const triggerReloadOnce = () => {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    };

    try {
      const reg =
        swRegistrationRef.current ??
        (typeof navigator !== 'undefined' && 'serviceWorker' in navigator
          ? await navigator.serviceWorker.getRegistration()
          : undefined);

      if (reg) {
        try {
          await reg.update();
          if (reg.installing) {
            await waitForInstallingWorker(reg.installing);
          }
        } catch {
          // ignore update fetch error and continue to activation/cache clear
        }

        const waitingWorker = reg.waiting;
        if (waitingWorker) {
          if ('serviceWorker' in navigator) {
            navigator.serviceWorker.addEventListener('controllerchange', triggerReloadOnce, {
              once: true,
            });
          }

          if (updateSwFnRef.current) {
            void updateSwFnRef.current(true);
          } else {
            waitingWorker.postMessage({ type: 'SKIP_WAITING' });
          }

          window.setTimeout(triggerReloadOnce, 1500);
          return;
        }

        // If version.json changed but no new SW is waiting yet, clear stale precaches and unregister
        // so the browser fetches the fresh index.html and registers the latest PWA cleanly.
        if (typeof caches !== 'undefined') {
          const keys = await caches.keys();
          await Promise.all(
            keys
              .filter((k) => k.includes('workbox') || k.includes('precache'))
              .map((k) => caches.delete(k)),
          );
        }
        await reg.unregister();
      } else if (hasWaitingSwRef.current && updateSwFnRef.current) {
        await updateSwFnRef.current(true);
        window.setTimeout(triggerReloadOnce, 1200);
        return;
      }
    } catch {
      // Fall through to clean reload
    }

    triggerReloadOnce();
  }, [isReloading]);

  const dismissUpdate = useCallback(() => {
    if (detectedVersion) {
      setDismissedVersion(detectedVersion);
    }
  }, [detectedVersion]);

  const updateAvailable =
    !isMatchInProgress && detectedVersion !== null && detectedVersion !== dismissedVersion;

  return {
    updateAvailable,
    remoteAppVersion,
    isReloading,
    applyUpdate,
    dismissUpdate,
  };
}
