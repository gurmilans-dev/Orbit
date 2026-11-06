import { defineMessages } from '../../i18n/active';
import type { Goal } from '../../types/domain';

type WorkStatus = Goal['status'];

export const directionStatusMessages = defineMessages(
  {
    status: {
      active: 'Active',
      paused: 'Paused',
      completed: 'Completed',
      archived: 'Archived',
    } satisfies Record<WorkStatus, string>,
    achieved: 'Achieved',
    noTasks: 'No tasks yet.',
    progress: (completed: number, total: number, cancelled: number) =>
      `${completed} of ${total} non-cancelled tasks completed${cancelled ? ` · ${cancelled} cancelled` : ''}.`,
  },
  {
    status: {
      active: 'Attivo',
      paused: 'In pausa',
      completed: 'Completato',
      archived: 'Archiviato',
    },
    achieved: 'Raggiunto',
    noTasks: 'Ancora nessuna attività.',
    progress: (completed: number, total: number, cancelled: number) =>
      `${completed} di ${total} attività non annullate completate${cancelled ? ` · ${cancelled} ${cancelled === 1 ? 'annullata' : 'annullate'}` : ''}.`,
  },
);

type Kind = 'goal' | 'project';
type AssociationKind = 'project' | 'task';

export const directionMessages = defineMessages(
  {
    goals: 'Goals',
    projects: 'Projects',
    goal: 'Goal',
    project: 'Project',
    goalsDescription:
      'Meaningful direction, from small intentions to long-term ambitions.',
    projectsDescription: 'Concrete work, with or without a larger goal.',
    gateDescription: 'Personal direction and concrete steps.',
    opening: 'Opening your space…',
    reconnect: 'Reconnect local storage to view goals and projects.',
    loading: 'Loading goals and projects…',
    tryLoadingAgain: 'Try loading again',
    create: { goal: 'Create goal', project: 'Create project' } satisfies Record<
      Kind,
      string
    >,
    edit: { goal: 'Edit goal', project: 'Edit project' } satisfies Record<
      Kind,
      string
    >,
    viewProjects: 'View projects',
    viewGoals: 'View goals',
    viewLabel: (title: string) => `${title} view`,
    views: {
      active: 'Active',
      achieved: 'Achieved',
      completed: 'Completed',
      archived: 'Archived',
      independent: 'Independent',
    },
    emptyGoalsActive:
      'No active goals yet. Create a goal without needing a project or deadline.',
    emptyGoalsAchieved: 'No achieved goals yet. Achievement is your decision.',
    emptyGoalsArchived: 'No archived goals.',
    emptyProjectsActive:
      'No active projects yet. Create an independent project or connect one to a goal.',
    emptyProjectsCompleted: 'No completed projects.',
    emptyProjectsIndependent: 'No independent projects.',
    emptyProjectsArchived: 'No archived projects.',
    goalCreated: 'Goal created.',
    projectCreated: 'Project created.',
    // Rows
    longTerm: 'Long-term',
    shortTerm: 'Short-term',
    noHorizon: 'No time horizon',
    target: (date: string) => ` · Target ${date}`,
    noTarget: ' · No target date',
    supportingCount: (count: number) =>
      `${count} supporting ${count === 1 ? 'project' : 'projects'}`,
    goalLabel: 'Goal:',
    independentProject: 'Independent project',
    removeFromGoalLabel: (title: string) => `Remove ${title} from goal`,
    removeFromGoal: 'Remove from goal',
    independent: 'Independent',
    // Editor
    timeHorizon: 'Time horizon',
    noHorizonOption: 'No horizon',
    targetDate: 'Target date',
    targetHelp: 'Optional. A passed target date never changes achievement.',
    goalStandsAlone:
      'A goal can stand alone. Projects, tasks and numerical targets are optional.',
    noGoalOption: 'No goal — independent project',
    goalHelp:
      'Changing this moves the association. It never duplicates or completes work.',
    // Actions
    management: { goal: 'Goal management', project: 'Project management' },
    restoreActive: 'Restore as active',
    reopen: 'Reopen',
    markAchieved: 'Mark achieved',
    markCompleted: 'Mark completed',
    pause: 'Pause',
    resume: 'Resume',
    archive: 'Archive',
    statusSaved: (kind: Kind, status: string) => {
      const subject = kind === 'goal' ? 'Goal' : 'Project';
      const change =
        status === 'completed'
          ? kind === 'goal'
            ? 'marked achieved'
            : 'marked completed'
          : status === 'active'
            ? 'active again'
            : status;
      return `${subject} ${change}. Related work was kept.`;
    },
    deletePermanently: {
      goal: 'Delete goal permanently',
      project: 'Delete project permanently',
    },
    archivedHelp:
      'Restoring makes this active again. Related work keeps its own status.',
    activeHelp:
      'Archive to keep this for later. Permanent deletion is available after archiving; related work is preserved.',
    deleteTitle: {
      goal: 'Delete goal permanently?',
      project: 'Delete project permanently?',
    },
    deleteDescription: (kind: Kind, title: string) =>
      `Delete “${title}”? ${kind === 'goal' ? 'Its projects and their tasks stay intact; the projects become independent.' : 'Its tasks stay intact, with their dates, completion and daily priorities; they become independent.'} Dependent rewards must be reassigned or removed in Rewards first, including archived rewards. This cannot be undone.`,
    deleteConfirm: { goal: 'Delete goal', project: 'Delete project' },
    // Association
    associateTitle: (kind: AssociationKind) => `Associate existing ${kind}`,
    associateHelp: (kind: AssociationKind) =>
      `This moves the association of the same ${kind}. Its content, status and dates stay intact.`,
    associateField: { project: 'Project', task: 'Task' } satisfies Record<
      AssociationKind,
      string
    >,
    choose: (kind: AssociationKind) => `Choose a ${kind}`,
    noneToAssociate: (kind: AssociationKind) =>
      `No other ${kind}s are available to associate.`,
    associating: 'Associating…',
    associate: (kind: AssociationKind) => `Associate ${kind}`,
    // Goal detail
    backToGoals: 'Back to Goals',
    goalNotFound: 'Goal not found',
    goalFallbackDescription: 'Your personal direction.',
    goalMissingBefore:
      'This goal may have been deleted or replaced by a restored backup. Your other work is still available in ',
    goalMissingAfter: '.',
    achievementNote:
      'Achievement is your decision. Projects and tasks keep their own status.',
    supportingProjects: 'Supporting projects',
    associateExistingProject: 'Associate existing project',
    projectCounts: (
      active: number,
      paused: number,
      completed: number,
      archived: number,
    ) =>
      `${active} active · ${paused} paused · ${completed} completed · ${archived} archived. These are project counts, not goal achievement.`,
    projectIndependentAgain:
      'Project is independent again. Its tasks were kept.',
    noSupporting: 'No supporting projects. This goal can stand alone.',
    nextActivities: 'Next open activities',
    nextActivitiesHelp:
      'Up to five open tasks from supporting projects. Open a project for all its activities.',
    unscheduled: 'Unscheduled',
    noOpenTasks: 'No open tasks in supporting projects.',
    goalUpdated: 'Goal updated.',
    supportingCreated: 'Supporting project created.',
    projectAssociated: 'Project associated. Its tasks were kept.',
    // Project detail
    backToProjects: 'Back to Projects',
    projectNotFound: 'Project not found',
    projectFallbackDescription: 'Concrete steps at your own pace.',
    projectMissing: [
      'This project may have been deleted or replaced by a restored backup. Your tasks remain available in ',
      ' and ',
      '.',
    ] as readonly [string, string, string],
    today: 'Today',
    planner: 'Planner',
    projectTasks: 'Project tasks',
    projectHelp:
      'Mark project completion when the work is done. Related tasks and goals keep their own status. Tasks stay in Today and Planner when this project is archived.',
    addTask: 'Add task',
    associateExistingTask: 'Associate existing task',
    newTasksUnscheduled:
      'New project tasks start unscheduled. Choose a date in the task form when you want to plan one.',
    taskDeleted: 'Task deleted.',
    taskMoved: 'Task moved to today.',
    taskUpdated: 'Task updated.',
    noProjectTasks: 'No tasks yet. Add one or associate existing work.',
    projectUpdated: 'Project updated.',
    taskAdded: 'Task added. Unscheduled tasks can be planned at any time.',
    taskAssociated: 'Task associated. Its dates and state were kept.',
  },
  {
    goals: 'Obiettivi',
    projects: 'Progetti',
    goal: 'Obiettivo',
    project: 'Progetto',
    goalsDescription:
      'Una direzione significativa, dalle piccole intenzioni alle ambizioni di lungo periodo.',
    projectsDescription:
      'Lavoro concreto, con o senza un obiettivo più grande.',
    gateDescription: 'Direzione personale e passi concreti.',
    opening: 'Apertura del tuo spazio…',
    reconnect: 'Riconnetti l’archivio locale per vedere obiettivi e progetti.',
    loading: 'Caricamento di obiettivi e progetti…',
    tryLoadingAgain: 'Riprova a caricare',
    create: { goal: 'Crea obiettivo', project: 'Crea progetto' },
    edit: { goal: 'Modifica obiettivo', project: 'Modifica progetto' },
    viewProjects: 'Vedi progetti',
    viewGoals: 'Vedi obiettivi',
    viewLabel: (title: string) => `Vista ${title.toLowerCase()}`,
    views: {
      active: 'Attivi',
      achieved: 'Raggiunti',
      completed: 'Completati',
      archived: 'Archiviati',
      independent: 'Indipendenti',
    },
    emptyGoalsActive:
      'Ancora nessun obiettivo attivo. Crea un obiettivo senza bisogno di un progetto o di una scadenza.',
    emptyGoalsAchieved:
      'Ancora nessun obiettivo raggiunto. Sei tu a decidere quando lo è.',
    emptyGoalsArchived: 'Nessun obiettivo archiviato.',
    emptyProjectsActive:
      'Ancora nessun progetto attivo. Crea un progetto indipendente o collegalo a un obiettivo.',
    emptyProjectsCompleted: 'Nessun progetto completato.',
    emptyProjectsIndependent: 'Nessun progetto indipendente.',
    emptyProjectsArchived: 'Nessun progetto archiviato.',
    goalCreated: 'Obiettivo creato.',
    projectCreated: 'Progetto creato.',
    longTerm: 'Lungo periodo',
    shortTerm: 'Breve periodo',
    noHorizon: 'Nessun orizzonte temporale',
    target: (date: string) => ` · Traguardo ${date}`,
    noTarget: ' · Nessuna data traguardo',
    supportingCount: (count: number) =>
      count === 1 ? '1 progetto di supporto' : `${count} progetti di supporto`,
    goalLabel: 'Obiettivo:',
    independentProject: 'Progetto indipendente',
    removeFromGoalLabel: (title: string) => `Rimuovi ${title} dall’obiettivo`,
    removeFromGoal: 'Rimuovi dall’obiettivo',
    independent: 'Indipendente',
    timeHorizon: 'Orizzonte temporale',
    noHorizonOption: 'Nessun orizzonte',
    targetDate: 'Data traguardo',
    targetHelp:
      'Facoltativa. Una data traguardo superata non cambia mai il raggiungimento.',
    goalStandsAlone:
      'Un obiettivo può stare da solo. Progetti, attività e traguardi numerici sono facoltativi.',
    noGoalOption: 'Nessun obiettivo — progetto indipendente',
    goalHelp:
      'Cambiarlo sposta il collegamento. Non duplica né completa mai il lavoro.',
    management: {
      goal: 'Gestione dell’obiettivo',
      project: 'Gestione del progetto',
    },
    restoreActive: 'Ripristina come attivo',
    reopen: 'Riapri',
    markAchieved: 'Segna come raggiunto',
    markCompleted: 'Segna come completato',
    pause: 'Metti in pausa',
    resume: 'Riprendi',
    archive: 'Archivia',
    statusSaved: (kind: Kind, status: string) => {
      const subject = kind === 'goal' ? 'Obiettivo' : 'Progetto';
      const change =
        status === 'completed'
          ? kind === 'goal'
            ? 'segnato come raggiunto'
            : 'segnato come completato'
          : status === 'active'
            ? 'di nuovo attivo'
            : status === 'paused'
              ? 'messo in pausa'
              : 'archiviato';
      return `${subject} ${change}. Il lavoro collegato è stato conservato.`;
    },
    deletePermanently: {
      goal: 'Elimina obiettivo definitivamente',
      project: 'Elimina progetto definitivamente',
    },
    archivedHelp:
      'Il ripristino lo rende di nuovo attivo. Il lavoro collegato mantiene il proprio stato.',
    activeHelp:
      'Archivia per conservarlo per dopo. L’eliminazione definitiva è disponibile dopo l’archiviazione; il lavoro collegato viene conservato.',
    deleteTitle: {
      goal: 'Eliminare definitivamente l’obiettivo?',
      project: 'Eliminare definitivamente il progetto?',
    },
    deleteDescription: (kind: Kind, title: string) =>
      `Eliminare “${title}”? ${kind === 'goal' ? 'I suoi progetti e le relative attività restano intatti; i progetti diventano indipendenti.' : 'Le sue attività restano intatte, con date, completamento e priorità del giorno; diventano indipendenti.'} Prima devi cambiare o rimuovere in Ricompense le ricompense che ne dipendono, anche quelle archiviate. L’operazione non si può annullare.`,
    deleteConfirm: { goal: 'Elimina obiettivo', project: 'Elimina progetto' },
    associateTitle: (kind: AssociationKind) =>
      kind === 'project'
        ? 'Collega un progetto esistente'
        : 'Collega un’attività esistente',
    associateHelp: (kind: AssociationKind) =>
      kind === 'project'
        ? 'Sposta il collegamento dello stesso progetto. Contenuto, stato e date restano intatti.'
        : 'Sposta il collegamento della stessa attività. Contenuto, stato e date restano intatti.',
    associateField: { project: 'Progetto', task: 'Attività' },
    choose: (kind: AssociationKind) =>
      kind === 'project' ? 'Scegli un progetto' : 'Scegli un’attività',
    noneToAssociate: (kind: AssociationKind) =>
      kind === 'project'
        ? 'Non ci sono altri progetti da collegare.'
        : 'Non ci sono altre attività da collegare.',
    associating: 'Collegamento…',
    associate: (kind: AssociationKind) =>
      kind === 'project' ? 'Collega progetto' : 'Collega attività',
    backToGoals: 'Torna a Obiettivi',
    goalNotFound: 'Obiettivo non trovato',
    goalFallbackDescription: 'La tua direzione personale.',
    goalMissingBefore:
      'Questo obiettivo potrebbe essere stato eliminato o sostituito da un backup ripristinato. Il resto del tuo lavoro è ancora disponibile in ',
    goalMissingAfter: '.',
    achievementNote:
      'Sei tu a decidere quando è raggiunto. Progetti e attività mantengono il proprio stato.',
    supportingProjects: 'Progetti di supporto',
    associateExistingProject: 'Collega un progetto esistente',
    projectCounts: (
      active: number,
      paused: number,
      completed: number,
      archived: number,
    ) =>
      `${active} attivi · ${paused} in pausa · ${completed} completati · ${archived} archiviati. Sono conteggi dei progetti, non il raggiungimento dell’obiettivo.`,
    projectIndependentAgain:
      'Il progetto è di nuovo indipendente. Le sue attività sono state conservate.',
    noSupporting:
      'Nessun progetto di supporto. Questo obiettivo può stare da solo.',
    nextActivities: 'Prossime attività aperte',
    nextActivitiesHelp:
      'Fino a cinque attività aperte dai progetti di supporto. Apri un progetto per vedere tutte le sue attività.',
    unscheduled: 'Senza data',
    noOpenTasks: 'Nessuna attività aperta nei progetti di supporto.',
    goalUpdated: 'Obiettivo aggiornato.',
    supportingCreated: 'Progetto di supporto creato.',
    projectAssociated:
      'Progetto collegato. Le sue attività sono state conservate.',
    backToProjects: 'Torna a Progetti',
    projectNotFound: 'Progetto non trovato',
    projectFallbackDescription: 'Passi concreti, con i tuoi tempi.',
    projectMissing: [
      'Questo progetto potrebbe essere stato eliminato o sostituito da un backup ripristinato. Le tue attività restano disponibili in ',
      ' e in ',
      '.',
    ],
    today: 'Oggi',
    planner: 'Agenda',
    projectTasks: 'Attività del progetto',
    projectHelp:
      'Segna il progetto come completato quando il lavoro è finito. Attività e obiettivi collegati mantengono il proprio stato. Se archivi il progetto, le attività restano in Oggi e in Agenda.',
    addTask: 'Aggiungi attività',
    associateExistingTask: 'Collega un’attività esistente',
    newTasksUnscheduled:
      'Le nuove attività del progetto partono senza data. Scegli una data nel modulo quando vuoi pianificarne una.',
    taskDeleted: 'Attività eliminata.',
    taskMoved: 'Attività spostata a oggi.',
    taskUpdated: 'Attività aggiornata.',
    noProjectTasks:
      'Ancora nessuna attività. Aggiungine una o collega lavoro esistente.',
    projectUpdated: 'Progetto aggiornato.',
    taskAdded:
      'Attività aggiunta. Le attività senza data si possono pianificare in qualsiasi momento.',
    taskAssociated:
      'Attività collegata. Le sue date e il suo stato sono stati conservati.',
  },
);
