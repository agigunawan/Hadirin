import { useEffect } from 'react';

export function usePageshowReset(onReset: () => void): void {
  useEffect(() => {
    window.addEventListener('pageshow', onReset);
    return () => window.removeEventListener('pageshow', onReset);
  }, [onReset]);
}
