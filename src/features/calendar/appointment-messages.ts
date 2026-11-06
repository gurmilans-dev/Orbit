import { defineMessages } from '../../i18n/active';
export const appointmentMessages = defineMessages(
  {
    resources: 'Meeting and links',
    meeting: 'Meeting link',
    links: 'Resources',
    label: 'Label',
    url: 'Link',
    addLink: 'Add resource',
    remove: 'Remove',
    contacts: 'Email contacts',
    name: 'Name (optional)',
    email: 'Email address',
    addContact: 'Add contact',
    write: 'Write email',
    reminders: 'Reminders',
    addReminder: 'Add reminder',
    before: 'Minutes before',
    reminderTiming: 'Reminder timing',
    customReminder: 'Custom',
    reminderQuantity: 'Quantity',
    reminderUnit: 'Time unit',
    unitMinutes: 'Minutes',
    unitHours: 'Hours',
    unitDays: 'Days',
    beforeAppointment: 'before the appointment',
    reminderInvalid:
      'Enter a positive duration of up to seven days, in whole minutes. Choose “At the start” for no advance notice.',
    reminderDuplicate:
      'Choose different reminder times. Equivalent amounts, such as 60 minutes and 1 hour, count as the same reminder.',
    reminderHelp:
      'Up to three different times, up to seven days before. No reminders are enabled automatically.',
    join: 'Join meeting',
    view: 'View appointment',
    details: 'Appointment details',
    close: 'Close',
    edit: 'Edit appointment',
    missing: 'This appointment is no longer available.',
    loading: 'Loading appointment…',
    detailsError:
      'This appointment could not be loaded. Your saved data has been kept. Try again.',
    atStart: 'At the start',
    minutes: (n: number) => `${n} ${n === 1 ? 'minute' : 'minutes'} before`,
    hours: (n: number) => `${n} ${n === 1 ? 'hour' : 'hours'} before`,
    days: (n: number) => `${n} ${n === 1 ? 'day' : 'days'} before`,
    guest:
      'Reminders appear inside Orbit while it is open. Enable push with a verified account for closed-app reminders.',
    pending: 'Saved on this device. Cloud reminders have not yet been updated.',
    conflict:
      'This appointment has a sync conflict. The synced reminder schedule remains active.',
    synced:
      'Reminder settings synchronized. Delivery requires an enabled device.',
    loadError:
      'Reminder sync status could not be read. Check synchronization before relying on cloud reminders.',
    retry: 'Try again',
  },
  {
    resources: 'Riunione e link',
    meeting: 'Link riunione',
    links: 'Risorse',
    label: 'Etichetta',
    url: 'Link',
    addLink: 'Aggiungi risorsa',
    remove: 'Rimuovi',
    contacts: 'Contatti email',
    name: 'Nome (facoltativo)',
    email: 'Indirizzo email',
    addContact: 'Aggiungi contatto',
    write: 'Scrivi email',
    reminders: 'Promemoria',
    addReminder: 'Aggiungi promemoria',
    before: 'Minuti prima',
    reminderTiming: 'Anticipo del promemoria',
    customReminder: 'Personalizzato',
    reminderQuantity: 'Quantità',
    reminderUnit: 'Unità di tempo',
    unitMinutes: 'Minuti',
    unitHours: 'Ore',
    unitDays: 'Giorni',
    beforeAppointment: 'prima dell’appuntamento',
    reminderInvalid:
      'Inserisci una durata positiva, fino a sette giorni e con precisione al minuto. Per nessun anticipo scegli “All’inizio”.',
    reminderDuplicate:
      'Scegli anticipi diversi. Valori equivalenti, come 60 minuti e 1 ora, sono lo stesso promemoria.',
    reminderHelp:
      'Fino a tre anticipi diversi, entro sette giorni prima. Nessun promemoria viene attivato automaticamente.',
    join: 'Partecipa',
    view: 'Vedi appuntamento',
    details: 'Dettagli appuntamento',
    close: 'Chiudi',
    edit: 'Modifica appuntamento',
    missing: 'Questo appuntamento non è più disponibile.',
    loading: 'Caricamento dell’appuntamento…',
    detailsError:
      'Impossibile caricare l’appuntamento. I dati salvati sono stati conservati. Riprova.',
    atStart: 'All’inizio',
    minutes: (n: number) => `${n} ${n === 1 ? 'minuto' : 'minuti'} prima`,
    hours: (n: number) => `${n} ${n === 1 ? 'ora' : 'ore'} prima`,
    days: (n: number) => `${n} ${n === 1 ? 'giorno' : 'giorni'} prima`,
    guest:
      'I promemoria appaiono dentro Orbit mentre è aperto. Attiva i push con un account verificato per riceverli ad app chiusa.',
    pending:
      'Salvato su questo dispositivo. I promemoria cloud non sono ancora aggiornati.',
    conflict:
      'Questo appuntamento ha un conflitto di sincronizzazione. Resta attiva la pianificazione sincronizzata.',
    synced:
      'Impostazioni dei promemoria sincronizzate. La consegna richiede un dispositivo abilitato.',
    loadError:
      'Impossibile leggere lo stato dei promemoria. Controlla la sincronizzazione prima di affidarti agli avvisi cloud.',
    retry: 'Riprova',
  },
);
