import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../app/providers/ThemeProvider';
import { NavigationPreferencesProvider } from '../app/providers/NavigationPreferencesProvider';
import { StorageContext } from '../app/providers/storage-context';
import { SettingsPage } from '../features/settings/SettingsPage';
import { actionErrorMessage, ActionError } from '../lib/action-errors';
import { formatCalendarDate } from '../lib/dates';
import { scheduleLabel } from '../features/habits/habit-rules';
import { activeLanguage, setActiveLanguage } from './active';
import { translateMessage } from './errors';
import { LanguageProvider } from './LanguageProvider';
import { useLanguage } from './language-context';
import { LANGUAGE_STORAGE_KEY, systemLanguage } from './types';

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  setActiveLanguage('en');
  document.documentElement.lang = 'en';
});

function renderSettings() {
  return render(
    <LanguageProvider>
      <ThemeProvider>
        <StorageContext value={{ state: { status: 'ready' }, retry: vi.fn() }}>
          <NavigationPreferencesProvider>
            <SettingsPage />
          </NavigationPreferencesProvider>
        </StorageContext>
      </ThemeProvider>
    </LanguageProvider>,
  );
}

describe('interface language', () => {
  it('follows an Italian device by default and English otherwise', () => {
    expect(systemLanguage(['it-IT', 'en-GB'])).toBe('it');
    expect(systemLanguage(['it'])).toBe('it');
    expect(systemLanguage(['en-US', 'it-IT'])).toBe('en');
    expect(systemLanguage(['de-DE'])).toBe('en');
  });

  it('switches Settings to Italian in place, persists the choice and sets the page language', async () => {
    const user = userEvent.setup();
    renderSettings();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Settings' }),
    ).toBeInTheDocument();
    const italian = screen.getByRole('radio', { name: /^Italiano/ });
    await user.click(italian);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Impostazioni' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /^Italiano/ })).toBe(italian);
    expect(italian).toBeChecked();
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('it');
    expect(document.documentElement.lang).toBe('it');
    expect(
      screen.getByText('Lingua salvata su questo dispositivo.'),
    ).toHaveAttribute('role', 'status');
    // Theme names and other sections follow the same choice.
    expect(screen.getByRole('radio', { name: /^Scuro/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Dati locali' })).toBeVisible();
  });

  it('restores a saved choice and keeps component state when the language changes', async () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'it');
    function Draft() {
      const [text, setText] = useState('');
      const { setMode } = useLanguage();
      return (
        <>
          <input
            aria-label="draft"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <button type="button" onClick={() => setMode('en')}>
            english
          </button>
          <p>{formatCalendarDate('2026-10-21', { weekday: 'long' })}</p>
        </>
      );
    }
    const user = userEvent.setup();
    render(
      <LanguageProvider>
        <Draft />
      </LanguageProvider>,
    );
    expect(screen.getByText('mercoledì')).toBeInTheDocument();
    await user.type(screen.getByLabelText('draft'), 'unsaved words');
    await user.click(screen.getByRole('button', { name: 'english' }));
    expect(screen.getByText('Wednesday')).toBeInTheDocument();
    expect(screen.getByLabelText('draft')).toHaveValue('unsaved words');
  });

  it('still changes the language for the visit when the browser blocks saving', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    const user = userEvent.setup();
    renderSettings();
    await user.click(screen.getByRole('radio', { name: /^Italiano/ }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Impostazioni' }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'Lingua' })).getByRole('alert'),
    ).toHaveTextContent('Lingua cambiata per questa visita.');
  });

  it('ignores an unknown stored value instead of failing', () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'klingon');
    renderSettings();
    expect(
      within(
        screen.getByRole('group', { name: 'Interface language' }),
      ).getByRole('radio', { name: /^System/ }),
    ).toBeChecked();
  });
});

describe('message translation', () => {
  it('keeps English messages in English', () => {
    expect(activeLanguage()).toBe('en');
    expect(translateMessage('Enter a title')).toBe('Enter a title');
  });

  it('translates validation, storage and backup messages for Italian', () => {
    act(() => setActiveLanguage('it'));
    expect(actionErrorMessage(new ActionError('Enter a valid time.'))).toBe(
      'Inserisci un orario valido.',
    );
    expect(actionErrorMessage(new Error('unexpected'))).toBe(
      'Non è stato possibile completare l’azione. Riprova.',
    );
    expect(
      translateMessage(
        'Invalid Orbit backup at data.tasks.0.title: Enter a title. No local data was changed.',
      ),
    ).toBe(
      'Backup di Orbit non valido in data.tasks.0.title: Inserisci un titolo. Nessun dato locale è stato modificato.',
    );
    expect(
      translateMessage(
        '“Synthetic treat” depends on this item. In Rewards, reassign its condition or remove it if it has no redemption history. Archived rewards also keep their references. You can keep this source archived instead.',
      ),
    ).toMatch(/^“Synthetic treat” dipende da questo elemento\./);
    // Unknown text is shown as written rather than hidden.
    expect(translateMessage('Something new')).toBe('Something new');
  });

  it('localizes rule labels and Monday-first weekday names', () => {
    setActiveLanguage('it');
    expect(scheduleLabel({ kind: 'daily' })).toBe('Ogni giorno');
    expect(scheduleLabel({ kind: 'weekly_target', target: 1 })).toBe(
      '1 giorno a settimana',
    );
    expect(scheduleLabel({ kind: 'specific_weekdays', days: [1, 3, 7] })).toBe(
      'Lun, Mer, Dom',
    );
    expect(
      formatCalendarDate('2026-10-21', { day: 'numeric', month: 'long' }),
    ).toBe('21 ottobre');
  });
});
