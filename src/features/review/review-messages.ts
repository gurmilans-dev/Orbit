import { defineMessages } from '../../i18n/active';

export const reviewMessages = defineMessages(
  {
    title: 'Review',
    description: 'Notice your week, then make room for what matters next.',
    opening: 'Opening your review…',
    reconnect: 'Reconnect local storage to view weekly reviews.',
    weekNavigation: 'Review week navigation',
    previousWeek: 'Previous week',
    currentWeek: 'Current week',
    nextWeek: 'Next week',
    weekContaining: 'Week containing',
    weekError: 'Choose a date in the current week or an earlier week.',
    thisWeek: 'This week so far',
    pastWeek: 'Past week',
    completionTimesIn: (zone: string) => `Task completion times in ${zone}`,
    loading: 'Loading this week…',
    tryLoadingAgain: 'Try loading again',
    yourReflection: 'Your reflection',
    editReflection: 'Edit reflection',
    writeReflection: 'Write reflection',
    wins: 'What went well?',
    challenges: 'What was difficult?',
    nextFocus: 'Next-week focus',
    nextFocusQuestion: 'What should I focus on next week?',
    noNote: 'No note yet.',
    savedNote:
      'Saved on this device. All fields are optional; next-week focus does not create tasks.',
    noReflection:
      'No reflection saved for this week. Add a few words whenever you’re ready.',
    saved: (date: string) =>
      `Reflection saved on this device for the week of ${date}.`,
    completedTasks: (count: number) => `Completed tasks · ${count}`,
    completedTasksHelp:
      'Tasks currently marked completed whose saved completion time falls in this local week. Scheduled dates are separate. Reopening or deleting a task changes this view; repeated completions are not a history log.',
    completedAt: (date: string) => `Completed ${date}`,
    viewProject: 'View project',
    noCompletedTasks: 'No completed tasks recorded in this week.',
    habits: 'Habits & rituals',
    habitsHelp:
      'Distinct completion dates recorded in this week. Schedule and archive labels show current settings; past schedules and required-day history are not stored. Unscheduled days are never counted as missed.',
    daysRecorded: (count: number) =>
      `${count} ${count === 1 ? 'day' : 'days'} recorded`,
    weeklyTarget: (target: number) => ` · Current weekly target ${target}`,
    currentSchedule: (label: string) => `Current schedule: ${label}`,
    archivedNow: ' · Archived now',
    extraDays: (count: number) =>
      ` · ${count} extra ${count === 1 ? 'day' : 'days'} outside this schedule`,
    noRoutines:
      'No routine activity for this week. You can reflect without tracking habits.',
    direction: 'Direction · current context',
    directionHelp:
      'Projects connected to this week’s completed tasks, plus goals and projects currently marked achieved or completed. Orbit has no achievement timestamps for these items, so these are current statuses, not achievements attributed to this week.',
    goalNow: (status: string) => `Goal · ${status} now`,
    projectNow: (status: string) => `Project · ${status} now`,
    noDirection:
      'No linked direction to show. Goals and projects are optional.',
    // Editor
    editorTitle: 'Weekly reflection',
    editorIntro: (date: string) =>
      `Week of ${date}. Every field is optional. A few words are enough. Next-week focus stays a note; it never creates or moves tasks.`,
    saveReflection: 'Save reflection',
  },
  {
    title: 'Revisione',
    description:
      'Osserva la tua settimana, poi fai spazio a ciò che conta dopo.',
    opening: 'Apertura della revisione…',
    reconnect:
      'Riconnetti l’archivio locale per vedere le revisioni settimanali.',
    weekNavigation: 'Navigazione tra le settimane della revisione',
    previousWeek: 'Settimana precedente',
    currentWeek: 'Settimana corrente',
    nextWeek: 'Settimana successiva',
    weekContaining: 'Settimana che contiene',
    weekError: 'Scegli una data della settimana corrente o di una precedente.',
    thisWeek: 'Questa settimana finora',
    pastWeek: 'Settimana passata',
    completionTimesIn: (zone: string) =>
      `Orari di completamento nel fuso ${zone}`,
    loading: 'Caricamento della settimana…',
    tryLoadingAgain: 'Riprova a caricare',
    yourReflection: 'La tua riflessione',
    editReflection: 'Modifica riflessione',
    writeReflection: 'Scrivi una riflessione',
    wins: 'Cosa è andato bene?',
    challenges: 'Cosa è stato difficile?',
    nextFocus: 'Focus della prossima settimana',
    nextFocusQuestion: 'Su cosa voglio concentrarmi la prossima settimana?',
    noNote: 'Ancora nessuna nota.',
    savedNote:
      'Salvata su questo dispositivo. Tutti i campi sono facoltativi; il focus della prossima settimana non crea attività.',
    noReflection:
      'Nessuna riflessione salvata per questa settimana. Aggiungi qualche parola quando vuoi.',
    saved: (date: string) =>
      `Riflessione salvata su questo dispositivo per la settimana del ${date}.`,
    completedTasks: (count: number) => `Attività completate · ${count}`,
    completedTasksHelp:
      'Attività segnate ora come completate il cui orario di completamento cade in questa settimana locale. Le date pianificate sono separate. Riaprire o eliminare un’attività cambia questa vista; i completamenti ripetuti non sono uno storico.',
    completedAt: (date: string) => `Completata il ${date}`,
    viewProject: 'Vedi progetto',
    noCompletedTasks: 'Nessuna attività completata in questa settimana.',
    habits: 'Abitudini e rituali',
    habitsHelp:
      'Date di completamento distinte registrate in questa settimana. Pianificazione e archiviazione mostrano le impostazioni attuali; le pianificazioni passate e lo storico dei giorni previsti non vengono salvati. I giorni non previsti non contano mai come mancati.',
    daysRecorded: (count: number) =>
      `${count} ${count === 1 ? 'giorno registrato' : 'giorni registrati'}`,
    weeklyTarget: (target: number) =>
      ` · Obiettivo settimanale attuale ${target}`,
    currentSchedule: (label: string) => `Pianificazione attuale: ${label}`,
    archivedNow: ' · Ora archiviata',
    extraDays: (count: number) =>
      ` · ${count} ${count === 1 ? 'giorno in più' : 'giorni in più'} fuori pianificazione`,
    noRoutines:
      'Nessuna routine questa settimana. Puoi riflettere anche senza tenere traccia delle abitudini.',
    direction: 'Direzione · contesto attuale',
    directionHelp:
      'Progetti collegati alle attività completate in questa settimana, più obiettivi e progetti segnati ora come raggiunti o completati. Orbit non salva quando sono stati raggiunti, quindi questi sono stati attuali, non traguardi attribuiti a questa settimana.',
    goalNow: (status: string) => `Obiettivo · ora ${status.toLowerCase()}`,
    projectNow: (status: string) => `Progetto · ora ${status.toLowerCase()}`,
    noDirection:
      'Nessuna direzione collegata da mostrare. Obiettivi e progetti sono facoltativi.',
    editorTitle: 'Riflessione settimanale',
    editorIntro: (date: string) =>
      `Settimana del ${date}. Ogni campo è facoltativo. Bastano poche parole. Il focus della prossima settimana resta una nota: non crea né sposta mai attività.`,
    saveReflection: 'Salva riflessione',
  },
);
