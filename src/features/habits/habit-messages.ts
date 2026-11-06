import { defineMessages } from '../../i18n/active';

export const habitMessages = defineMessages(
  {
    title: 'Habits',
    description: 'Personal routines, at your own pace.',
    opening: 'Opening your habits…',
    reconnect: 'Reconnect local storage to view your habits.',
    create: 'Create habit',
    edit: 'Edit habit',
    view: 'Habits view',
    views: { active: 'Active', archived: 'Archived' },
    loading: 'Loading habits…',
    tryLoadingAgain: 'Try loading again',
    activeIntro:
      'Completion is for today. Open a habit’s actions for history, editing or archiving.',
    archivedIntro:
      'Archived habits keep their history. Restore one when you’re ready.',
    emptyActive: 'No habits yet. Create a habit to add a routine to your day.',
    emptyArchived: 'No archived habits.',
    created: 'Habit created.',
    updated: 'Habit updated. Its history was kept.',
    // Rows
    completed: 'Completed',
    futureDate: 'Future date',
    notScheduledToday: 'Not scheduled today',
    notCompleted: 'Not completed',
    history: 'History',
    restoreHabit: 'Restore habit',
    archive: 'Archive',
    restored: 'Habit restored. Its history was kept.',
    archived: 'Habit archived. Its history is in Archived.',
    deletePermanently: 'Delete permanently',
    deleteTitle: 'Delete habit permanently?',
    deleteDescription: (title: string) =>
      `Delete “${title}” and all its completion history? Dependent rewards must be reassigned or removed in Rewards first, including archived rewards. This cannot be undone. You can keep it archived instead.`,
    deleteConfirm: 'Delete habit and history',
    deleted: 'Habit and its history deleted.',
    toggle: (completed: boolean, title: string, date: string) =>
      `${completed ? 'Undo' : 'Complete'} ${title} for ${date}`,
    // History
    historyTitle: (title: string) => `History: ${title}`,
    weeksStartMonday: 'Weeks start on Monday.',
    historyExplanation:
      'Last 14 days. Check a date to record what happened, including an extra day. Dates use the current schedule for context; earlier schedules are not retained.',
    archivedReadOnly:
      'Archived history is read-only. Restore the habit to make corrections.',
    todaySuffix: ' · Today',
    notRecorded: 'Not recorded',
    flexibleDay: 'Flexible day',
    scheduled: 'Scheduled',
    notScheduled: 'Not scheduled',
    // Rituals on Today
    rituals: 'Daily Rituals',
    manage: 'Manage habits',
    currentScheduleNote: 'Shown using each habit’s current schedule.',
    futureNote: ' Future dates cannot be marked completed.',
    loadingRituals: 'Loading rituals…',
    noRituals: 'No rituals scheduled for this day.',
    noHabits: 'No habits yet. Add a routine in Habits when you’re ready.',
    // Editor
    optional: 'Optional',
    frequency: 'Frequency',
    everyDay: 'Every day',
    specificWeekdays: 'Specific weekdays',
    daysPerWeek: 'Days per week',
    weekdaysLegend: 'Weekdays',
    targetHelp: 'Choose 1–7 days, whenever they fit. Weeks start on Monday.',
    rescheduleHelp:
      'Schedule changes keep all recorded completions. Past schedules are not saved; history labels use the current schedule.',
    // Rules
    perWeek: (target: number) =>
      `${target} ${target === 1 ? 'day' : 'days'} per week`,
    weeklyProgress: (count: number, target: number) =>
      `${count} of ${target} this week${count >= target ? ' · Target reached' : ''}`,
    recorded: (count: number) =>
      `${count} ${count === 1 ? 'day' : 'days'} recorded this week`,
    weekdays: [
      ['Monday', 'Mon'],
      ['Tuesday', 'Tue'],
      ['Wednesday', 'Wed'],
      ['Thursday', 'Thu'],
      ['Friday', 'Fri'],
      ['Saturday', 'Sat'],
      ['Sunday', 'Sun'],
    ] as ReadonlyArray<readonly [name: string, short: string]>,
  },
  {
    title: 'Abitudini',
    description: 'Routine personali, con i tuoi tempi.',
    opening: 'Apertura delle tue abitudini…',
    reconnect: 'Riconnetti l’archivio locale per vedere le tue abitudini.',
    create: 'Crea abitudine',
    edit: 'Modifica abitudine',
    view: 'Vista delle abitudini',
    views: { active: 'Attive', archived: 'Archiviate' },
    loading: 'Caricamento delle abitudini…',
    tryLoadingAgain: 'Riprova a caricare',
    activeIntro:
      'Il completamento è per oggi. Apri le azioni di un’abitudine per storico, modifica o archiviazione.',
    archivedIntro:
      'Le abitudini archiviate mantengono il loro storico. Ripristinane una quando vuoi.',
    emptyActive:
      'Ancora nessuna abitudine. Crea un’abitudine per aggiungere una routine alla tua giornata.',
    emptyArchived: 'Nessuna abitudine archiviata.',
    created: 'Abitudine creata.',
    updated: 'Abitudine aggiornata. Il suo storico è stato conservato.',
    completed: 'Completata',
    futureDate: 'Data futura',
    notScheduledToday: 'Non prevista oggi',
    notCompleted: 'Non completata',
    history: 'Storico',
    restoreHabit: 'Ripristina abitudine',
    archive: 'Archivia',
    restored: 'Abitudine ripristinata. Il suo storico è stato conservato.',
    archived: 'Abitudine archiviata. Il suo storico è in Archiviate.',
    deletePermanently: 'Elimina definitivamente',
    deleteTitle: 'Eliminare definitivamente l’abitudine?',
    deleteDescription: (title: string) =>
      `Eliminare “${title}” e tutto il suo storico? Prima devi cambiare o rimuovere in Ricompense le ricompense che ne dipendono, anche quelle archiviate. L’operazione non si può annullare. In alternativa puoi tenerla archiviata.`,
    deleteConfirm: 'Elimina abitudine e storico',
    deleted: 'Abitudine e storico eliminati.',
    toggle: (completed: boolean, title: string, date: string) =>
      `${completed ? 'Annulla' : 'Completa'} ${title} per il ${date}`,
    historyTitle: (title: string) => `Storico: ${title}`,
    weeksStartMonday: 'Le settimane iniziano di lunedì.',
    historyExplanation:
      'Ultimi 14 giorni. Spunta una data per registrare cosa è successo, anche in un giorno in più. Le date usano la pianificazione attuale come riferimento; quelle precedenti non vengono conservate.',
    archivedReadOnly:
      'Lo storico archiviato è di sola lettura. Ripristina l’abitudine per correggerlo.',
    todaySuffix: ' · Oggi',
    notRecorded: 'Non registrata',
    flexibleDay: 'Giorno flessibile',
    scheduled: 'Prevista',
    notScheduled: 'Non prevista',
    rituals: 'Rituali del giorno',
    manage: 'Gestisci abitudini',
    currentScheduleNote:
      'Mostrati secondo la pianificazione attuale di ogni abitudine.',
    futureNote: ' Le date future non possono essere segnate come completate.',
    loadingRituals: 'Caricamento dei rituali…',
    noRituals: 'Nessun rituale previsto per questo giorno.',
    noHabits:
      'Ancora nessuna abitudine. Aggiungi una routine in Abitudini quando vuoi.',
    optional: 'Facoltativa',
    frequency: 'Frequenza',
    everyDay: 'Ogni giorno',
    specificWeekdays: 'Giorni specifici',
    daysPerWeek: 'Giorni a settimana',
    weekdaysLegend: 'Giorni della settimana',
    targetHelp:
      'Scegli da 1 a 7 giorni, quando ti va. Le settimane iniziano di lunedì.',
    rescheduleHelp:
      'Cambiare la pianificazione conserva tutti i completamenti registrati. Le pianificazioni passate non vengono salvate; lo storico usa quella attuale.',
    perWeek: (target: number) =>
      `${target} ${target === 1 ? 'giorno' : 'giorni'} a settimana`,
    weeklyProgress: (count: number, target: number) =>
      `${count} di ${target} questa settimana${count >= target ? ' · Obiettivo raggiunto' : ''}`,
    recorded: (count: number) =>
      `${count} ${count === 1 ? 'giorno registrato' : 'giorni registrati'} questa settimana`,
    weekdays: [
      ['Lunedì', 'Lun'],
      ['Martedì', 'Mar'],
      ['Mercoledì', 'Mer'],
      ['Giovedì', 'Gio'],
      ['Venerdì', 'Ven'],
      ['Sabato', 'Sab'],
      ['Domenica', 'Dom'],
    ],
  },
);
