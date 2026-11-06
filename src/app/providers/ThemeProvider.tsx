import { useEffect, useState, type ReactNode } from 'react';
import { ThemeContext, type ThemeMode } from './theme-context';
import type { PreferenceFeedback } from '../../i18n/language-context';

function readPreference(): ThemeMode {
  try {
    const value = localStorage.getItem('orbit.theme');
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setThemeMode] = useState<ThemeMode>(readPreference);
  const [systemDark, setSystemDark] = useState(
    () => matchMedia('(prefers-color-scheme: dark)').matches,
  );
  const [feedback, setFeedback] = useState<PreferenceFeedback>('');
  const resolvedTheme =
    mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;

  useEffect(() => {
    const query = matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent) =>
      setSystemDark(event.matches);
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.style.colorScheme = resolvedTheme;
  }, [resolvedTheme]);

  const setMode = (next: ThemeMode) => {
    setThemeMode(next);
    try {
      localStorage.setItem('orbit.theme', next);
      setFeedback('saved');
    } catch {
      setFeedback('unsaved');
    }
  };

  return (
    <ThemeContext value={{ mode, resolvedTheme, setMode, feedback }}>
      {children}
    </ThemeContext>
  );
}
