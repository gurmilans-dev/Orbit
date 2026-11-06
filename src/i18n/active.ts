import { DATE_LOCALES, type Language } from './types';

/**
 * The interface language for code outside React (formatters, rule helpers,
 * error translation). LanguageProvider updates it during render, before any
 * consumer renders, so helpers called while rendering always agree with context.
 */
let active: Language = 'en';

export function setActiveLanguage(language: Language): void {
  active = language;
}

export function activeLanguage(): Language {
  return active;
}

/** Locale for dates and times in the active interface language. */
export function dateLocale(): string {
  return DATE_LOCALES[active];
}

export interface MessageBundle<T> {
  en: T;
  it: T;
}

/**
 * Pairs English source messages with an Italian translation of the same shape.
 * Type checking fails when a key is missing or a function signature differs.
 */
export function defineMessages<T>(en: T, it: NoInfer<T>): MessageBundle<T> {
  return { en, it };
}

/** Messages for the active language; React components use `useMessages`. */
export function pick<T>(bundle: MessageBundle<T>): T {
  return bundle[active];
}

/** Uppercases the first character, for locale dates shown as headings. */
export function capitalize(value: string): string {
  return (
    value.charAt(0).toLocaleUpperCase(DATE_LOCALES[active]) + value.slice(1)
  );
}
