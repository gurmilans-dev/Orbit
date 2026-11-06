export type Language = 'en' | 'it';
export type LanguageMode = Language | 'system';

export const LANGUAGE_STORAGE_KEY = 'orbit.language';

/** Calendar formatting locale for each interface language. */
export const DATE_LOCALES: Record<Language, string> = {
  en: 'en-GB',
  it: 'it-IT',
};

export function isLanguageMode(value: unknown): value is LanguageMode {
  return value === 'en' || value === 'it' || value === 'system';
}

/** Italian when the device prefers it; English otherwise. */
export function systemLanguage(
  preferred: readonly string[] = navigator.languages,
): Language {
  const first = preferred[0] ?? navigator.language;
  return first?.toLowerCase().startsWith('it') ? 'it' : 'en';
}
