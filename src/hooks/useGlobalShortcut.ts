import { useEffect, useRef } from 'react';

export function useGlobalShortcut(key: string, onTrigger: () => void): void {
  const callbackRef = useRef(onTrigger);
  callbackRef.current = onTrigger;

  useEffect(() => {
    const targetKey = key.toLowerCase();
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === targetKey) {
        e.preventDefault();
        callbackRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [key]);
}
