import { defineMessages } from '../../i18n/active';
import type { Task } from '../../types/domain';

type Priority = Task['priority'];

export const taskMessages = defineMessages(
  {
    edit: 'Edit task',
    project: 'Project',
    noProject: 'No project — independent task',
    unavailableProject: 'Previously linked project (unavailable)',
    projectHelp:
      "Optional. Changing a project keeps the task's dates and favourite status.",
    loadingProjects: 'Loading projects…',
    projectsFailed:
      'Project choices could not be loaded. Your current association is kept unless you change it.',
    retryProjects: 'Retry project choices',
    rescheduleHelp:
      'The planned day and deadline are independent. Favourites stay with the task when you change its date.',
    scheduledDate: 'Scheduled date',
    scheduledHelp: 'Clear to leave it unscheduled.',
    dueDate: 'Due date',
    priority: 'Priority',
    priorities: {
      none: 'None',
      low: 'Low',
      medium: 'Medium',
      high: 'High',
    } satisfies Record<Priority, string>,
    priorityLabel: {
      none: '',
      low: 'Low priority',
      medium: 'Medium priority',
      high: 'High priority',
    } satisfies Record<Priority, string>,
    projectLink: (title: string) => `Project: ${title}`,
    linkedUnavailable: 'Linked project unavailable.',
    loadingProjectContext: 'Loading project context…',
    projectContextUnavailable: 'Project context unavailable.',
    retryProjectContext: 'Retry project context',
    toggle: (open: boolean, title: string) =>
      `${open ? 'Complete' : 'Reopen'} ${title}`,
    cancelled: 'Cancelled',
    unscheduled: 'Unscheduled',
    planned: (date: string) => `Planned ${date}`,
    due: (date: string) => `Due ${date}`,
    deadlinePassed: ' · deadline passed',
    favoriteToggle: (selected: boolean, title: string) =>
      selected
        ? `Remove ${title} from favourites`
        : `Add ${title} to favourites`,
    reschedule: 'Reschedule',
    moveToToday: 'Move to today',
    removeFromProject: 'Remove from project',
    deleteTitle: 'Delete task?',
    deleteDescription: (title: string) =>
      `Delete “${title}”? This cannot be undone.`,
    deleteConfirm: 'Delete task',
    status: {
      open: 'Open',
      completed: 'Completed',
      cancelled: 'Cancelled',
    } satisfies Record<Task['status'], string>,
  },
  {
    edit: 'Modifica attività',
    project: 'Progetto',
    noProject: 'Nessun progetto — attività indipendente',
    unavailableProject: 'Progetto collegato in precedenza (non disponibile)',
    projectHelp:
      'Facoltativo. Cambiare progetto mantiene le date e lo stato preferito dell’attività.',
    loadingProjects: 'Caricamento dei progetti…',
    projectsFailed:
      'Non è stato possibile caricare i progetti. Il collegamento attuale resta finché non lo cambi.',
    retryProjects: 'Ricarica i progetti',
    rescheduleHelp:
      'Il giorno pianificato e la scadenza sono indipendenti. L’attività resta tra i preferiti quando cambi la data.',
    scheduledDate: 'Data pianificata',
    scheduledHelp: 'Svuota per lasciarla senza data.',
    dueDate: 'Scadenza',
    priority: 'Priorità',
    priorities: {
      none: 'Nessuna',
      low: 'Bassa',
      medium: 'Media',
      high: 'Alta',
    },
    priorityLabel: {
      none: '',
      low: 'Priorità bassa',
      medium: 'Priorità media',
      high: 'Priorità alta',
    },
    projectLink: (title: string) => `Progetto: ${title}`,
    linkedUnavailable: 'Progetto collegato non disponibile.',
    loadingProjectContext: 'Caricamento del progetto…',
    projectContextUnavailable: 'Progetto non disponibile.',
    retryProjectContext: 'Ricarica il progetto',
    toggle: (open: boolean, title: string) =>
      `${open ? 'Completa' : 'Riapri'} ${title}`,
    cancelled: 'Annullata',
    unscheduled: 'Senza data',
    planned: (date: string) => `Pianificata il ${date}`,
    due: (date: string) => `Scade il ${date}`,
    deadlinePassed: ' · scadenza superata',
    favoriteToggle: (selected: boolean, title: string) =>
      selected
        ? `Rimuovi ${title} dai preferiti`
        : `Aggiungi ${title} ai preferiti`,
    reschedule: 'Ripianifica',
    moveToToday: 'Sposta a oggi',
    removeFromProject: 'Rimuovi dal progetto',
    deleteTitle: 'Eliminare l’attività?',
    deleteDescription: (title: string) =>
      `Eliminare “${title}”? L’operazione non si può annullare.`,
    deleteConfirm: 'Elimina attività',
    status: {
      open: 'Aperta',
      completed: 'Completata',
      cancelled: 'Annullata',
    },
  },
);
