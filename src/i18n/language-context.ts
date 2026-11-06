import { createContext, useContext } from 'react';
import { activeLanguage, type MessageBundle } from './active';
import type { Language, LanguageMode } from './types';

export type PreferenceFeedback = '' | 'saved' | 'unsaved';

export interface LanguageContextValue {
  mode: LanguageMode;
  language: Language;
  setMode: (mode: LanguageMode) => void;
  feedback: PreferenceFeedback;
}

export const LanguageContext = createContext<LanguageContextValue | undefined>(
  undefined,
);

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('LanguageProvider is required');
  return context;
}

/**
 * Subscribes the component to language changes and returns its messages.
 * Outside a LanguageProvider (isolated component tests) it uses the active
 * language, which defaults to English.
 */
export function useMessages<T>(bundle: MessageBundle<T>): T {
  return bundle[useContext(LanguageContext)?.language ?? activeLanguage()];
}
