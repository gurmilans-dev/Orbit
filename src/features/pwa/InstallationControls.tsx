import { useSyncExternalStore } from 'react';
import { Button } from '../../components/ui/Button';
import { defineMessages } from '../../i18n/active';
import { useMessages } from '../../i18n/language-context';
import { pwaSnapshot, setPwaState, subscribePwa } from './pwa-state';
const messages = defineMessages(
  {
    heading: 'Orbit on your phone',
    intro: 'Install Orbit for a dedicated window and offline access.',
    install: 'Install Orbit',
    installed: 'Installed on this device',
    ready: 'App ready for offline reopening',
    preparing:
      'Offline app is preparing. Keep Orbit open and connected until it is ready.',
    dev: 'Offline installation is available in the production build.',
    error:
      'Offline setup could not finish. Reconnect and reopen Orbit to try again.',
    update:
      'An update is downloaded. It will activate after all Orbit windows close. Your work stays open until you close it.',
    android: 'Android',
    androidHelp:
      'Open Orbit in Chrome. Use Install Orbit above, or the browser menu → Add to Home screen → Install.',
    apple: 'iPhone / iPad',
    appleHelp:
      'Open Orbit in Safari. Tap Share → Add to Home Screen → Add. Open the new icon, then sign in to load your account. Guest data from Safari may stay in Safari’s separate storage.',
    desktop: 'Computer',
    desktopHelp:
      'Use your browser’s install icon or menu. In browsers without installation support, bookmark Orbit; offline browsing still works after setup.',
    offlineHelp:
      'Open Orbit online once on each device. Keep backups for guest data. Account changes synchronize when you reconnect.',
  },
  {
    heading: 'Orbit sul tuo telefono',
    intro: 'Installa Orbit per una finestra dedicata e l’accesso offline.',
    install: 'Installa Orbit',
    installed: 'Installato su questo dispositivo',
    ready: 'App pronta per la riapertura offline',
    preparing:
      'Preparazione dell’app offline. Lascia Orbit aperto e connesso finché è pronto.',
    dev: 'L’installazione offline è disponibile nella build di produzione.',
    error:
      'La preparazione offline non è riuscita. Riconnettiti e riapri Orbit per riprovare.',
    update:
      'Un aggiornamento è stato scaricato. Si attiverà dopo la chiusura di tutte le finestre Orbit. Il tuo lavoro resta aperto finché non le chiudi.',
    android: 'Android',
    androidHelp:
      'Apri Orbit in Chrome. Usa Installa Orbit qui sopra, oppure il menu del browser → Aggiungi a schermata Home → Installa.',
    apple: 'iPhone / iPad',
    appleHelp:
      'Apri Orbit in Safari. Tocca Condividi → Aggiungi alla schermata Home → Aggiungi. Apri la nuova icona e accedi per caricare il tuo account. I dati ospite di Safari possono restare nel suo archivio separato.',
    desktop: 'Computer',
    desktopHelp:
      'Usa l’icona o il menu di installazione del browser. Nei browser senza installazione, aggiungi Orbit ai preferiti; la navigazione offline funziona dopo la preparazione.',
    offlineHelp:
      'Apri Orbit online una volta su ogni dispositivo. Conserva backup dei dati ospite. Le modifiche dell’account si sincronizzano alla riconnessione.',
  },
);
export function InstallationControls() {
  const state = useSyncExternalStore(subscribePwa, pwaSnapshot, pwaSnapshot);
  const t = useMessages(messages);
  return (
    <section className="settings-section" aria-labelledby="install-heading">
      <div className="section-intro">
        <h2 id="install-heading">{t.heading}</h2>
        <p>{t.intro}</p>
      </div>
      <p role="status">
        {state.installed
          ? t.installed
          : import.meta.env.DEV
            ? t.dev
            : state.error
              ? t.error
              : state.ready
                ? t.ready
                : t.preparing}
      </p>
      {state.prompt && !state.installed && (
        <Button
          variant="primary"
          onClick={() => {
            const prompt = state.prompt;
            if (prompt)
              void prompt
                .prompt()
                .then(() => prompt.userChoice)
                .then(() => setPwaState({ prompt: null }))
                .catch(() => setPwaState({ prompt: null }));
          }}
        >
          {t.install}
        </Button>
      )}
      {state.update && (
        <p role="status" className="installation-update">
          {t.update}
        </p>
      )}
      <div className="installation-help">
        <details>
          <summary>{t.android}</summary>
          <p>{t.androidHelp}</p>
        </details>
        <details>
          <summary>{t.apple}</summary>
          <p>{t.appleHelp}</p>
        </details>
        <details>
          <summary>{t.desktop}</summary>
          <p>{t.desktopHelp}</p>
        </details>
      </div>
      <p className="field-help">{t.offlineHelp}</p>
    </section>
  );
}
