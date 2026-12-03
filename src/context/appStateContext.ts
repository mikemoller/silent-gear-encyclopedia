import { createContext } from 'react';
import type { AppContextValue } from '../types/appState';

export const AppStateContext = createContext<AppContextValue | null>(null);
