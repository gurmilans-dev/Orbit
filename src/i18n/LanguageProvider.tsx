import { useEffect, useState, type ReactNode } from 'react';
import { setActiveLanguage } from './active';
import { LanguageContext, type PreferenceFeedback } from './language-context';
import {
  isLanguageMode,
  LANGUAGE_STORAGE_KEY,
  systemLanguage,
  type Language,
  type LanguageMode,
} from './types';

function readPreference(): LanguageMode {
  try {
    const value = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isLanguageMode(value) ? value : 'system';
  } catch {
    return 'system';
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [mode, setLanguageMode] = useState<LanguageMode>(readPreference);
  const [deviceLanguage, setDeviceLanguage] = useState<Language>(() =>
    systemLanguage(),
  );
  const [feedback, setFeedback] = useState<PreferenceFeedback>('');
  const language = mode === 'system' ? deviceLanguage : mode;
  // Assigned during render so formatters used by children see the same language.
  setActiveLanguage(language);

  useEffect(() => {
    const update = () => setDeviceLanguage(systemLanguage());
    window.addEventListener('languagechange', update);
    return () => window.removeEventListener('languagechange', update);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setMode = (next: LanguageMode) => {
    setLanguageMode(next);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
      setFeedback('saved');
    } catch {
      setFeedback('unsaved');
    }
  };

  return (
    <LanguageContext value={{ mode, language, setMode, feedback }}>
      {children}
    </LanguageContext>
  );
}
