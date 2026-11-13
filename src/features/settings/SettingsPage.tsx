import { NotificationControls } from './NotificationControls';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemeMode } from '../../app/providers/theme-context';
import { useStorage } from '../../app/providers/storage-context';
import { PageHeader } from '../../components/ui/PageHeader';
import { useLanguage, useMessages } from '../../i18n/language-context';
import type { LanguageMode } from '../../i18n/types';
import { BackupControls } from './BackupControls';
import { settingsMessages } from './settings-messages';
import { AccountControls } from '../account/AccountControls';
import { InstallationControls } from '../pwa/InstallationControls';
import { SyncStatus } from '../account/SyncStatus';
import { NavigationSettings } from './NavigationSettings';

const themes: { value: ThemeMode; icon: typeof Sun }[] = [
  { value: 'light', icon: Sun },
  { value: 'dark', icon: Moon },
  { value: 'system', icon: Monitor },
];

/** Language names are always shown in their own language. */
const LANGUAGE_NAMES = { en: 'English', it: 'Italiano' } as const;

function LanguageSection() {
  const t = useMessages(settingsMessages);
  const { mode, language, setMode, feedback } = useLanguage();
  const options: {
    value: LanguageMode;
    label: string;
    lang?: string;
    description: string;
  }[] = [
    {
      value: 'system',
      label: t.systemLanguage,
      description: t.systemLanguageDescription(LANGUAGE_NAMES[language]),
    },
    {
      value: 'en',
      label: LANGUAGE_NAMES.en,
      lang: 'en',
      description: t.englishDescription,
    },
    {
      value: 'it',
      label: LANGUAGE_NAMES.it,
      lang: 'it',
      description: t.italianDescription,
    },
  ];
  return (
    <section className="settings-section" aria-labelledby="language-heading">
      <div className="section-intro">
        <h2 id="language-heading">{t.language}</h2>
        <p>{t.languageIntro}</p>
      </div>
      <fieldset className="theme-fieldset">
        <legend className="sr-only">{t.interfaceLanguage}</legend>
        <div className="theme-options">
          {options.map(({ value, label, lang, description }) => (
            <label
              key={value}
              className={`theme-option language-option ${mode === value ? 'is-selected' : ''}`}
            >
              <input
                className="sr-only"
                type="radio"
                name="language"
                value={value}
                checked={mode === value}
                onChange={() => setMode(value)}
              />
              <span className="theme-option-label" lang={lang}>
                {label}
                {mode === value && (
                  <Check size={16} className="theme-check" aria-hidden="true" />
                )}
              </span>
              <span className="theme-option-description" lang={lang}>
                {description}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className="field-help language-note">{t.contentNote}</p>
      <p
        className={`save-feedback ${feedback === 'unsaved' ? 'error-text' : ''}`}
        role={feedback === 'unsaved' ? 'alert' : 'status'}
      >
        {feedback === 'saved'
          ? t.languageSaved
          : feedback === 'unsaved'
            ? t.languageUnsaved
            : ''}
      </p>
    </section>
  );
}

export function SettingsPage() {
  const { mode, setMode, feedback } = useTheme();
  const { state } = useStorage();
  const t = useMessages(settingsMessages);
  return (
    <>
      <PageHeader
        title={t.title}
        description={t.description}
        eyebrow={t.eyebrow}
      />
      <section
        className="settings-section"
        aria-labelledby="appearance-heading"
      >
        <div className="section-intro">
          <h2 id="appearance-heading">{t.appearance}</h2>
          <p>{t.appearanceIntro}</p>
        </div>
        <fieldset className="theme-fieldset">
          <legend className="sr-only">{t.colorTheme}</legend>
          <div className="theme-options">
            {themes.map(({ value, icon: Icon }) => (
              <label
                key={value}
                className={`theme-option ${mode === value ? 'is-selected' : ''}`}
              >
                <input
                  className="sr-only"
                  type="radio"
                  name="appearance"
                  value={value}
                  checked={mode === value}
                  onChange={() => setMode(value)}
                />
                <span
                  className={`theme-preview preview-${value}`}
                  aria-hidden="true"
                >
                  <span className="preview-sidebar" />
                  <span className="preview-content">
                    <span />
                    <span />
                    <span />
                  </span>
                </span>
                <span className="theme-option-label">
                  <Icon size={16} aria-hidden="true" />
                  {t.themes[value].label}
                  {mode === value && (
                    <Check
                      size={16}
                      className="theme-check"
                      aria-hidden="true"
                    />
                  )}
                </span>
                <span className="theme-option-description">
                  {t.themes[value].description}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <p
          className={`save-feedback ${feedback === 'unsaved' ? 'error-text' : ''}`}
          role={feedback === 'unsaved' ? 'alert' : 'status'}
        >
          {feedback === 'saved'
            ? t.appearanceSaved
            : feedback === 'unsaved'
              ? t.appearanceUnsaved
              : ''}
        </p>
      </section>
      <LanguageSection />
      <NavigationSettings />
      <AccountControls />
      <NotificationControls />
      <InstallationControls />
      <section
        className="settings-section local-data-section"
        aria-labelledby="local-data-heading"
      >
        <div className="section-intro">
          <h2 id="local-data-heading">{t.localData}</h2>
          <p>{t.localDataIntro}</p>
        </div>
        <dl className="data-details">
          <div>
            <dt>{t.storage}</dt>
            <dd>
              {state.status === 'ready' ? (
                <span className="available-label">
                  <span className="status-dot is-ready" />
                  {t.available}
                </span>
              ) : state.status === 'opening' ? (
                t.opening
              ) : (
                t.unavailable
              )}
            </dd>
          </div>
          <div>
            <dt>{t.cloudSync}</dt>
            <dd>
              <SyncStatus />
            </dd>
          </div>
        </dl>
        <p className="storage-explanation">{t.storageExplanation}</p>
      </section>
      <BackupControls />
    </>
  );
}
