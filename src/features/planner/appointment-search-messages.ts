import { defineMessages } from '../../i18n/active';
export const appointmentSearchMessages = defineMessages(
  {
    search: 'Search',
    title: 'Search appointments',
    back: 'Back to planner',
    hint: 'Search appointment titles, notes and locations, across all dates available on this device.',
    empty: 'Search in appointment titles, notes or locations.',
    all: 'All',
    upcoming: 'Upcoming',
    past: 'Past',
    period: 'Appointment period',
    nextGroup: 'In progress and upcoming',
    pastGroup: 'Past appointments',
    loading: 'Searching appointments…',
    error: 'Appointments could not be loaded. Your saved data has been kept.',
    retry: 'Try again',
    none: 'No matching appointments. Try different words or another period.',
    count: (n: number) =>
      `${n} matching ${n === 1 ? 'appointment' : 'appointments'}`,
    more: 'Show more',
  },
  {
    search: 'Cerca',
    title: 'Cerca appuntamenti',
    back: 'Torna all’agenda',
    hint: 'Cerca nei titoli, nelle note e nei luoghi, in tutte le date disponibili su questo dispositivo.',
    empty: 'Cerca nel titolo, nelle note o nel luogo degli appuntamenti.',
    all: 'Tutti',
    upcoming: 'Prossimi',
    past: 'Passati',
    period: 'Periodo degli appuntamenti',
    nextGroup: 'In corso e prossimi',
    pastGroup: 'Appuntamenti passati',
    loading: 'Ricerca degli appuntamenti…',
    error:
      'Impossibile caricare gli appuntamenti. I dati salvati sono stati conservati.',
    retry: 'Riprova',
    none: 'Nessun appuntamento corrispondente. Prova altre parole o un altro periodo.',
    count: (n: number) =>
      `${n} ${n === 1 ? 'appuntamento trovato' : 'appuntamenti trovati'}`,
    more: 'Mostra altri',
  },
);
