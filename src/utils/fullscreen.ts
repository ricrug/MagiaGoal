type FullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
  webkitFullscreenEnabled?: boolean;
};

type FullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDoc;
  const el = document.documentElement as FullscreenEl;
  return Boolean(
    doc.fullscreenEnabled ||
      doc.webkitFullscreenEnabled ||
      typeof el.requestFullscreen === 'function' ||
      typeof el.webkitRequestFullscreen === 'function',
  );
}

export function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDoc;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

type OrientationLockType = 'landscape' | 'landscape-primary' | 'landscape-secondary' | 'any';

type LockableScreenOrientation = ScreenOrientation & {
  lock?: (orientation: OrientationLockType) => Promise<void>;
  unlock?: () => void;
};

export function isOrientationLockSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const orientation = window.screen?.orientation as LockableScreenOrientation | undefined;
  return typeof orientation?.lock === 'function';
}

export function isCoarsePointerDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0
  );
}

export async function lockLandscapeOrientation(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const orientation = window.screen?.orientation as LockableScreenOrientation | undefined;
  if (typeof orientation?.lock !== 'function') return false;
  try {
    await orientation.lock('landscape');
    return true;
  } catch {
    try {
      await orientation.lock('landscape-primary');
      return true;
    } catch {
      // Gracefully ignore when browser requires fullscreen or disallows orientation lock
      return false;
    }
  }
}

export async function enterFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  if (isFullscreenActive()) {
    await lockLandscapeOrientation();
    return true;
  }
  const el = document.documentElement as FullscreenEl;
  try {
    if (typeof el.requestFullscreen === 'function') {
      await el.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
      await lockLandscapeOrientation();
      return true;
    }
    if (typeof el.webkitRequestFullscreen === 'function') {
      await el.webkitRequestFullscreen();
      await lockLandscapeOrientation();
      return true;
    }
  } catch {
    // Gracefully ignore when browser or iframe blocks fullscreen
  }
  await lockLandscapeOrientation();
  return false;
}

/**
 * Aggressively activates and maintains landscape orientation from app launch:
 * - Attempts native screen.orientation.lock('landscape') immediately on startup
 * - Re-locks on visibilitychange & fullscreenchange
 * - On touch devices, upgrades the very first user gesture into fullscreen + landscape lock
 *   (required by Android Chrome / WebViews to honor orientation lock outside installed PWA)
 */
export function initStartupLandscapeLock(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  void lockLandscapeOrientation();

  const handleVisibility = () => {
    if (document.visibilityState === 'visible') {
      void lockLandscapeOrientation();
    }
  };

  const handleFullscreenChange = () => {
    if (isFullscreenActive()) {
      void lockLandscapeOrientation();
    }
  };

  const handleFirstGesture = () => {
    if (isCoarsePointerDevice()) {
      void enterFullscreen();
    } else {
      void lockLandscapeOrientation();
    }
  };

  document.addEventListener('visibilitychange', handleVisibility);
  document.addEventListener('fullscreenchange', handleFullscreenChange);
  document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
  window.addEventListener('pointerdown', handleFirstGesture, { once: true, passive: true });
  window.addEventListener('touchstart', handleFirstGesture, { once: true, passive: true });

  return () => {
    document.removeEventListener('visibilitychange', handleVisibility);
    document.removeEventListener('fullscreenchange', handleFullscreenChange);
    document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    window.removeEventListener('pointerdown', handleFirstGesture);
    window.removeEventListener('touchstart', handleFirstGesture);
  };
}

export async function exitFullscreen(): Promise<void> {
  if (typeof document === 'undefined') return;
  if (!isFullscreenActive()) return;
  const doc = document as FullscreenDoc;
  try {
    if (typeof doc.exitFullscreen === 'function') {
      await doc.exitFullscreen();
    } else if (typeof doc.webkitExitFullscreen === 'function') {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // ignore
  }
}

export async function toggleFullscreen(): Promise<boolean> {
  if (isFullscreenActive()) {
    await exitFullscreen();
    return false;
  }
  return enterFullscreen();
}

export function subscribeFullscreenChange(callback: (active: boolean) => void): () => void {
  if (typeof document === 'undefined') return () => {};
  const handler = () => callback(isFullscreenActive());
  document.addEventListener('fullscreenchange', handler);
  document.addEventListener('webkitfullscreenchange', handler);
  return () => {
    document.removeEventListener('fullscreenchange', handler);
    document.removeEventListener('webkitfullscreenchange', handler);
  };
}
