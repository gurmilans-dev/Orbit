import { defineMessages } from '../../i18n/active';

type Loadable = 'tasks' | 'appointments' | 'routines';

export const plannerMessages = defineMessages(
  {
    title: 'Planner',
    description:
      'Appointments, tasks and routines, with room for everyday life.',
    opening: 'Opening your planner…',
    reconnect: 'Reconnect local storage to view your planner.',
    taskSavedFor: (date: string) => `Task saved for ${date}.`,
    taskSavedUnscheduled:
      'Task saved without a scheduled day. Find it in Unscheduled.',
    taskDeleted: 'Task deleted.',
    taskMoved:
      'Task moved to today. Its old daily priority selection was removed.',
    addAppointment: 'Add appointment',
    addTask: 'Add task',
    loading: {
      tasks: 'Loading tasks…',
      appointments: 'Loading appointments…',
      routines: 'Loading routines…',
    } satisfies Record<Loadable, string>,
    retry: {
      tasks: 'Try loading tasks again',
      appointments: 'Try loading appointments again',
      routines: 'Try loading routines again',
    } satisfies Record<Loadable, string>,
    flexible: 'Flexible this week',
    flexibleBefore: 'Weekly targets can fit any day. Complete routines in ',
    flexibleAfter: ' or Today.',
    daysRecorded: (count: number, target: number) =>
      `${count} of ${target} days recorded`,
    routineNoteBefore:
      'Routine indicators use current schedules. Habit history stays in ',
    routineNoteAfter: '.',
    habits: 'Habits',
    unscheduledTasks: 'Unscheduled tasks',
    unscheduledHelp:
      'Activities without a planned day. A deadline alone does not schedule a task.',
    addUnscheduled: 'Add unscheduled task',
    loadingUnscheduled: 'Loading unscheduled tasks…',
    reloadUnscheduled: 'Reload tasks above to view unscheduled activities.',
    noUnscheduled: 'No unscheduled tasks.',
    // Week controls
    weekNavigation: 'Week navigation',
    previousWeek: 'Previous week',
    currentWeek: 'Current week',
    nextWeek: 'Next week',
    weekContaining: 'Week containing',
    weekRangeError: 'Choose a complete week within years 1–9999.',
    timesShownIn: (zone: string) => `Times shown in ${zone}`,
    daysOfWeek: 'Days of the week',
    appointmentsCount: (count: number) =>
      `${count} ${count === 1 ? 'appointment' : 'appointments'}`,
    tasksCount: (count: number) =>
      `${count} open ${count === 1 ? 'task' : 'tasks'}`,
    addAppointmentFor: (date: string) => `Add appointment for ${date}`,
    addTaskFor: (date: string) => `Add task for ${date}`,
    today: 'Today',
    month: 'Month',
    monthNavigation: 'Month navigation',
    monthGrid: 'Month calendar',
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    chooseMonth: 'Choose month and year',
    monthLabel: 'Month',
    year: 'Year',
    showMonth: 'Go',
    monthError: 'Choose a month and a whole year between 1 and 9999.',
    selected: 'Selected day',
    outsideMonth: 'Adjacent month',
    appointmentsPending: 'Appointment count unavailable',
    tasksPending: 'Task count unavailable',
    viewUnsaved:
      'View changed for this visit. Your browser prevented saving the preference.',
    noAppointments: 'No appointments.',
    // Day
    appointments: 'Appointments',
    tasks: 'Tasks',
    routines: 'Routines',
    completed: (count: number) => `Completed (${count})`,
    cancelled: (count: number) => `Cancelled (${count})`,
    routineCompleted: 'Completed',
    routineScheduled: 'Scheduled',
    routineNotRecorded: 'Not recorded',
    nothingPlanned: 'Nothing planned for this day.',
  },
  {
    title: 'Agenda',
    description:
      'Appuntamenti, attività e routine, con spazio per la vita di tutti i giorni.',
    opening: 'Apertura dell’agenda…',
    reconnect: 'Riconnetti l’archivio locale per vedere l’agenda.',
    taskSavedFor: (date: string) => `Attività salvata per ${date}.`,
    taskSavedUnscheduled:
      'Attività salvata senza giorno pianificato. La trovi in Senza data.',
    taskDeleted: 'Attività eliminata.',
    taskMoved:
      'Attività spostata a oggi. La sua vecchia selezione tra le priorità del giorno è stata rimossa.',
    addAppointment: 'Aggiungi appuntamento',
    addTask: 'Aggiungi attività',
    loading: {
      tasks: 'Caricamento delle attività…',
      appointments: 'Caricamento degli appuntamenti…',
      routines: 'Caricamento delle routine…',
    },
    retry: {
      tasks: 'Riprova a caricare le attività',
      appointments: 'Riprova a caricare gli appuntamenti',
      routines: 'Riprova a caricare le routine',
    },
    flexible: 'Flessibili questa settimana',
    flexibleBefore:
      'Gli obiettivi settimanali si adattano a qualsiasi giorno. Completa le routine in ',
    flexibleAfter: ' o in Oggi.',
    daysRecorded: (count: number, target: number) =>
      `${count} di ${target} giorni registrati`,
    routineNoteBefore:
      'Gli indicatori delle routine usano la pianificazione attuale. Lo storico resta in ',
    routineNoteAfter: '.',
    habits: 'Abitudini',
    unscheduledTasks: 'Attività senza data',
    unscheduledHelp:
      'Attività senza un giorno pianificato. Una scadenza da sola non pianifica un’attività.',
    addUnscheduled: 'Aggiungi attività senza data',
    loadingUnscheduled: 'Caricamento delle attività senza data…',
    reloadUnscheduled:
      'Ricarica le attività qui sopra per vedere quelle senza data.',
    noUnscheduled: 'Nessuna attività senza data.',
    weekNavigation: 'Navigazione tra le settimane',
    previousWeek: 'Settimana precedente',
    currentWeek: 'Settimana corrente',
    nextWeek: 'Settimana successiva',
    weekContaining: 'Settimana che contiene',
    weekRangeError: 'Scegli una settimana completa tra gli anni 1 e 9999.',
    timesShownIn: (zone: string) => `Orari nel fuso ${zone}`,
    daysOfWeek: 'Giorni della settimana',
    appointmentsCount: (count: number) =>
      `${count} ${count === 1 ? 'appuntamento' : 'appuntamenti'}`,
    tasksCount: (count: number) =>
      `${count} attività ${count === 1 ? 'aperta' : 'aperte'}`,
    addAppointmentFor: (date: string) => `Aggiungi appuntamento per ${date}`,
    addTaskFor: (date: string) => `Aggiungi attività per ${date}`,
    today: 'Oggi',
    month: 'Mese',
    monthNavigation: 'Navigazione tra i mesi',
    monthGrid: 'Calendario mensile',
    previousMonth: 'Mese precedente',
    nextMonth: 'Mese successivo',
    chooseMonth: 'Scegli mese e anno',
    monthLabel: 'Mese',
    year: 'Anno',
    showMonth: 'Vai',
    monthError: 'Scegli un mese e un anno intero tra 1 e 9999.',
    selected: 'Giorno selezionato',
    outsideMonth: 'Mese adiacente',
    appointmentsPending: 'Conteggio appuntamenti non disponibile',
    tasksPending: 'Conteggio attività non disponibile',
    viewUnsaved:
      'Vista cambiata per questa visita. Il browser non ha consentito di salvare la preferenza.',
    noAppointments: 'Nessun appuntamento.',
    appointments: 'Appuntamenti',
    tasks: 'Attività',
    routines: 'Routine',
    completed: (count: number) => `Completate (${count})`,
    cancelled: (count: number) => `Annullate (${count})`,
    routineCompleted: 'Completata',
    routineScheduled: 'Prevista',
    routineNotRecorded: 'Non registrata',
    nothingPlanned: 'Niente in programma per questo giorno.',
  },
);
