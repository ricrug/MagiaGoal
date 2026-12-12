import { useEffect, useState } from 'react';

function checkIsPortrait(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerHeight > window.innerWidth;
}

export function useIsPortrait(): boolean {
  const [isPortrait, setIsPortrait] = useState<boolean>(() => checkIsPortrait());

  useEffect(() => {
    const update = () => {
      setIsPortrait(checkIsPortrait());
    };

    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    const orientation = window.screen?.orientation;
    orientation?.addEventListener?.('change', update);

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      orientation?.removeEventListener?.('change', update);
    };
  }, []);

  return isPortrait;
}
