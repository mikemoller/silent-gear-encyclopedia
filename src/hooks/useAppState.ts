import { use } from 'react';
import { AppStateContext } from '../context/appStateContext';
import type { AppContextValue } from '../types/appState';

export function useAppState(): AppContextValue {
  const ctx = use(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used inside <AppStateProvider>');
  }
  return ctx;
}
