import { useState } from 'react';
import { useNavigationPreferences } from '../../app/providers/navigation-context';
import { useMessages } from '../../i18n/language-context';
import { defineMessages } from '../../i18n/active';

import { appointmentMessages } from '../calendar/appointment-messages';
import { readMapsProvider, saveMapsProvider } from '../calendar/map-directions';

const messages = defineMessages(
  {
    heading: 'Start page on this device',
    help: 'Choose where Orbit opens at its next full start on this device. Returning to an already open app preserves your work. Direct links keep their destination; the planner view is remembered separately.',
    today: 'Today',
    planner: 'Planner',
    saved: 'Start page saved on this device.',
    unsaved:
      'Start page changed for this visit. Your browser prevented saving the preference.',
  },
  {
    heading: 'Pagina iniziale su questo dispositivo',
    help: 'Scegli dove si apre Orbit al prossimo avvio completo su questo dispositivo. Tornando all’app già aperta ritrovi il tuo lavoro. I collegamenti diretti mantengono la destinazione; la vista dell’agenda viene ricordata separatamente.',
    today: 'Oggi',
    planner: 'Agenda',
    saved: 'Pagina iniziale salvata su questo dispositivo.',
    unsaved:
      'Pagina iniziale cambiata per questa visita. Il browser non ha consentito di salvare la preferenza.',
  },
);

export function NavigationSettings() {
  const maps = useMessages(appointmentMessages);
  const [provider, setProvider] = useState(readMapsProvider);
  const [temporary, setTemporary] = useState(false);
  const t = useMessages(messages);
  const preferences = useNavigationPreferences();
  const [page, setPage] = useState(preferences.getStartPage);
  return (
    <>
      <section
        className="settings-section"
        aria-labelledby="start-page-heading"
      >
        <div className="section-intro">
          <h2 id="start-page-heading">{t.heading}</h2>
          <p>{t.help}</p>
        </div>
        <fieldset className="theme-fieldset">
          <legend className="sr-only">{t.heading}</legend>
          <div className="theme-options">
            {(['today', 'planner'] as const).map((value) => (
              <label
                key={value}
                className={`theme-option ${value === page ? 'is-selected' : ''}`}
              >
                <input
                  type="radio"
                  name="start-page"
                  value={value}
                  checked={page === value}
                  onChange={() => {
                    setPage(value);
                    preferences.setStartPage(value);
                  }}
                />
                <span className="theme-option-label">{t[value]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <p
          className={`save-feedback ${preferences.startFeedback === 'unsaved' ? 'error-text' : ''}`}
          role={preferences.startFeedback === 'unsaved' ? 'alert' : 'status'}
        >
          {preferences.startFeedback === 'saved'
            ? t.saved
            : preferences.startFeedback === 'unsaved'
              ? t.unsaved
              : ''}
        </p>
      </section>
      <section
        className="settings-section"
        aria-labelledby="maps-provider-heading"
      >
        <div className="section-intro">
          <h2 id="maps-provider-heading">
            <label htmlFor="maps-provider">{maps.mapsPreference}</label>
          </h2>
        </div>
        <div className="form-field">
          <select
            id="maps-provider"
            value={provider}
            onChange={(event) => {
              const value = event.target.value === 'apple' ? 'apple' : 'google';
              setProvider(value);
              setTemporary(!saveMapsProvider(value));
            }}
          >
            <option value="google">Google Maps</option>
            <option value="apple">Apple Maps</option>
          </select>
        </div>
        {temporary && <p role="status">{maps.mapsTemporary}</p>}
      </section>
    </>
  );
}
