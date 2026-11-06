import { createContext, useContext } from 'react';
import type { PreferenceFeedback } from '../../i18n/language-context';

export type ThemeMode = 'light' | 'dark' | 'system';
export interface ThemeContextValue {
  mode: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  setMode: (mode: ThemeMode) => void;
  /** Outcome of the last explicit change; the interface words it in the active language. */
  feedback: PreferenceFeedback;
}

export const ThemeContext = createContext<ThemeContextValue | undefined>(
  undefined,
);
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('ThemeProvider is required');
  return context;
}
