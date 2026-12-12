import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

interface UseAppUpdateCheckOptions {
  isMatchInProgress: boolean;
  pollIntervalMs?: number;
}

interface UseAppUpdateCheckResult {
  updateAvailable: boolean;
  isReloading: boolean;
  applyUpdate: () => Promise<void>;
  dismissUpdate: () => void;
}

interface VersionManifest {
  version?: string;
}

const DEFAULT_POLL_INTERVAL_MS = 60_000;
const MIN_CHECK_GAP_MS = 12_000;

export function useAppUpdateCheck({
  isMatchInProgress,
  pollIntervalMs = DEFAULT_POLL_INTERVAL_MS,
}: UseAppUpdateCheckOptions): UseAppUpdateCheckResult {
  const [detectedVersion, setDetectedVersion] = useState<string | null>(null);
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

  const markUpdateAvailable = useCallback((versionToken: string) => {
    setDetectedVersion((prev) => (prev === versionToken ? prev : versionToken));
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
        const reg = swRegistrationRef.current;
        if (reg) {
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
              const currentVersion =
                typeof __APP_BUILD_VERSION__ === 'string' ? __APP_BUILD_VERSION__ : '';
              if (remoteVersion && currentVersion && remoteVersion !== currentVersion) {
                markUpdateAvailable(remoteVersion);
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

    // Initial check on launch or immediately upon returning to menu after a match
    const startupTimer = window.setTimeout(
      () => {
        void checkForUpdate(justReturnedFromMatch);
      },
      justReturnedFromMatch ? 400 : 2500,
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

    try {
      if (hasWaitingSwRef.current && updateSwFnRef.current) {
        await updateSwFnRef.current(true);
        // Fallback reload in case controllerchange does not fire promptly
        window.setTimeout(() => {
          window.location.reload();
        }, 650);
        return;
      }

      // Trigger one last SW update check before reloading cleanly
      const reg = swRegistrationRef.current;
      if (reg) {
        try {
          await reg.update();
          if (reg.waiting && updateSwFnRef.current) {
            await updateSwFnRef.current(true);
            window.setTimeout(() => {
              window.location.reload();
            }, 650);
            return;
          }
        } catch {
          // proceed to direct reload
        }
      }
    } catch {
      // proceed to direct reload
    }

    window.location.reload();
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
    isReloading,
    applyUpdate,
    dismissUpdate,
  };
}
