import { defineMessages } from '../../i18n/active';

export const calendarMessages = defineMessages(
  {
    appointments: 'Appointments',
    add: 'Add appointment',
    edit: 'Edit appointment',
    timesIn: (zone: string) => `Times in ${zone}.`,
    viewWeek: 'View the week',
    showInPlanner: 'Show in planner',
    outsideCalendar:
      'This appointment falls outside the calendar’s supported dates in this time zone.',
    loading: 'Loading appointments…',
    tryLoadingAgain: 'Try loading appointments again',
    noneForDay: 'No appointments for this day.',
    originallyIn: (zone: string) => `Originally scheduled in ${zone}`,
    actionsFor: (title: string) => `Actions for appointment ${title}`,
    deleteTitle: 'Delete appointment?',
    deleteDescription: (title: string) =>
      `Delete “${title}” from every day it appears on? This cannot be undone.`,
    deleteConfirm: 'Delete appointment',
    deleted: 'Appointment deleted.',
    updated: 'Appointment updated.',
    added: 'Appointment added.',
    editorHelp: (zone: string) =>
      `Times are shown in ${zone}. Choose an end date for appointments that cross midnight. Unchanged times keep their exact saved instants.`,
    startDate: 'Start date',
    date: 'Date',
    differentEndDate: 'Ends on another day',
    durationHelp:
      'Moving the start keeps the duration. Adjust the end time to change it.',
    startTime: 'Start time',
    startOccurrence: 'Start occurrence',
    endDate: 'End date',
    endTime: 'End time',
    endOccurrence: 'End occurrence',
    chooseOccurrence: 'Choose an occurrence',
    occurrence: (first: boolean, offset: string) =>
      `${first ? 'First' : 'Second'} occurrence (UTC${offset})`,
    clocksBack: 'Clocks move back: this local time occurs twice.',
  },
  {
    appointments: 'Appuntamenti',
    add: 'Aggiungi appuntamento',
    edit: 'Modifica appuntamento',
    timesIn: (zone: string) => `Orari nel fuso ${zone}.`,
    viewWeek: 'Vedi la settimana',
    showInPlanner: 'Mostra nell’agenda',
    outsideCalendar:
      'In questo fuso l’appuntamento è fuori dalle date supportate dal calendario.',
    loading: 'Caricamento degli appuntamenti…',
    tryLoadingAgain: 'Riprova a caricare gli appuntamenti',
    noneForDay: 'Nessun appuntamento per questo giorno.',
    originallyIn: (zone: string) => `Pianificato in origine nel fuso ${zone}`,
    actionsFor: (title: string) => `Azioni per l’appuntamento ${title}`,
    deleteTitle: 'Eliminare l’appuntamento?',
    deleteDescription: (title: string) =>
      `Eliminare “${title}” da tutti i giorni in cui compare? L’operazione non si può annullare.`,
    deleteConfirm: 'Elimina appuntamento',
    deleted: 'Appuntamento eliminato.',
    updated: 'Appuntamento aggiornato.',
    added: 'Appuntamento aggiunto.',
    editorHelp: (zone: string) =>
      `Gli orari sono nel fuso ${zone}. Scegli una data di fine per gli appuntamenti che superano la mezzanotte. Gli orari non modificati mantengono esattamente l’istante salvato.`,
    startDate: 'Data di inizio',
    date: 'Data',
    differentEndDate: 'Finisce in un altro giorno',
    durationHelp:
      'Spostando l’inizio mantieni la durata. Modifica l’ora di fine per cambiarla.',
    startTime: 'Ora di inizio',
    startOccurrence: 'Occorrenza dell’inizio',
    endDate: 'Data di fine',
    endTime: 'Ora di fine',
    endOccurrence: 'Occorrenza della fine',
    chooseOccurrence: 'Scegli un’occorrenza',
    occurrence: (first: boolean, offset: string) =>
      `${first ? 'Prima' : 'Seconda'} occorrenza (UTC${offset})`,
    clocksBack:
      'Le lancette tornano indietro: questo orario si ripete due volte.',
  },
);
